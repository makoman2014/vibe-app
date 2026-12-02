/** Defaults for e2e runs; DATABASE_URL must point at a migrated test database. */
export function applyTestEnv(): void {
  process.env.NODE_ENV ??= 'test';
  process.env.APP_ENV ??= 'local';
  process.env.LOG_LEVEL ??= 'silent';
  process.env.TRUST_PROXY = '1';
  process.env.MAIL_TRANSPORT = 'log';
  process.env.JWT_ACCESS_SECRET ??= 'e2e-only-secret-that-is-long-enough-0123456789';
}
