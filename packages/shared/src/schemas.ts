import { z } from 'zod';
import { INTERESTS, USER_GOALS, USER_ROLES } from './enums';

/** Request/response schemas shared by mobile, admin and api. More are added per module in Phase 7. */

export const emailSchema = z.string().trim().toLowerCase().email().max(320);
export const passwordSchema = z
  .string()
  .min(8, 'Password must be at least 8 characters')
  .max(128, 'Password is too long');

export const registerSchema = z.object({
  email: emailSchema,
  password: passwordSchema,
  displayName: z.string().trim().min(1).max(60).optional(),
  ageConfirmed: z.literal(true, { error: 'You must be 16 or older' }),
  termsAccepted: z.literal(true, { error: 'You must accept the terms' }),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const preferencesSchema = z.object({
  interests: z
    .array(z.enum(INTERESTS))
    .max(INTERESTS.length)
    .transform((list) => [...new Set(list)]),
  goal: z.enum(USER_GOALS).nullable(),
  analyticsOptIn: z.boolean().optional(),
});
export type PreferencesInput = z.infer<typeof preferencesSchema>;

/** Opaque refresh token issued by the API. */
export const refreshTokenSchema = z.string().min(20).max(200);

export const refreshSchema = z.object({ refreshToken: refreshTokenSchema });
export type RefreshInput = z.infer<typeof refreshSchema>;

export const logoutSchema = refreshSchema;
export type LogoutInput = RefreshInput;

export const forgotPasswordSchema = z.object({ email: emailSchema });
export type ForgotPasswordInput = z.infer<typeof forgotPasswordSchema>;

export const resetPasswordSchema = z.object({
  token: z.string().min(20).max(200),
  password: passwordSchema,
});
export type ResetPasswordInput = z.infer<typeof resetPasswordSchema>;

export const updateMeSchema = z
  .object({
    displayName: z.string().trim().min(1).max(60).nullable().optional(),
    locale: z.enum(['en', 'hy', 'ru']).optional(),
  })
  .strict();
export type UpdateMeInput = z.infer<typeof updateMeSchema>;

export interface AuthTokens {
  accessToken: string;
  /** Seconds until the access token expires. */
  expiresIn: number;
  refreshToken: string;
  tokenType: 'Bearer';
}

export interface MeResponse {
  id: string;
  email: string | null;
  displayName: string | null;
  role: (typeof USER_ROLES)[number];
  locale: string;
  createdAt: string;
  /** One of the user's own photos chosen as profile photo (see GET /me/photos), or null. */
  avatarPhotoId: string | null;
  preferences: {
    interests: (typeof INTERESTS)[number][];
    goal: (typeof USER_GOALS)[number] | null;
    analyticsOptIn: boolean;
    onboardingCompleted: boolean;
  };
}

export interface AuthResponse {
  user: MeResponse;
  tokens: AuthTokens;
}

export const cursorPageQuerySchema = z.object({
  cursor: z.string().max(200).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type CursorPageQuery = z.infer<typeof cursorPageQuerySchema>;

export interface CursorPage<T> {
  items: T[];
  nextCursor: string | null;
}

export const healthResponseSchema = z.object({
  status: z.literal('ok'),
  version: z.string(),
  /** Git commit of the running build (set by the host), so a deploy can be verified. */
  commit: z.string().nullable(),
  uptimeSec: z.number().nonnegative(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;
