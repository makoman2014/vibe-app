import type { User, UserPreferences } from '@prisma/client';
import type { MeResponse } from '@vibe/shared';

export function toMeResponse(user: User & { preferences: UserPreferences | null }): MeResponse {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    role: user.role,
    locale: user.locale,
    createdAt: user.createdAt.toISOString(),
    avatarPhotoId: user.avatarPhotoId,
    preferences: {
      interests: user.preferences?.interests ?? [],
      goal: user.preferences?.goal ?? null,
      analyticsOptIn: user.preferences?.analyticsOptIn ?? false,
      onboardingCompleted: Boolean(user.preferences?.onboardingCompletedAt),
    },
  };
}
