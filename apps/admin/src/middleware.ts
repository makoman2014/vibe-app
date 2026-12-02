import { NextResponse, type NextRequest } from 'next/server';
import type { AuthTokens } from '@vibe/shared';
import { ACCESS_COOKIE, REFRESH_COOKIE, apiUrl, clearTokens, writeTokens } from './lib/session';

/** Refresh when less than this is left on the access token (it lives 15 minutes). */
const REFRESH_BEFORE_SEC = 120;

/** Seconds left on a JWT, read without verifying (the API verifies it on every call). */
function secondsLeft(jwt: string | undefined): number {
  if (!jwt) return 0;
  try {
    const payload = JSON.parse(atob(jwt.split('.')[1]!.replace(/-/g, '+').replace(/_/g, '/')));
    return Number(payload.exp) - Date.now() / 1000;
  } catch {
    return 0;
  }
}

/**
 * Keeps the admin signed in: refreshes the access token shortly before it expires,
 * and sends signed-out visitors to /login.
 */
export async function middleware(req: NextRequest) {
  // Public pages: the sign-in form and the password-reset link from emails.
  if (req.nextUrl.pathname === '/reset-password') return NextResponse.next();
  const isLogin = req.nextUrl.pathname === '/login';
  const access = req.cookies.get(ACCESS_COOKIE)?.value;
  const refresh = req.cookies.get(REFRESH_COOKIE)?.value;

  if (secondsLeft(access) > REFRESH_BEFORE_SEC) return NextResponse.next();

  // Never rotate tokens on link prefetches: the browser may drop a prefetch response,
  // and with it the new refresh token, which would end the session.
  const isPrefetch =
    req.headers.get('next-router-prefetch') === '1' ||
    req.headers.get('purpose') === 'prefetch' ||
    req.headers.get('sec-purpose')?.includes('prefetch');
  if (isPrefetch && secondsLeft(access) > 0) return NextResponse.next();

  if (refresh) {
    const res = await fetch(apiUrl('/auth/refresh'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ refreshToken: refresh }),
      cache: 'no-store',
    }).catch(() => undefined);
    if (res?.ok) {
      const tokens = (await res.json()) as AuthTokens;
      // Make the new token visible to this request's server components too.
      req.cookies.set(ACCESS_COOKIE, tokens.accessToken);
      const next = NextResponse.next({ request: { headers: req.headers } });
      writeTokens(next.cookies, tokens);
      return next;
    }
  }

  // Refresh lost a race with a parallel request: the current token still works.
  if (secondsLeft(access) > 5 || isLogin) return NextResponse.next();
  const to = NextResponse.redirect(new URL('/login', req.url));
  clearTokens(to.cookies);
  return to;
}

export const config = {
  matcher: ['/((?!_next/static|_next/image|favicon.ico).*)'],
};
