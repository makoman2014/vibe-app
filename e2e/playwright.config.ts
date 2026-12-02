import { defineConfig, devices } from '@playwright/test';

/**
 * End-to-end tests against the real API and PostgreSQL (Phase 11).
 * - mobile: the Expo app's web build (same screens and logic as iOS/Android).
 * - admin: the Next.js admin panel.
 * Needs DATABASE_URL with migrations and seed applied, and built API/admin
 * (`pnpm build`) plus `pnpm --filter @vibe/mobile export:web`.
 */
const API_PORT = 3998;
const env = {
  NODE_ENV: 'development',
  APP_ENV: 'local',
  PORT: String(API_PORT),
  DATABASE_URL: process.env.DATABASE_URL ?? '',
  JWT_ACCESS_SECRET: 'e2e-only-secret-that-is-long-enough-0123456789',
  MAIL_TRANSPORT: 'log',
  RATE_LIMIT_PER_MIN: '1000',
  LOG_LEVEL: 'warn',
  CORS_ORIGINS: 'http://localhost:8082',
};

export default defineConfig({
  testDir: '.',
  timeout: 60_000,
  expect: { timeout: 15_000 },
  fullyParallel: false,
  workers: 1,
  retries: 0,
  reporter: process.env.CI ? [['list'], ['html', { open: 'never' }]] : 'list',
  globalSetup: './global-setup.ts',
  globalTeardown: './global-teardown.ts',
  use: { trace: 'off', screenshot: 'only-on-failure' },
  webServer: [
    {
      command: 'node ../apps/api/dist/main.js',
      url: `http://localhost:${API_PORT}/v1/health`,
      env,
      reuseExistingServer: false,
    },
    {
      command: 'node serve-static.mjs ../apps/mobile/dist 8082',
      url: 'http://localhost:8082',
      reuseExistingServer: false,
    },
    {
      command: 'pnpm --filter @vibe/admin exec next start --port 3001',
      url: 'http://localhost:3001/login',
      env: { API_URL: `http://localhost:${API_PORT}/v1` },
      reuseExistingServer: false,
    },
  ],
  projects: [
    {
      name: 'mobile',
      testMatch: 'mobile.spec.ts',
      use: {
        ...devices['iPhone 13'],
        defaultBrowserType: 'chromium',
        baseURL: 'http://localhost:8082',
      },
    },
    {
      name: 'admin',
      testMatch: 'admin.spec.ts',
      use: { viewport: { width: 1280, height: 900 }, baseURL: 'http://localhost:3001' },
    },
  ],
});

export const API_URL = `http://localhost:${API_PORT}/v1`;
