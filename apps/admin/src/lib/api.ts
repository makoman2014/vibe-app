import 'server-only';
import type { ApiErrorBody } from '@vibe/shared';
import { cookies } from 'next/headers';
import { redirect } from 'next/navigation';
import { ACCESS_COOKIE, apiUrl } from './session';

export class ApiCallError extends Error {
  constructor(
    readonly status: number,
    readonly body: ApiErrorBody['error'] | undefined,
  ) {
    super(body?.message ?? `API error ${status}`);
  }

  /** Human-readable lines for a form: message plus any details. */
  get lines(): string[] {
    const details = this.body?.details;
    if (Array.isArray(details)) {
      return details.map((d) =>
        typeof d === 'string'
          ? d
          : `${(d as { path?: string }).path ?? ''}: ${(d as { message?: string }).message ?? ''}`,
      );
    }
    return [this.message];
  }
}

/**
 * Calls the API from the server with the access token from the httpOnly cookie.
 * The middleware refreshes the token before it expires; a 401 here sends the
 * user to the sign-in page.
 */
export async function api<T>(path: string, init: RequestInit = {}): Promise<T> {
  const token = (await cookies()).get(ACCESS_COOKIE)?.value;
  const res = await fetch(apiUrl(path), {
    ...init,
    cache: 'no-store',
    headers: {
      ...(init.body ? { 'Content-Type': 'application/json' } : {}),
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...init.headers,
    },
  });
  if (res.status === 401) redirect('/login');
  if (res.status === 204) return undefined as T;
  const body: unknown = await res.json().catch(() => undefined);
  if (!res.ok) throw new ApiCallError(res.status, (body as ApiErrorBody | undefined)?.error);
  return body as T;
}
