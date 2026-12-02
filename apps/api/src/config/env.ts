import { z } from 'zod';

/**
 * Environment variables are validated once at startup. A missing or wrong value
 * stops the app immediately with a clear message instead of failing later.
 */
/**
 * Secrets that are public because they are written in this repository (example file,
 * CI, tests). They are fine locally but must never protect a deployed environment.
 */
const PUBLIC_SECRETS = new Set([
  'change-me-local-only-secret-at-least-32-chars',
  'ci-only-secret-that-is-long-enough-0123456789',
  'e2e-only-secret-that-is-long-enough-0123456789',
]);

export const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    APP_ENV: z.enum(['local', 'staging', 'production']).default('local'),
    PORT: z.coerce.number().int().min(1).max(65535).default(3000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    DATABASE_URL: z
      .string()
      .url()
      .refine((v) => v.startsWith('postgresql://') || v.startsWith('postgres://'), {
        message: 'DATABASE_URL must be a PostgreSQL connection string',
      }),
    CORS_ORIGINS: z
      .string()
      .default('')
      .transform((v) =>
        v
          .split(',')
          .map((s) => s.trim())
          .filter(Boolean),
      ),
    // Number of proxy hops in front of the API (Render = 1). Needed for the real client IP
    // in rate limiting. 0 = no proxy (local).
    TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),

    // General per-IP request limit per minute (auth routes have their own stricter limits).
    RATE_LIMIT_PER_MIN: z.coerce.number().int().min(10).max(10_000).default(100),

    // Auth
    JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET must be at least 32 characters'),
    JWT_ACCESS_TTL_SEC: z.coerce.number().int().min(60).max(3600).default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().min(1).max(90).default(30),
    PASSWORD_RESET_TTL_MIN: z.coerce.number().int().min(5).max(180).default(60),
    ACCOUNT_DELETION_GRACE_DAYS: z.coerce.number().int().min(0).max(30).default(30),
    // Link opened from the reset email; the token is appended as ?token=...
    PASSWORD_RESET_URL: z.string().min(1).default('vibe://reset-password'),

    // Object storage for images: Cloudflare R2 (S3-compatible). Unset = uploads disabled.
    R2_ACCOUNT_ID: z.string().optional(),
    R2_ACCESS_KEY_ID: z.string().optional(),
    R2_SECRET_ACCESS_KEY: z.string().optional(),
    R2_BUCKET: z.string().optional(),
    // Separate PRIVATE bucket for user photos (v2). No public domain/CDN on it. Unset = photo
    // upload disabled (503).
    R2_PRIVATE_BUCKET: z.string().optional(),
    // Override for other S3-compatible storage (e.g. MinIO in tests).
    S3_ENDPOINT: z.string().url().optional(),

    // Public base URL of the image CDN (Cloudflare R2 + CDN). Empty = no image URLs yet.
    // With STORAGE_DRIVER=local: <API base>/v1/media/files (a LAN IP for a real phone).
    CDN_BASE_URL: z.string().url().optional(),

    // Where images are stored: "s3" = Cloudflare R2 (or another S3 API), "local" = a
    // folder on this computer, served by the API (development only). Unset = s3 when
    // the R2_* values are set, otherwise images are disabled.
    STORAGE_DRIVER: z.enum(['s3', 'local']).optional(),
    LOCAL_MEDIA_DIR: z.string().default('.local-media'),

    // Email: "log" prints to the log (tests), "smtp" (local Mailpit), "resend" (staging/production)
    MAIL_TRANSPORT: z.enum(['log', 'smtp', 'resend']).default('log'),
    SMTP_URL: z.string().optional(),
    RESEND_API_KEY: z.string().optional(),
    EMAIL_FROM: z.string().default('VIBE <no-reply@localhost>'),
  })
  .superRefine((env, ctx) => {
    const deployed = env.APP_ENV !== 'local';
    if (deployed && PUBLIC_SECRETS.has(env.JWT_ACCESS_SECRET)) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_ACCESS_SECRET'],
        message: 'A secret from the repository must not be used outside local development',
      });
    }
    if (deployed && new Set(env.JWT_ACCESS_SECRET).size < 16) {
      ctx.addIssue({
        code: 'custom',
        path: ['JWT_ACCESS_SECRET'],
        message: 'Use a random secret (for example: openssl rand -base64 48)',
      });
    }
    if (deployed && env.STORAGE_DRIVER === 'local') {
      ctx.addIssue({
        code: 'custom',
        path: ['STORAGE_DRIVER'],
        message: 'Local file storage is for development only; use s3 (Cloudflare R2)',
      });
    }
    if (env.STORAGE_DRIVER === 'local' && !env.CDN_BASE_URL) {
      ctx.addIssue({
        code: 'custom',
        path: ['CDN_BASE_URL'],
        message: 'Required with STORAGE_DRIVER=local, e.g. http://localhost:3000/v1/media/files',
      });
    }
    if (deployed && env.NODE_ENV !== 'production') {
      ctx.addIssue({
        code: 'custom',
        path: ['NODE_ENV'],
        message: 'Must be "production" outside local development',
      });
    }
    if (deployed && env.CORS_ORIGINS.some((o) => o === '*' || !o.startsWith('https://'))) {
      ctx.addIssue({
        code: 'custom',
        path: ['CORS_ORIGINS'],
        message: 'Only https origins are allowed outside local development (no "*")',
      });
    }
    if (deployed && env.MAIL_TRANSPORT === 'log') {
      ctx.addIssue({
        code: 'custom',
        path: ['MAIL_TRANSPORT'],
        message: 'Emails must really be sent outside local development',
      });
    }
    if (env.R2_PRIVATE_BUCKET && env.R2_PRIVATE_BUCKET === env.R2_BUCKET) {
      ctx.addIssue({
        code: 'custom',
        path: ['R2_PRIVATE_BUCKET'],
        message: 'User photos need their own bucket, not the public content bucket',
      });
    }
    if (env.MAIL_TRANSPORT === 'smtp' && !env.SMTP_URL) {
      ctx.addIssue({
        code: 'custom',
        path: ['SMTP_URL'],
        message: 'Required for smtp',
      });
    }
    if (env.MAIL_TRANSPORT === 'resend' && !env.RESEND_API_KEY) {
      ctx.addIssue({
        code: 'custom',
        path: ['RESEND_API_KEY'],
        message: 'Required for resend',
      });
    }
  });

export type Env = z.infer<typeof envSchema>;

export function validateEnv(raw: Record<string, unknown>): Env {
  const parsed = envSchema.safeParse(raw);
  if (!parsed.success) {
    const issues = parsed.error.issues
      .map((i) => `  - ${i.path.join('.')}: ${i.message}`)
      .join('\n');
    throw new Error(`Invalid environment configuration:\n${issues}`);
  }
  return parsed.data;
}
