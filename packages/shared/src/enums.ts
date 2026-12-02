/**
 * Enums mirrored from the database (apps/api/prisma/schema.prisma).
 * Keep in sync: a test in apps/api checks these against the Prisma enums.
 */
export const USER_ROLES = ['user', 'editor', 'admin'] as const;
export type UserRole = (typeof USER_ROLES)[number];

export const CONTENT_TYPES = ['pose', 'reel', 'outfit', 'beauty'] as const;
export type ContentType = (typeof CONTENT_TYPES)[number];

export const CONTENT_STATUSES = ['draft', 'published', 'archived'] as const;
export type ContentStatus = (typeof CONTENT_STATUSES)[number];

export const INTERESTS = ['photos', 'fashion', 'beauty', 'video', 'travel'] as const;
export type Interest = (typeof INTERESTS)[number];

export const USER_GOALS = ['take_photo', 'make_reel', 'pick_outfit'] as const;
export type UserGoal = (typeof USER_GOALS)[number];

export const TAG_GROUPS = [
  'location',
  'occasion',
  'style',
  'season',
  'color',
  'vibe',
  'people',
] as const;
export type TagGroup = (typeof TAG_GROUPS)[number];

export const DIFFICULTIES = ['easy', 'medium', 'hard'] as const;
export type Difficulty = (typeof DIFFICULTIES)[number];

export const REACTION_VALUES = ['up', 'down'] as const;
export type ReactionValue = (typeof REACTION_VALUES)[number];

export const FEEDBACK_CATEGORIES = ['bug', 'idea', 'content', 'other'] as const;
export type FeedbackCategory = (typeof FEEDBACK_CATEGORIES)[number];
