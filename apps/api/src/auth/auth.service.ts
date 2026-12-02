import { HttpStatus, Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Prisma } from '@prisma/client';
import type {
  AuthResponse,
  AuthTokens,
  LoginInput,
  RegisterInput,
  ResetPasswordInput,
} from '@vibe/shared';
import { ApiError } from '../common/api-error';
import type { Env } from '../config/env';
import { MailService } from '../mail/mail.service';
import { passwordResetEmail } from '../mail/templates';
import { PrismaService } from '../prisma/prisma.service';
import { toMeResponse } from '../users/users.mapper';
import { LoginAttemptsService } from './login-attempts.service';
import { PasswordService } from './password.service';
import { generateOpaqueToken, sha256Hex } from './token.util';
import { TokensService } from './tokens.service';

export const TERMS_VERSION = '1.0';

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly passwords: PasswordService,
    private readonly tokens: TokensService,
    private readonly mail: MailService,
    private readonly config: ConfigService<Env, true>,
    private readonly attempts: LoginAttemptsService,
  ) {}

  async register(input: RegisterInput, userAgent?: string): Promise<AuthResponse> {
    const passwordHash = await this.passwords.hash(input.password);
    const now = new Date();
    let user;
    try {
      user = await this.prisma.user.create({
        data: {
          email: input.email,
          passwordHash,
          displayName: input.displayName ?? null,
          ageConfirmedAt: now,
          termsAcceptedAt: now,
          termsVersion: TERMS_VERSION,
          lastLoginAt: now,
          preferences: { create: {} },
        },
        include: { preferences: true },
      });
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === 'P2002') {
        throw new ApiError(
          HttpStatus.CONFLICT,
          'EMAIL_TAKEN',
          'An account with this email already exists',
        );
      }
      throw err;
    }
    const tokens = await this.tokens.issueForNewSession(user, userAgent);
    return { user: toMeResponse(user), tokens };
  }

  async login(input: LoginInput, userAgent?: string): Promise<AuthResponse> {
    if (this.attempts.isLocked(input.email)) {
      throw new ApiError(
        HttpStatus.TOO_MANY_REQUESTS,
        'RATE_LIMITED',
        'Too many failed attempts. Try again in 15 minutes or reset your password.',
      );
    }
    const user = await this.prisma.user.findUnique({
      where: { email: input.email },
      include: { preferences: true },
    });
    // Same error and roughly the same time whether the email exists or not.
    const ok = await this.passwords.verify(user?.passwordHash, input.password);
    if (!user || !ok || user.deletionRequestedAt) {
      this.attempts.recordFailure(input.email);
      throw new ApiError(
        HttpStatus.UNAUTHORIZED,
        'INVALID_CREDENTIALS',
        'Email or password is incorrect',
      );
    }
    this.attempts.recordSuccess(input.email);
    await this.prisma.user.update({ where: { id: user.id }, data: { lastLoginAt: new Date() } });
    const tokens = await this.tokens.issueForNewSession(user, userAgent);
    return { user: toMeResponse(user), tokens };
  }

  refresh(refreshToken: string, userAgent?: string): Promise<AuthTokens> {
    return this.tokens.rotate(refreshToken, userAgent);
  }

  logout(refreshToken: string): Promise<void> {
    return this.tokens.revokeByRawToken(refreshToken);
  }

  /**
   * Always answers the same way, so the endpoint cannot be used to find out
   * which emails have an account.
   */
  async forgotPassword(email: string): Promise<void> {
    const user = await this.prisma.user.findUnique({
      where: { email },
      select: { id: true, email: true, passwordHash: true, deletionRequestedAt: true },
    });
    if (!user?.email || !user.passwordHash || user.deletionRequestedAt) return;

    const ttlMin = this.config.get('PASSWORD_RESET_TTL_MIN', { infer: true });
    const raw = generateOpaqueToken();
    await this.prisma.$transaction([
      // Only the newest link works.
      this.prisma.passwordResetToken.updateMany({
        where: { userId: user.id, usedAt: null },
        data: { usedAt: new Date() },
      }),
      this.prisma.passwordResetToken.create({
        data: {
          userId: user.id,
          tokenHash: sha256Hex(raw),
          expiresAt: new Date(Date.now() + ttlMin * 60_000),
        },
      }),
    ]);

    const base = this.config.get('PASSWORD_RESET_URL', { infer: true });
    const link = `${base}${base.includes('?') ? '&' : '?'}token=${encodeURIComponent(raw)}`;
    // Not awaited: waiting for the mail provider would make the answer slower for
    // existing accounts and reveal which emails are registered. Delivery problems
    // are only logged, for monitoring.
    this.mail.send(passwordResetEmail(user.email, link, ttlMin)).catch((err: unknown) => {
      this.logger.error(`Password reset email failed: ${(err as Error).message}`);
    });
  }

  async resetPassword(input: ResetPasswordInput): Promise<void> {
    const now = new Date();
    const record = await this.prisma.passwordResetToken.findUnique({
      where: { tokenHash: sha256Hex(input.token) },
      include: { user: { select: { id: true, deletionRequestedAt: true } } },
    });
    if (!record || record.usedAt || record.expiresAt <= now || record.user.deletionRequestedAt) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        'INVALID_TOKEN',
        'This reset link is invalid or has expired',
      );
    }
    const passwordHash = await this.passwords.hash(input.password);
    const claimed = await this.prisma.$transaction(async (tx) => {
      const res = await tx.passwordResetToken.updateMany({
        where: { id: record.id, usedAt: null },
        data: { usedAt: now },
      });
      if (res.count !== 1) return false;
      await tx.user.update({ where: { id: record.userId }, data: { passwordHash } });
      return true;
    });
    if (!claimed) {
      throw new ApiError(
        HttpStatus.BAD_REQUEST,
        'INVALID_TOKEN',
        'This reset link is invalid or has expired',
      );
    }
    // Sign out every device: whoever had the old password loses access.
    await this.tokens.revokeAllForUser(record.userId);
  }
}
