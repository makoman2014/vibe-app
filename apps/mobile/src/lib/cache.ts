import type { QueryClient } from '@tanstack/react-query';
import type { ContentCard } from '@vibe/shared';

type CardPatch = Partial<Pick<ContentCard, 'isSaved' | 'myReaction'>>;

/**
 * Returns `data` with every content card whose id is `contentId` patched.
 * Unchanged branches keep their identity so React Query does not re-render them.
 */
export function patchCards<T>(data: T, contentId: string, patch: CardPatch): T {
  const walk = (node: unknown): unknown => {
    if (Array.isArray(node)) {
      let changed = false;
      const next = node.map((item) => {
        const out = walk(item);
        if (out !== item) changed = true;
        return out;
      });
      return changed ? next : node;
    }
    if (node && typeof node === 'object') {
      const obj = node as Record<string, unknown>;
      let changed = false;
      const next: Record<string, unknown> = {};
      for (const [k, v] of Object.entries(obj)) {
        const out = walk(v);
        if (out !== v) changed = true;
        next[k] = out;
      }
      if (obj.id === contentId && typeof obj.slug === 'string' && typeof obj.type === 'string') {
        return { ...next, ...patch };
      }
      return changed ? next : node;
    }
    return node;
  };
  return walk(data) as T;
}

/** Apply a card patch to every cached query (home, lists, details, search, saves). */
export function patchCardEverywhere(qc: QueryClient, contentId: string, patch: CardPatch): void {
  for (const query of qc.getQueryCache().getAll()) {
    const data = query.state.data;
    if (data === undefined) continue;
    const next = patchCards(data, contentId, patch);
    if (next !== data) qc.setQueryData(query.queryKey, next);
  }
}
