import { $Enums } from '@prisma/client';
import {
  CONTENT_STATUSES,
  CONTENT_TYPES,
  DIFFICULTIES,
  FEEDBACK_CATEGORIES,
  INTERESTS,
  REACTION_VALUES,
  TAG_GROUPS,
  USER_GOALS,
  USER_ROLES,
} from '@vibe/shared';

/** The shared enums used by the apps must match the database enums exactly. */
describe('shared enums match the Prisma schema', () => {
  it.each([
    ['UserRole', USER_ROLES, $Enums.UserRole],
    ['ContentType', CONTENT_TYPES, $Enums.ContentType],
    ['ContentStatus', CONTENT_STATUSES, $Enums.ContentStatus],
    ['Interest', INTERESTS, $Enums.Interest],
    ['UserGoal', USER_GOALS, $Enums.UserGoal],
    ['TagGroup', TAG_GROUPS, $Enums.TagGroup],
    ['Difficulty', DIFFICULTIES, $Enums.Difficulty],
    ['ReactionValue', REACTION_VALUES, $Enums.ReactionValue],
    ['FeedbackCategory', FEEDBACK_CATEGORIES, $Enums.FeedbackCategory],
  ] as const)('%s', (_name, shared, prisma) => {
    expect([...shared].sort()).toEqual(Object.values(prisma).sort());
  });
});
