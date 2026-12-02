import { z } from 'zod';
import { INTERESTS, USER_GOALS } from './enums';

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
  ageConfirmed: z.literal(true, { errorMap: () => ({ message: 'You must be 16 or older' }) }),
  termsAccepted: z.literal(true, { errorMap: () => ({ message: 'You must accept the terms' }) }),
});
export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: emailSchema,
  password: z.string().min(1).max(128),
});
export type LoginInput = z.infer<typeof loginSchema>;

export const preferencesSchema = z.object({
  interests: z.array(z.enum(INTERESTS)).max(INTERESTS.length),
  goal: z.enum(USER_GOALS).nullable(),
});
export type PreferencesInput = z.infer<typeof preferencesSchema>;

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
  uptimeSec: z.number().nonnegative(),
});
export type HealthResponse = z.infer<typeof healthResponseSchema>;
