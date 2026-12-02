import type { INestApplication } from '@nestjs/common';
import { Test, type TestingModuleBuilder } from '@nestjs/testing';
import { randomUUID } from 'node:crypto';
import { AppModule } from '../src/app.module';
import { setupApp } from '../src/setup-app';

export async function createTestApp(
  customize: (b: TestingModuleBuilder) => TestingModuleBuilder = (b) => b,
): Promise<INestApplication> {
  const moduleRef = await customize(Test.createTestingModule({ imports: [AppModule] })).compile();
  const app = moduleRef.createNestApplication({ logger: false });
  setupApp(app);
  await app.init();
  return app;
}

/** A fresh client IP per test, so per-IP rate limits do not leak between tests. */
export function fakeIp(): string {
  const n = () => Math.floor(Math.random() * 250) + 1;
  return `10.${n()}.${n()}.${n()}`;
}

/**
 * Jest loads this module once per test file, so every file gets its own email domain
 * and cleans up only its own users, even when files run in parallel.
 */
export const testEmailDomain = `${randomUUID().slice(0, 8)}.e2e.vibe.test`;

export function uniqueEmail(tag: string): string {
  return `${tag}-${randomUUID().slice(0, 8)}@${testEmailDomain}`;
}
