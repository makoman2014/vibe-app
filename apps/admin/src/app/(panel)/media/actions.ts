'use server';

import { createMediaSchema, uploadUrlSchema, type UploadUrlResponse } from '@vibe/shared';
import { revalidatePath } from 'next/cache';
import { api, ApiCallError } from '@/lib/api';

export async function requestUploadUrl(
  mimeType: string,
  sizeBytes: number,
): Promise<{ ok: true; data: UploadUrlResponse } | { ok: false; error: string }> {
  const parsed = uploadUrlSchema.safeParse({ mimeType, sizeBytes });
  if (!parsed.success) return { ok: false, error: 'Use a JPEG, PNG or WebP image up to 10 MB.' };
  try {
    const data = await api<UploadUrlResponse>('/admin/media/upload-url', {
      method: 'POST',
      body: JSON.stringify(parsed.data),
    });
    return { ok: true, data };
  } catch (err) {
    if (err instanceof ApiCallError) return { ok: false, error: err.message };
    throw err;
  }
}

export async function registerMedia(input: unknown): Promise<{ ok: boolean; error?: string }> {
  const parsed = createMediaSchema.safeParse(input);
  if (!parsed.success) {
    return {
      ok: false,
      error: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`).join('; '),
    };
  }
  try {
    await api('/admin/media', { method: 'POST', body: JSON.stringify(parsed.data) });
  } catch (err) {
    if (err instanceof ApiCallError) return { ok: false, error: err.lines.join('; ') };
    throw err;
  }
  revalidatePath('/media');
  return { ok: true };
}
