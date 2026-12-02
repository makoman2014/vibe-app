import { validateEnv } from './env';

describe('validateEnv', () => {
  const base = {
    DATABASE_URL: 'postgresql://u:p@localhost:5432/db',
    JWT_ACCESS_SECRET: 'test-secret-that-is-long-enough-1234567890',
  };

  it('applies defaults', () => {
    const env = validateEnv(base);
    expect(env.PORT).toBe(3000);
    expect(env.APP_ENV).toBe('local');
    expect(env.CORS_ORIGINS).toEqual([]);
  });

  it('parses CORS origins list', () => {
    const env = validateEnv({ ...base, CORS_ORIGINS: 'http://a.test, http://b.test' });
    expect(env.CORS_ORIGINS).toEqual(['http://a.test', 'http://b.test']);
  });

  it('rejects a missing or non-Postgres DATABASE_URL', () => {
    expect(() => validateEnv({})).toThrow(/DATABASE_URL/);
    expect(() => validateEnv({ DATABASE_URL: 'mysql://x@y/z' })).toThrow(/PostgreSQL/);
  });

  it('rejects an invalid PORT', () => {
    expect(() => validateEnv({ ...base, PORT: '70000' })).toThrow(/PORT/);
  });

  it('requires a long JWT secret', () => {
    expect(() => validateEnv({ ...base, JWT_ACCESS_SECRET: 'short' })).toThrow(/JWT_ACCESS_SECRET/);
  });

  it('refuses the example secret and log-only email outside local', () => {
    const deployed = {
      ...base,
      APP_ENV: 'staging',
      JWT_ACCESS_SECRET: 'change-me-local-only-secret-at-least-32-chars',
    };
    expect(() => validateEnv(deployed)).toThrow(/JWT_ACCESS_SECRET/);
    expect(() => validateEnv(deployed)).toThrow(/MAIL_TRANSPORT/);
  });

  it('refuses repository secrets, weak secrets, non-production mode and open CORS when deployed', () => {
    const good = {
      ...base,
      APP_ENV: 'production',
      NODE_ENV: 'production',
      MAIL_TRANSPORT: 'resend',
      RESEND_API_KEY: 're_test',
      JWT_ACCESS_SECRET: 'Q7m+v2Lx9pR4tW8zK1nB6cY3hJ5dF0gS',
      CORS_ORIGINS: 'https://admin.vibe.example',
    };
    expect(() => validateEnv(good)).not.toThrow();
    for (const secret of [
      'ci-only-secret-that-is-long-enough-0123456789',
      'e2e-only-secret-that-is-long-enough-0123456789',
      'aaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa',
    ]) {
      expect(() => validateEnv({ ...good, JWT_ACCESS_SECRET: secret })).toThrow(
        /JWT_ACCESS_SECRET/,
      );
    }
    expect(() => validateEnv({ ...good, NODE_ENV: 'development' })).toThrow(/NODE_ENV/);
    expect(() => validateEnv({ ...good, CORS_ORIGINS: '*' })).toThrow(/CORS_ORIGINS/);
    expect(() => validateEnv({ ...good, CORS_ORIGINS: 'http://admin.vibe.example' })).toThrow(
      /CORS_ORIGINS/,
    );
  });

  it('requires credentials for the chosen mail transport', () => {
    expect(() => validateEnv({ ...base, MAIL_TRANSPORT: 'resend' })).toThrow(/RESEND_API_KEY/);
    expect(() => validateEnv({ ...base, MAIL_TRANSPORT: 'smtp' })).toThrow(/SMTP_URL/);
  });

  it('refuses to put user photos in the public content bucket', () => {
    expect(() => validateEnv({ ...base, R2_BUCKET: 'vibe', R2_PRIVATE_BUCKET: 'vibe' })).toThrow(
      /R2_PRIVATE_BUCKET/,
    );
    expect(
      validateEnv({ ...base, R2_BUCKET: 'vibe', R2_PRIVATE_BUCKET: 'vibe-private' })
        .R2_PRIVATE_BUCKET,
    ).toBe('vibe-private');
  });
});
