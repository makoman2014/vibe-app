/**
 * Runtime configuration. EXPO_PUBLIC_* values are inlined at build time,
 * so they must never hold secrets.
 */
export const API_URL = checkApiUrl(
  process.env.EXPO_PUBLIC_API_URL ?? 'http://localhost:3000/v1',
  typeof __DEV__ !== 'undefined' && __DEV__,
);

/**
 * A release build must talk to the API over HTTPS: tokens and passwords travel in
 * these requests. Plain http is allowed only in development and for a local test
 * API on this machine (the browser e2e build).
 */
export function checkApiUrl(url: string, dev: boolean): string {
  // A regex, not `new URL()`: React Native's URL does not implement every field.
  const local = /^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?(\/|$)/i.test(url);
  if (!dev && !/^https:\/\//i.test(url) && !local) {
    throw new Error(`EXPO_PUBLIC_API_URL must use https in release builds (got ${url})`);
  }
  return url;
}
