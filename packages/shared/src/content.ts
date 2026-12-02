import { z } from 'zod';
import {
  CONTENT_TYPES,
  DIFFICULTIES,
  FEEDBACK_CATEGORIES,
  REACTION_VALUES,
  TAG_GROUPS,
  type ContentType,
  type Difficulty,
  type ReactionValue,
  type TagGroup,
} from './enums';

/** Comma-separated slug list in a query string, e.g. ?location=cafe,street */
const slugList = z
  .string()
  .max(300)
  .transform((v) =>
    v
      .split(',')
      .map((s) => s.trim().toLowerCase())
      .filter(Boolean),
  )
  .pipe(z.array(z.string().regex(/^[a-z0-9-]{1,60}$/)).max(10));

export const contentListQuerySchema = z
  .object({
    cursor: z.string().max(300).optional(),
    limit: z.coerce.number().int().min(1).max(50).default(20),
    category: z
      .string()
      .regex(/^[a-z0-9-]{1,60}$/)
      .optional(),
    difficulty: z.enum(DIFFICULTIES).optional(),
  })
  .extend(
    Object.fromEntries(TAG_GROUPS.map((g) => [g, slugList.optional()])) as Record<
      TagGroup,
      z.ZodOptional<typeof slugList>
    >,
  );
export type ContentListQuery = z.infer<typeof contentListQuerySchema>;

export const searchQuerySchema = z.object({
  q: z.string().trim().min(2).max(100),
  type: z.enum(CONTENT_TYPES).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type SearchQuery = z.infer<typeof searchQuerySchema>;

export const savesQuerySchema = z.object({
  type: z.enum(CONTENT_TYPES).optional(),
  cursor: z.string().max(300).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
export type SavesQuery = z.infer<typeof savesQuerySchema>;

export const collectionNameSchema = z.object({ name: z.string().trim().min(1).max(60) });
export type CollectionNameInput = z.infer<typeof collectionNameSchema>;

export const reactionSchema = z.object({ value: z.enum(REACTION_VALUES) });
export type ReactionInput = z.infer<typeof reactionSchema>;

export const feedbackSchema = z.object({
  category: z.enum(FEEDBACK_CATEGORIES),
  message: z.string().trim().min(3).max(1000),
  appVersion: z.string().trim().max(20).optional(),
  platform: z.enum(['ios', 'android', 'web']).optional(),
});
export type FeedbackInput = z.infer<typeof feedbackSchema>;

export interface MediaRef {
  url: string | null;
  width: number | null;
  height: number | null;
  blurhash: string | null;
  alt: string | null;
}

export interface TagRef {
  group: TagGroup;
  slug: string;
  name: string;
}

export interface ContentCard {
  id: string;
  type: ContentType;
  slug: string;
  title: string;
  summary: string;
  category: { slug: string; name: string };
  difficulty: Difficulty | null;
  isPremium: boolean;
  cover: MediaRef | null;
  tags: TagRef[];
  publishedAt: string;
  /** Present only for signed-in requests. */
  isSaved?: boolean;
  myReaction?: ReactionValue | null;
}

export interface PoseDetailBody {
  handsTip: string;
  bodyTip: string;
  gazeTip: string;
  cameraTip: string;
  extraTips: string[];
  peopleCount: number;
}

export interface ReelDetailBody {
  hook: string;
  totalDurationSec: number;
  audioTip: string | null;
  captions: string[];
  hashtags: string[];
  shots: {
    position: number;
    description: string;
    cameraAngle: string | null;
    movement: string | null;
    lighting: string | null;
    durationSec: number;
  }[];
}

export interface OutfitDetailBody {
  palette: string[];
  accessories: string[];
  stylingTip: string | null;
  items: { position: number; kind: string; name: string }[];
}

export interface ContentDetail extends ContentCard {
  media: (MediaRef & { credit: string | null })[];
  pose?: PoseDetailBody;
  reel?: ReelDetailBody;
  outfit?: OutfitDetailBody;
  related: ContentCard[];
  reactions: { up: number; down: number };
}

export interface CategoriesResponse {
  categories: { type: ContentType; slug: string; name: string; description: string | null }[];
  tags: TagRef[];
}

export interface HomeResponse {
  forYou: ContentCard[];
  sections: { type: ContentType; title: string; items: ContentCard[] }[];
}

export interface CollectionSummary {
  id: string;
  name: string;
  itemCount: number;
  cover: MediaRef | null;
  updatedAt: string;
}
