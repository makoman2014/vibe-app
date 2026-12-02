'use server';

import { resetPasswordSchema } from '@vibe/shared';
import { apiUrl } from '@/lib/session';

export interface ResetState {
  error?: string;
  done?: boolean;
}

/**
 * Public page for the link in the password-reset email. It works for app users too
 * (the email must be an https link to open on any phone), so it never signs in here.
 */
export async function resetPassword(_prev: ResetState, form: FormData): Promise<ResetState> {
  const password = form.get('password');
  if (password !== form.get('confirm')) return { error: 'The passwords do not match.' };
  const parsed = resetPasswordSchema.safeParse({ token: form.get('token'), password });
  if (!parsed.success) {
    const tokenBad = parsed.error.issues.some((i) => i.path[0] === 'token');
    return {
      error: tokenBad
        ? 'This reset link is invalid or has expired. Request a new one in the app.'
        : 'Use 8 to 128 characters.',
    };
  }

  const res = await fetch(apiUrl('/auth/password/reset'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed.data),
    cache: 'no-store',
  }).catch(() => undefined);
  if (!res) return { error: 'The server is not reachable. Try again in a minute.' };
  if (res.status === 429) return { error: 'Too many attempts. Try again later.' };
  if (res.status === 400) {
    return { error: 'This reset link is invalid or has expired. Request a new one in the app.' };
  }
  if (!res.ok) return { error: 'Something went wrong. Try again.' };
  return { done: true };
}
