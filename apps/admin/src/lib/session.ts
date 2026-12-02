import type { AuthTokens } from '@vibe/shared';

export const ACCESS_COOKIE = 'vibe_admin_at';
export const REFRESH_COOKIE = 'vibe_admin_rt';

/** httpOnly + SameSite=Strict: not readable by scripts, not sent on cross-site requests. */
export function cookieOptions(maxAgeSec: number) {
  return {
    httpOnly: true,
    sameSite: 'strict' as const,
    secure: process.env.NODE_ENV === 'production',
    path: '/',
    maxAge: maxAgeSec,
  };
}

export const REFRESH_MAX_AGE_SEC = 30 * 24 * 3600;

export interface CookieWriter {
  set(name: string, value: string, options: ReturnType<typeof cookieOptions>): unknown;
}

export function writeTokens(cookies: CookieWriter, tokens: AuthTokens): void {
  cookies.set(ACCESS_COOKIE, tokens.accessToken, cookieOptions(tokens.expiresIn));
  cookies.set(REFRESH_COOKIE, tokens.refreshToken, cookieOptions(REFRESH_MAX_AGE_SEC));
}

export function clearTokens(cookies: CookieWriter): void {
  cookies.set(ACCESS_COOKIE, '', cookieOptions(0));
  cookies.set(REFRESH_COOKIE, '', cookieOptions(0));
}

export function apiUrl(path: string): string {
  const base = process.env.API_URL ?? 'http://localhost:3000/v1';
  return `${base.replace(/\/$/, '')}${path}`;
}
