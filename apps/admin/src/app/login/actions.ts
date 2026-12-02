'use server';

import { loginSchema, type AuthResponse } from '@vibe/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { apiUrl, clearTokens, writeTokens } from '@/lib/session';

export interface LoginState {
  error?: string;
}

export async function login(_prev: LoginState, form: FormData): Promise<LoginState> {
  const parsed = loginSchema.safeParse({
    email: form.get('email'),
    password: form.get('password'),
  });
  if (!parsed.success) return { error: 'Enter your email and password.' };

  const res = await fetch(apiUrl('/auth/login'), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(parsed.data),
    cache: 'no-store',
  }).catch(() => undefined);
  if (!res) return { error: 'The API is not reachable.' };
  if (res.status === 429) return { error: 'Too many attempts. Try again in 15 minutes.' };
  if (!res.ok) return { error: 'Email or password is incorrect.' };

  const body = (await res.json()) as AuthResponse;
  if (body.user.role !== 'editor' && body.user.role !== 'admin') {
    // Sign the session out again: regular users have no access here.
    await fetch(apiUrl('/auth/logout'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: body.tokens.refreshToken }),
    }).catch(() => undefined);
    return { error: 'This account has no access to the admin panel.' };
  }
  writeTokens(await cookies(), body.tokens);
  redirect('/content');
}

export async function logout(): Promise<void> {
  const store = await cookies();
  const refresh = store.get('vibe_admin_rt')?.value;
  if (refresh) {
    await fetch(apiUrl('/auth/logout'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
    }).catch(() => undefined);
  }
  clearTokens(store);
  redirect('/login');
}
