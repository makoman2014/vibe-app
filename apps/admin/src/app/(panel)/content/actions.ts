'use server';

import { adminContentCreateSchema, type AdminContentFull } from '@vibe/shared';
import { revalidatePath } from 'next/cache';
import { redirect } from 'next/navigation';
import { api, ApiCallError } from '@/lib/api';
import { formToPayload } from '@/lib/content-form';

export interface FormState {
  errors?: string[];
  saved?: boolean;
}

export async function saveContent(_prev: FormState, form: FormData): Promise<FormState> {
  const id = String(form.get('id') ?? '');
  const parsed = adminContentCreateSchema.safeParse(formToPayload(form));
  if (!parsed.success) {
    return { errors: parsed.error.issues.map((i) => `${i.path.join('.')}: ${i.message}`) };
  }
  let saved: AdminContentFull;
  try {
    saved = await api<AdminContentFull>(id ? `/admin/content/${id}` : '/admin/content', {
      method: id ? 'PUT' : 'POST',
      body: JSON.stringify(parsed.data),
    });
  } catch (err) {
    if (err instanceof ApiCallError) return { errors: err.lines };
    throw err;
  }
  revalidatePath('/content');
  if (!id) redirect(`/content/${saved.id}`);
  return { saved: true };
}

export interface StatusState {
  errors?: string[];
}

/** publish | unpublish | archive | delete, chosen by the button that was pressed. */
export async function changeStatus(_prev: StatusState, form: FormData): Promise<StatusState> {
  const id = String(form.get('id'));
  const op = String(form.get('op'));
  const publishAt = String(form.get('publishAt') ?? '');
  try {
    if (op === 'delete') {
      await api(`/admin/content/${id}`, { method: 'DELETE' });
    } else if (['publish', 'unpublish', 'archive'].includes(op)) {
      await api(`/admin/content/${id}/${op}`, {
        method: 'POST',
        body: JSON.stringify(op === 'publish' && publishAt ? { publishAt } : {}),
      });
    }
  } catch (err) {
    if (err instanceof ApiCallError) return { errors: err.lines };
    throw err;
  }
  revalidatePath('/content');
  revalidatePath(`/content/${id}`);
  if (op === 'delete') redirect('/content');
  return {};
}
