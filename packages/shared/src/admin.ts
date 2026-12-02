import { z } from 'zod';
import {
  CONTENT_STATUSES,
  CONTENT_TYPES,
  DIFFICULTIES,
  FEEDBACK_CATEGORIES,
  USER_ROLES,
  type ContentStatus,
  type ContentType,
  type UserRole,
} from './enums';
import type { ContentDetail } from './content';

const text = (max: number) => z.string().trim().min(1).max(max);
const optionalText = (max: number) => z.string().trim().max(max).nullable().optional();
const slug = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'Use lowercase letters, numbers and dashes')
  .max(120);
const hexColor = z.string().regex(/^#[0-9A-Fa-f]{6}$/, 'Use a #RRGGBB color');
const uuid = z.string().uuid();

export const poseDetailInput = z.object({
  handsTip: text(300),
  bodyTip: text(300),
  gazeTip: text(300),
  cameraTip: text(300),
  extraTips: z.array(text(300)).max(10).default([]),
  peopleCount: z.number().int().min(1).max(10).default(1),
});

export const reelDetailInput = z.object({
  hook: text(200),
  audioTip: optionalText(300),
  captions: z.array(text(300)).max(10).default([]),
  hashtags: z
    .array(z.string().regex(/^#?[\p{L}\p{N}_]{1,50}$/u))
    .max(30)
    .default([]),
  shots: z
    .array(
      z.object({
        description: text(300),
        cameraAngle: optionalText(120),
        movement: optionalText(120),
        lighting: optionalText(120),
        durationSec: z.number().int().min(1).max(120),
      }),
    )
    .min(1)
    .max(20),
});

export const outfitDetailInput = z.object({
  palette: z.array(hexColor).max(8).default([]),
  accessories: z.array(text(120)).max(15).default([]),
  stylingTip: optionalText(300),
  items: z
    .array(z.object({ kind: text(40), name: text(120) }))
    .min(1)
    .max(15),
});

const baseFields = {
  slug,
  title: text(120),
  summary: text(500),
  categorySlug: z.string().regex(/^[a-z0-9-]{1,60}$/),
  difficulty: z.enum(DIFFICULTIES).nullable().optional(),
  isPremium: z.boolean().default(false),
  featuredRank: z.number().int().min(1).max(1000).nullable().optional(),
  coverMediaId: uuid.nullable().optional(),
  mediaIds: z.array(uuid).max(10).default([]),
  /** "group:slug", e.g. "location:cafe" */
  tags: z
    .array(z.string().regex(/^[a-z]+:[a-z0-9-]{1,60}$/))
    .max(20)
    .default([]),
  relatedIds: z.array(uuid).max(10).default([]),
};

export const adminContentCreateSchema = z.discriminatedUnion('type', [
  z.object({ type: z.literal('pose'), ...baseFields, pose: poseDetailInput }),
  z.object({ type: z.literal('reel'), ...baseFields, reel: reelDetailInput }),
  z.object({ type: z.literal('outfit'), ...baseFields, outfit: outfitDetailInput }),
]);
export type AdminContentCreateInput = z.infer<typeof adminContentCreateSchema>;

/** Same shape as create; the type cannot change after creation. */
export const adminContentUpdateSchema = adminContentCreateSchema;
export type AdminContentUpdateInput = AdminContentCreateInput;

export const adminContentListQuerySchema = z.object({
  type: z.enum(CONTENT_TYPES).optional(),
  status: z.enum(CONTENT_STATUSES).optional(),
  q: z.string().trim().max(100).optional(),
  cursor: z.string().max(300).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(30),
});
export type AdminContentListQuery = z.infer<typeof adminContentListQuerySchema>;

export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;
export const MAX_UPLOAD_BYTES = 10 * 1024 * 1024;

export const uploadUrlSchema = z.object({
  mimeType: z.enum(ALLOWED_IMAGE_TYPES),
  sizeBytes: z.number().int().min(1).max(MAX_UPLOAD_BYTES),
});
export type UploadUrlInput = z.infer<typeof uploadUrlSchema>;

export const createMediaSchema = z.object({
  storageKey: z.string().regex(/^uploads\/\d{4}\/\d{2}\/[0-9a-f-]{36}\.(jpg|png|webp)$/),
  mimeType: z.enum(ALLOWED_IMAGE_TYPES),
  sizeBytes: z.number().int().min(1).max(MAX_UPLOAD_BYTES),
  width: z.number().int().min(1).max(10_000).nullable().optional(),
  height: z.number().int().min(1).max(10_000).nullable().optional(),
  altText: optionalText(300),
  /** Where the image comes from: own shoot, photographer, stock URL. Required for rights. */
  source: text(300),
  /** E.g. "owned", "commissioned", "Unsplash License". "placeholder" cannot be published. */
  license: text(120),
  credit: optionalText(200),
});
export type CreateMediaInput = z.infer<typeof createMediaSchema>;

export const roleChangeSchema = z.object({ role: z.enum(USER_ROLES) });
export type RoleChangeInput = z.infer<typeof roleChangeSchema>;

export const adminUsersQuerySchema = z.object({
  q: z.string().trim().max(100).optional(),
  role: z.enum(USER_ROLES).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export const feedbackStatusSchema = z.object({ status: z.enum(['new', 'reviewed', 'closed']) });
export const adminFeedbackQuerySchema = z.object({
  status: z.enum(['new', 'reviewed', 'closed']).optional(),
  category: z.enum(FEEDBACK_CATEGORIES).optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
});

export interface AdminContentRow {
  id: string;
  type: ContentType;
  slug: string;
  title: string;
  status: ContentStatus;
  categorySlug: string;
  publishedAt: string | null;
  updatedAt: string;
  hasCover: boolean;
}

export interface AdminContentFull
  extends Omit<ContentDetail, 'related' | 'reactions' | 'publishedAt'> {
  status: ContentStatus;
  /** null while the item has never been published. */
  publishedAt: string | null;
  featuredRank: number | null;
  coverMediaId: string | null;
  mediaIds: string[];
  relatedIds: string[];
  updatedAt: string;
}

export interface UploadUrlResponse {
  uploadUrl: string;
  storageKey: string;
  /** Headers the browser must send with the PUT request. */
  headers: Record<string, string>;
  expiresInSec: number;
}

export interface AdminUserRow {
  id: string;
  email: string | null;
  displayName: string | null;
  role: UserRole;
  createdAt: string;
  lastLoginAt: string | null;
}
