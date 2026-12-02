import type { INestApplication } from '@nestjs/common';
import { mkdtemp, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import request from 'supertest';

/**
 * User photos with the development storage driver (STORAGE_DRIVER=local): the real
 * signed upload into the private folder, signed private links, and no way to reach a
 * private photo through the public files route.
 */
describe('User photos with local storage (e2e)', () => {
  let app: INestApplication;
  let dir: string;
  const saved = { ...process.env };

  const http = () => request(app.getHttpServer());
  const pathOf = (url: string) => {
    const u = new URL(url);
    return `${u.pathname}${u.search}`;
  };

  function jpeg(): Buffer {
    const seg = (marker: number, payload: Buffer) => {
      const head = Buffer.from([0xff, marker, 0, 0]);
      head.writeUInt16BE(payload.length + 2, 2);
      return Buffer.concat([head, payload]);
    };
    const sof = Buffer.alloc(15);
    sof[0] = 8;
    sof.writeUInt16BE(30, 1);
    sof.writeUInt16BE(40, 3);
    sof[5] = 3;
    return Buffer.concat([
      Buffer.from([0xff, 0xd8]),
      seg(0xe1, Buffer.from('Exif\0\0GPSLatitude=40.1872', 'binary')),
      seg(0xc0, sof),
      seg(0xda, Buffer.alloc(10)),
      Buffer.from([1, 2, 3, 0xff, 0xd9]),
    ]);
  }

  beforeAll(async () => {
    dir = await mkdtemp(join(tmpdir(), 'vibe-photos-'));
    process.env.STORAGE_DRIVER = 'local';
    process.env.LOCAL_MEDIA_DIR = dir;
    process.env.CDN_BASE_URL = 'http://localhost:3000/v1/media/files';
    const { createTestApp } = await import('./helpers');
    app = await createTestApp();
  });

  afterAll(async () => {
    const { PrismaService } = await import('../src/prisma/prisma.service');
    const { testEmailDomain } = await import('./helpers');
    await app
      .get(PrismaService)
      .user.deleteMany({ where: { email: { endsWith: `@${testEmailDomain}` } } });
    await app.close();
    process.env = saved;
    await rm(dir, { recursive: true, force: true });
  });

  async function user(): Promise<string> {
    const { fakeIp, uniqueEmail } = await import('./helpers');
    const res = await http()
      .post('/v1/auth/register')
      .set('X-Forwarded-For', fakeIp())
      .send({
        email: uniqueEmail('photos-local'),
        password: 'photos local password',
        ageConfirmed: true,
        termsAccepted: true,
      })
      .expect(201);
    return `Bearer ${res.body.tokens.accessToken}`;
  }

  it('uploads privately, strips GPS, and serves the photo only with a signed link', async () => {
    const auth = await user();
    const body = jpeg();
    const start = await http()
      .post('/v1/me/photos/upload-url')
      .set('Authorization', auth)
      .send({ mimeType: 'image/jpeg', sizeBytes: body.length, consent: true })
      .expect(201);
    const uploadUrl = new URL(start.body.uploadUrl);
    expect(uploadUrl.pathname).toMatch(/^\/v1\/media\/local-upload\/user-photos\//);
    expect(uploadUrl.searchParams.get('bucket')).toBe('private');

    // Dropping "bucket=private" must not turn it into a public upload.
    const tampered = new URL(start.body.uploadUrl);
    tampered.searchParams.delete('bucket');
    await http()
      .put(pathOf(tampered.toString()))
      .set('Content-Type', 'image/jpeg')
      .send(body)
      .expect(403);

    await http()
      .put(pathOf(start.body.uploadUrl))
      .set('Content-Type', 'image/jpeg')
      .send(body)
      .expect(200);
    const done = await http()
      .post(`/v1/me/photos/${start.body.photoId}/confirm`)
      .set('Authorization', auth)
      .expect(200);
    expect(done.body).toMatchObject({ width: 40, height: 30 });

    const key = uploadUrl.pathname.replace('/v1/media/local-upload/', '');
    const onDisk = await readFile(join(dir, 'private', key));
    expect(onDisk.toString('binary')).not.toContain('GPS');

    const view = await http().get(pathOf(done.body.url)).expect(200);
    expect(view.headers['content-type']).toBe('image/jpeg');
    expect(view.headers['cache-control']).toBe('private, no-store');

    // Not reachable without a valid signature, nor through the public files route.
    await http().get(`/v1/media/private-files/${key}`).expect(404);
    await http()
      .get(pathOf(done.body.url).replace(/sig=[0-9a-f]+/, `sig=${'0'.repeat(64)}`))
      .expect(404);
    await http().get(`/v1/media/files/${key}`).expect(404);
    await http().get(`/v1/media/files/../private/${key}`).expect(404);

    // Deleting removes the file.
    await http().delete(`/v1/me/photos/${done.body.id}`).set('Authorization', auth).expect(204);
    await expect(readFile(join(dir, 'private', key))).rejects.toThrow();
  });
});
