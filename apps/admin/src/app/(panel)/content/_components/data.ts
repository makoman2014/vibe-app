import 'server-only';
import type { CategoriesResponse } from '@vibe/shared';
import { api } from '@/lib/api';

interface MediaRow {
  id: string;
  storageKey: string;
  altText: string | null;
  license: string;
}

export async function formData() {
  const [categories, media] = await Promise.all([
    api<CategoriesResponse>('/categories'),
    api<{ items: MediaRow[] }>('/admin/media?limit=100'),
  ]);
  return {
    categories,
    media: media.items.map((m) => ({
      id: m.id,
      label: `${m.altText ?? m.storageKey.split('/').pop()} (${m.license})`,
    })),
  };
}
