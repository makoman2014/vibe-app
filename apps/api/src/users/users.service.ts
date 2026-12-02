import { HttpStatus, Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import type { MeResponse, PreferencesInput, UpdateMeInput } from '@vibe/shared';
import { TokensService } from '../auth/tokens.service';
import { ApiError } from '../common/api-error';
import type { Env } from '../config/env';
import { PrismaService } from '../prisma/prisma.service';
import { toMeResponse } from './users.mapper';

@Injectable()
export class UsersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tokens: TokensService,
    private readonly config: ConfigService<Env, true>,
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

  /** Hard-deletes accounts whose grace period is over. Related rows go by ON DELETE CASCADE. */
  async purgeDeletedAccounts(now = new Date()): Promise<number> {
    const days = this.config.get('ACCOUNT_DELETION_GRACE_DAYS', { infer: true });
    const cutoff = new Date(now.getTime() - days * 86_400_000);
    const res = await this.prisma.user.deleteMany({
      where: { deletionRequestedAt: { not: null, lte: cutoff } },
    });
    return res.count;
  }
}
