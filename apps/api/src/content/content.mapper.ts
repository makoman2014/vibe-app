import { Prisma, type MediaAsset } from '@prisma/client';
import type { ContentCard, ContentDetail, MediaRef } from '@vibe/shared';

/** Fields needed to render a card in a list. */
export const cardInclude = {
  category: { select: { slug: true, name: true } },
  cover: true,
  tags: { include: { tag: { select: { group: true, slug: true, name: true } } } },
} satisfies Prisma.ContentItemInclude;

export type CardRow = Prisma.ContentItemGetPayload<{ include: typeof cardInclude }>;

export const detailInclude = {
  ...cardInclude,
  pose: true,
  reel: { include: { shots: { orderBy: { position: 'asc' } } } },
  outfit: { include: { items: { orderBy: { position: 'asc' } } } },
  media: { include: { media: true }, orderBy: { position: 'asc' } },
} satisfies Prisma.ContentItemInclude;

export type DetailRow = Prisma.ContentItemGetPayload<{ include: typeof detailInclude }>;

export interface ViewerState {
  saved: Set<string>;
  reactions: Map<string, 'up' | 'down'>;
}

export function mediaRef(media: MediaAsset | null, cdnBaseUrl?: string): MediaRef | null {
  if (!media) return null;
  return {
    url: cdnBaseUrl ? `${cdnBaseUrl.replace(/\/$/, '')}/${media.storageKey}` : null,
    width: media.width,
    height: media.height,
    blurhash: media.blurhash,
    alt: media.altText,
  };
}

export function toCard(row: CardRow, cdnBaseUrl?: string, viewer?: ViewerState): ContentCard {
  return {
    id: row.id,
    type: row.type,
    slug: row.slug,
    title: row.title,
    summary: row.summary,
    category: row.category,
    difficulty: row.difficulty,
    isPremium: row.isPremium,
    cover: mediaRef(row.cover, cdnBaseUrl),
    tags: row.tags.map((t) => t.tag),
    publishedAt: (row.publishedAt ?? row.createdAt).toISOString(),
    ...(viewer
      ? { isSaved: viewer.saved.has(row.id), myReaction: viewer.reactions.get(row.id) ?? null }
      : {}),
  };
}

export function toDetail(
  row: DetailRow,
  related: ContentCard[],
  reactions: { up: number; down: number },
  cdnBaseUrl?: string,
  viewer?: ViewerState,
): ContentDetail {
  const detail: ContentDetail = {
    ...toCard(row, cdnBaseUrl, viewer),
    media: row.media.map((m) => ({
      ...(mediaRef(m.media, cdnBaseUrl) as MediaRef),
      credit: m.media.credit,
    })),
    related,
    reactions,
  };
  if (row.pose) {
    detail.pose = {
      handsTip: row.pose.handsTip,
      bodyTip: row.pose.bodyTip,
      gazeTip: row.pose.gazeTip,
      cameraTip: row.pose.cameraTip,
      extraTips: row.pose.extraTips,
      peopleCount: row.pose.peopleCount,
    };
  }
  if (row.reel) {
    detail.reel = {
      hook: row.reel.hook,
      totalDurationSec: row.reel.totalDurationSec,
      audioTip: row.reel.audioTip,
      captions: row.reel.captions,
      hashtags: row.reel.hashtags,
      shots: row.reel.shots.map((s) => ({
        position: s.position,
        description: s.description,
        cameraAngle: s.cameraAngle,
        movement: s.movement,
        lighting: s.lighting,
        durationSec: s.durationSec,
      })),
    };
  }
  if (row.outfit) {
    detail.outfit = {
      palette: row.outfit.palette,
      accessories: row.outfit.accessories,
      stylingTip: row.outfit.stylingTip,
      items: row.outfit.items.map((i) => ({ position: i.position, kind: i.kind, name: i.name })),
    };
  }
  return detail;
}
