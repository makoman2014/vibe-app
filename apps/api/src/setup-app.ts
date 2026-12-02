import type { INestApplication } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { ConfigService } from '@nestjs/config';
import { DocumentBuilder, SwaggerModule } from '@nestjs/swagger';
import helmet from 'helmet';
import { AllExceptionsFilter } from './common/http-exception.filter';
import type { Env } from './config/env';

/** Shared by main.ts and the e2e tests so tests run the real configuration. */
export function setupApp(app: INestApplication): void {
  const config = app.get(ConfigService<Env, true>);

  const trustProxy = config.get('TRUST_PROXY', { infer: true });
  if (trustProxy > 0) {
    // Real client IP behind the hosting proxy, so rate limits apply per user, not per proxy.
    (app.getHttpAdapter().getInstance() as { set: (k: string, v: unknown) => void }).set(
      'trust proxy',
      trustProxy,
    );
  }
  app.use(helmet());
  // Raw image bodies, only for the development upload route (STORAGE_DRIVER=local).
  // Other routes never receive image content types, so JSON parsing is unaffected.
  (app as NestExpressApplication).useBodyParser('raw', {
    type: ['image/jpeg', 'image/png', 'image/webp'],
    limit: '10mb',
  });
  app.enableCors({ origin: config.get('CORS_ORIGINS', { infer: true }), credentials: true });
  app.setGlobalPrefix('v1');
  app.useGlobalFilters(new AllExceptionsFilter());
  app.enableShutdownHooks();

  // API docs only outside production.
  if (config.get('APP_ENV', { infer: true }) !== 'production') {
    const doc = new DocumentBuilder()
      .setTitle('VIBE API')
      .setVersion('0.1.0')
      .addBearerAuth()
      .build();
    SwaggerModule.setup('docs', app, SwaggerModule.createDocument(app, doc));
  }
}
