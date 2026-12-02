import type { ContentCard, ContentType } from '@vibe/shared';
import type { Href } from 'expo-router';
import type { BrowsableType } from '../api/endpoints';

const label: Record<ContentType, string> = {
  pose: 'Pose',
  reel: 'Reel',
  outfit: 'Outfit',
  beauty: 'Beauty',
};

export function isBrowsable(type: ContentType): type is BrowsableType {
  return type === 'pose' || type === 'reel' || type === 'outfit';
}

export function contentHref(card: Pick<ContentCard, 'type' | 'slug'>): Href {
  const type = isBrowsable(card.type) ? card.type : 'pose';
  return { pathname: `/${type}/[slug]`, params: { slug: card.slug } } as Href;
}

/** "Pose · Café", "Reel · Outfit" */
export function cardSubtitle(card: Pick<ContentCard, 'type' | 'category'>): string {
  return `${label[card.type]} · ${card.category.name}`;
}

export function formatSeconds(total: number): string {
  if (total < 60) return `${total} s`;
  const m = Math.floor(total / 60);
  const s = total % 60;
  return s ? `${m} min ${s} s` : `${m} min`;
}

export function capitalize(s: string): string {
  return s ? s[0]!.toUpperCase() + s.slice(1) : s;
}

/** First letters for the avatar: "Ani Petrosyan" → "AP", email fallback. */
export function initials(
  name: string | null | undefined,
  email: string | null | undefined,
): string {
  const source = name?.trim() || email?.split('@')[0] || '';
  const parts = source.split(/[\s._-]+/).filter(Boolean);
  const letters = parts.length > 1 ? parts[0]![0]! + parts[1]![0]! : source.slice(0, 2);
  return letters.toUpperCase() || '✦';
}
