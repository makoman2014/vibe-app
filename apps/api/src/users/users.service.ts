import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { MeResponse, PreferencesInput, UpdateMeInput } from '@vibe/shared';
import { TokensService } from '../auth/tokens.service';
import { ApiError } from '../common/api-error';
import type { Env } from '../config/env';
import { PhotosService } from '../photos/photos.service';
import { PrismaService } from '../prisma/prisma.service';
import { toMeResponse } from './users.mapper';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    private readonly config: ConfigService<Env, true>,
    private readonly photos: PhotosService,
  ) {}

  async getMe(userId: string): Promise<MeResponse> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      include: { preferences: true },
    });
    if (!user) throw new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Account not found');
    return toMeResponse(user);
  }

  async updateMe(userId: string, input: UpdateMeInput): Promise<MeResponse> {
    const user = await this.prisma.user.update({
      where: { id: userId },
      data: {
        ...(input.displayName !== undefined ? { displayName: input.displayName } : {}),
        ...(input.locale !== undefined ? { locale: input.locale } : {}),
      },
      include: { preferences: true },
    });
    return toMeResponse(user);
  }

  async updatePreferences(userId: string, input: PreferencesInput): Promise<MeResponse> {
    const data = {
      interests: input.interests,
      goal: input.goal,
      ...(input.analyticsOptIn !== undefined ? { analyticsOptIn: input.analyticsOptIn } : {}),
    };
    await this.prisma.$transaction(async (tx) => {
      const existing = await tx.userPreferences.findUnique({ where: { userId } });
      await tx.userPreferences.upsert({
        where: { userId },
        create: { userId, ...data, onboardingCompletedAt: new Date() },
        update: {
          ...data,
          ...(existing?.onboardingCompletedAt ? {} : { onboardingCompletedAt: new Date() }),
        },
      });
    });
    return this.getMe(userId);
  }

  /**
   * Account deletion (App Store requirement). The account is locked and signed out
   * everywhere at once; the data is erased for good after the grace period by
   * purgeDeletedAccounts() (scheduled daily job).
   */
  async requestDeletion(userId: string): Promise<{ purgeAfter: string }> {
    const now = new Date();
    await this.prisma.user.update({ where: { id: userId }, data: { deletionRequestedAt: now } });
    await this.tokens.revokeAllForUser(userId);
    const days = this.config.get('ACCOUNT_DELETION_GRACE_DAYS', { infer: true });
    return { purgeAfter: new Date(now.getTime() + days * 86_400_000).toISOString() };
  }

  /**
   * Hard-deletes accounts whose grace period is over. Photo files in storage are deleted
   * first; related rows go by ON DELETE CASCADE.
   */
  async purgeDeletedAccounts(now = new Date()): Promise<number> {
    const days = this.config.get('ACCOUNT_DELETION_GRACE_DAYS', { infer: true });
    const cutoff = new Date(now.getTime() - days * 86_400_000);
    const due = await this.prisma.user.findMany({
      where: { deletionRequestedAt: { not: null, lte: cutoff } },
      select: { id: true },
    });
    const ready = await this.photos.deleteFilesOfUsers(due.map((u) => u.id));
    if (ready.length === 0) return 0;
    const res = await this.prisma.user.deleteMany({
      where: { id: { in: ready }, deletionRequestedAt: { not: null, lte: cutoff } },
    });
    return res.count;
  }

  /**
   * Data minimisation: removes sign-in tokens nobody can use any more. Expired tokens
   * go after a day; revoked ones once they would have expired anyway (until then they
   * are kept to detect a stolen refresh token being reused).
   */
  async purgeExpiredTokens(now = new Date()): Promise<{ refresh: number; reset: number }> {
    const dayAgo = new Date(now.getTime() - 86_400_000);
    const refresh = await this.prisma.refreshToken.deleteMany({
      where: { expiresAt: { lt: dayAgo } },
    });
    const reset = await this.prisma.passwordResetToken.deleteMany({
      where: { expiresAt: { lt: dayAgo } },
    });
    return { refresh: refresh.count, reset: reset.count };
  }

  /**
   * Everything stored about the user, as JSON (GDPR art. 15 and 20: right of access
   * and data portability). Secrets (password hash, token hashes) are never included.
   */
  async exportData(userId: string): Promise<Record<string, unknown>> {
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        displayName: true,
        role: true,
        locale: true,
        ageConfirmedAt: true,
        termsAcceptedAt: true,
        termsVersion: true,
        lastLoginAt: true,
        createdAt: true,
        deletionRequestedAt: true,
        avatarPhotoId: true,
        preferences: {
          select: {
            interests: true,
            goal: true,
            analyticsOptIn: true,
            onboardingCompletedAt: true,
          },
        },
        identities: { select: { provider: true, email: true, createdAt: true } },
        refreshTokens: {
          where: { revokedAt: null, expiresAt: { gt: new Date() } },
          select: { userAgent: true, createdAt: true, expiresAt: true },
          orderBy: { createdAt: 'desc' },
        },
        savedItems: {
          select: { createdAt: true, content: { select: { slug: true, type: true, title: true } } },
          orderBy: { createdAt: 'desc' },
        },
        collections: {
          select: {
            name: true,
            createdAt: true,
            items: {
              select: {
                addedAt: true,
                content: { select: { slug: true, type: true, title: true } },
              },
            },
          },
        },
        reactions: {
          select: {
            value: true,
            updatedAt: true,
            content: { select: { slug: true, title: true } },
          },
        },
        feedback: { select: { category: true, message: true, createdAt: true } },
      },
    });
    if (!user) throw new ApiError(HttpStatus.NOT_FOUND, 'NOT_FOUND', 'Account not found');
    const { refreshTokens, ...rest } = user;
    return {
      exportedAt: new Date().toISOString(),
      ...rest,
      activeSessions: refreshTokens,
      // Each photo has a download link valid for 24 hours.
      photos: await this.photos.exportList(userId),
    };
  }
}
