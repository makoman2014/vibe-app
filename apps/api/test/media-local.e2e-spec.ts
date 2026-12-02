import type { INestApplication } from '@nestjs/common';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';

/**
 * Development image storage (STORAGE_DRIVER=local): signed upload, register, serve.
 * The env is set before the app module is loaded and restored afterwards, so other
 * test files in the same worker keep "storage not configured".
 */
describe('Local media storage (e2e)', () => {
  let app: INestApplication;
  let dir: string;
  const saved = { ...process.env };
  // 1×1 transparent PNG
  const png = Buffer.from(
    'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=',
    'base64',
  );

  const http = () => request(app.getHttpServer());
  const pathOf = (url: string) => {
    const u = new URL(url);
    return `${u.pathname}${u.search}`;
  };

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vibe-media-'));
    process.env.STORAGE_DRIVER = 'local';
    process.env.LOCAL_MEDIA_DIR = dir;
    process.env.CDN_BASE_URL = 'http://localhost:3000/v1/media/files';
    const { createTestApp } = await import('./helpers');
    app = await createTestApp();
  });

  afterAll(async () => {
    await app.close();
    process.env = saved;
    await rm(dir, { recursive: true, force: true });
  });

  async function editor(): Promise<string> {
    const { fakeIp, uniqueEmail } = await import('./helpers');
    const { PrismaService } = await import('../src/prisma/prisma.service');
    const res = await http()
      .post('/v1/auth/register')
      .set('X-Forwarded-For', fakeIp())
      .send({
        email: uniqueEmail('media'),
        password: 'media e2e password',
        ageConfirmed: true,
        termsAccepted: true,
      })
      .expect(201);
    await app
      .get(PrismaService)
      .user.update({ where: { id: res.body.user.id }, data: { role: 'editor' } });
    return `Bearer ${res.body.tokens.accessToken}`;
  }

  it('uploads with a signed URL, registers the image and serves it', async () => {
    const auth = await editor();
    const signed = await http()
      .post('/v1/admin/media/upload-url')
      .set('Authorization', auth)
      .send({ mimeType: 'image/png', sizeBytes: png.length })
      .expect(201);
    const { uploadUrl, storageKey } = signed.body as { uploadUrl: string; storageKey: string };
    expect(uploadUrl).toContain('/v1/media/local-upload/uploads/');

    // Tampered: other type, other size, other signature.
    await http().put(pathOf(uploadUrl)).set('Content-Type', 'image/jpeg').send(png).expect(403);
    await http()
      .put(pathOf(uploadUrl))
      .set('Content-Type', 'image/png')
      .send(Buffer.concat([png, Buffer.from('x')]))
      .expect(403);
    await http()
      .put(pathOf(uploadUrl).replace(/sig=[0-9a-f]+/, `sig=${'0'.repeat(64)}`))
      .set('Content-Type', 'image/png')
      .send(png)
      .expect(403);
    // Not uploaded yet: cannot be registered.
    await http()
      .post('/v1/admin/media')
      .set('Authorization', auth)
      .send({
        storageKey,
        mimeType: 'image/png',
        sizeBytes: png.length,
        source: 'e2e',
        license: 'owned',
      })
      .expect(400);

    await http().put(pathOf(uploadUrl)).set('Content-Type', 'image/png').send(png).expect(200);
    await http()
      .post('/v1/admin/media')
      .set('Authorization', auth)
      .send({
        storageKey,
        mimeType: 'image/png',
        sizeBytes: png.length,
        source: 'e2e',
        license: 'owned',
      })
      .expect(201);

    const file = await http().get(`/v1/media/files/${storageKey}`).expect(200);
    expect(file.headers['content-type']).toBe('image/png');
    expect(file.headers['cross-origin-resource-policy']).toBe('cross-origin');
    expect(Buffer.compare(file.body as Buffer, png)).toBe(0);
  });

  it('never serves files outside the media folder', async () => {
    await http()
      .get('/v1/media/files/..%2F..%2Fpackage.json')
      .expect((r) => {
        expect([400, 404]).toContain(r.status);
      });
    await http().get('/v1/media/files/uploads/nope.png').expect(404);
  });
});
