import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { JwtService } from '@nestjs/jwt';
import type { UserRole } from '@prisma/client';
import type { AuthTokens } from '@vibe/shared';
import { randomUUID } from 'node:crypto';
import { ApiError } from '../common/api-error';
import type { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { generateOpaqueToken, sha256Hex } from './token.util';

export const JWT_ISSUER = 'vibe-api';
export const JWT_AUDIENCE = 'vibe-app';

/** A rotated token replayed within this window is treated as a race, not as theft. */
export const REUSE_GRACE_MS = 30_000;

interface AccessPayload {
  sub: string;
  role: UserRole;
}

const invalidRefresh = () =>
  new ApiError(HttpStatus.UNAUTHORIZED, 'INVALID_TOKEN', 'Session expired. Please sign in again.');

/**
 * Access token: short-lived JWT (HS256). Refresh token: random string, stored only as a
 * SHA-256 hash, rotated on every use. Re-using an already rotated refresh token revokes
 * the whole family (all sessions from that sign-in), which defeats a stolen token.
 */
@Injectable()
export class TokensService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly jwt: JwtService,
    private readonly config: ConfigService<Env, true>,
  ) {}

  private get accessTtl(): number {
    return this.config.get('JWT_ACCESS_TTL_SEC', { infer: true });
  }

  private refreshExpiry(now = new Date()): Date {
    const days = this.config.get('REFRESH_TOKEN_TTL_DAYS', { infer: true });
    return new Date(now.getTime() + days * 86_400_000);
  }

  async verifyAccessToken(token: string): Promise<AccessPayload> {
    return this.jwt.verifyAsync<AccessPayload>(token, {
      algorithms: ['HS256'],
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
  }

  /** New session (sign-in / sign-up): a new token family. */
  async issueForNewSession(
    user: { id: string; role: UserRole },
    userAgent?: string,
  ): Promise<AuthTokens> {
    const refreshToken = generateOpaqueToken();
    await this.prisma.refreshToken.create({
      data: {
        userId: user.id,
        familyId: randomUUID(),
        tokenHash: sha256Hex(refreshToken),
        expiresAt: this.refreshExpiry(),
        userAgent: userAgent?.slice(0, 255),
      },
    });
    return this.buildTokens(user, refreshToken);
  }

  /** Exchanges a refresh token for a new pair (rotation with reuse detection). */
  async rotate(rawRefreshToken: string, userAgent?: string): Promise<AuthTokens> {
    const tokenHash = sha256Hex(rawRefreshToken);
    const now = new Date();

    const result = await this.prisma.$transaction(async (tx) => {
      const current = await tx.refreshToken.findUnique({
        where: { tokenHash },
        include: { user: { select: { id: true, role: true, deletionRequestedAt: true } } },
      });
      if (!current) return { kind: 'invalid' as const };

      if (current.revokedAt) {
        // Two requests sent at the same moment with the same token (e.g. parallel page
        // loads) are normal: the loser is refused, but the session is not killed.
        const justRotated =
          current.replacedBy !== null &&
          now.getTime() - current.revokedAt.getTime() < REUSE_GRACE_MS;
        return justRotated
          ? { kind: 'invalid' as const }
          : { kind: 'reuse' as const, familyId: current.familyId };
      }
      if (current.expiresAt <= now || current.user.deletionRequestedAt) {
        return { kind: 'invalid' as const };
      }

      const newRaw = generateOpaqueToken();
      const newId = randomUUID();
      // Conditional update: if two requests race with the same token, only one wins.
      const claimed = await tx.refreshToken.updateMany({
        where: { id: current.id, revokedAt: null },
        data: { revokedAt: now, replacedBy: newId },
      });
      if (claimed.count !== 1) return { kind: 'reuse' as const, familyId: current.familyId };

      await tx.refreshToken.create({
        data: {
          id: newId,
          userId: current.userId,
          familyId: current.familyId,
          tokenHash: sha256Hex(newRaw),
          expiresAt: this.refreshExpiry(now),
          userAgent: userAgent?.slice(0, 255),
        },
      });
      return { kind: 'ok' as const, user: current.user, raw: newRaw };
    });

    if (result.kind === 'reuse') {
      await this.revokeFamily(result.familyId);
      throw invalidRefresh();
    }
    if (result.kind === 'invalid') throw invalidRefresh();
    return this.buildTokens(result.user, result.raw);
  }

  /** Sign out of one device: revokes the family the token belongs to. Idempotent. */
  async revokeByRawToken(rawRefreshToken: string): Promise<void> {
    const token = await this.prisma.refreshToken.findUnique({
      where: { tokenHash: sha256Hex(rawRefreshToken) },
      select: { familyId: true },
    });
    if (token) await this.revokeFamily(token.familyId);
  }

  async revokeFamily(familyId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { familyId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  /** Signs the user out everywhere (password reset, account deletion). */
  async revokeAllForUser(userId: string): Promise<void> {
    await this.prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  private async buildTokens(
    user: { id: string; role: UserRole },
    refreshToken: string,
  ): Promise<AuthTokens> {
    const payload: AccessPayload = { sub: user.id, role: user.role };
    const accessToken = await this.jwt.signAsync(payload, {
      algorithm: 'HS256',
      expiresIn: this.accessTtl,
      issuer: JWT_ISSUER,
      audience: JWT_AUDIENCE,
    });
    return { accessToken, expiresIn: this.accessTtl, refreshToken, tokenType: 'Bearer' };
  }
}
