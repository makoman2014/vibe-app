import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { StorageService } from '../src/media/storage.service';
import { PhotoModerationService } from '../src/photos/photo-moderation.service';
import { PhotosService } from '../src/photos/photos.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { UsersService } from '../src/users/users.service';
import { FakeStorage } from './fake-storage';
import { createTestApp, fakeIp, testEmailDomain, uniqueEmail } from './helpers';

/** A tiny but structurally valid JPEG with an EXIF block that holds a GPS position. */
function jpegWithGps(): Buffer {
  const seg = (marker: number, payload: Buffer) => {
    const head = Buffer.from([0xff, marker, 0, 0]);
    head.writeUInt16BE(payload.length + 2, 2);
    return Buffer.concat([head, payload]);
  };
  const sof = Buffer.alloc(15);
  sof[0] = 8;
  sof.writeUInt16BE(1600, 1); // height
  sof.writeUInt16BE(1200, 3); // width
  sof[5] = 3;
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]),
    seg(0xe0, Buffer.from('JFIF\0\x01\x01\0\0\x01\0\x01\0\0', 'binary')),
    seg(0xe1, Buffer.from('Exif\0\0GPSLatitude=40.1872;GPSLongitude=44.5152', 'binary')),
    seg(0xc0, sof),
    seg(0xda, Buffer.alloc(10)),
    Buffer.from([1, 2, 3, 4, 0xff, 0xd9]),
  ]);
}

/** User photos (v2): private upload, EXIF removal, ownership, avatar, export, deletion. */
describe('User photos (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const storage = new FakeStorage();
  const moderation = { review: jest.fn(async () => 'ok' as const) };

  const http = () => request(app.getHttpServer());

  async function newUser(tag = 'photos') {
    const res = await http()
      .post('/v1/auth/register')
      .set('X-Forwarded-For', fakeIp())
      .send({
        email: uniqueEmail(tag),
        password: 'photos e2e password',
        ageConfirmed: true,
        termsAccepted: true,
      })
      .expect(201);
    return { auth: `Bearer ${res.body.tokens.accessToken}`, id: res.body.user.id as string };
  }

  async function uploadPhoto(auth: string, body = jpegWithGps()) {
    const start = await http()
      .post('/v1/me/photos/upload-url')
      .set('Authorization', auth)
      .send({ mimeType: 'image/jpeg', sizeBytes: body.length, consent: true })
      .expect(201);
    storage.upload(start.body.uploadUrl, body);
    const done = await http()
      .post(`/v1/me/photos/${start.body.photoId}/confirm`)
      .set('Authorization', auth)
      .expect(200);
    return done.body as { id: string; url: string; width: number; height: number };
  }

  beforeAll(async () => {
    app = await createTestApp((b) =>
      b
        .overrideProvider(StorageService)
        .useValue(storage)
        .overrideProvider(PhotoModerationService)
        .useValue(moderation),
    );
    prisma = app.get(PrismaService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: `@${testEmailDomain}` } } });
    await app.close();
  });

  it('requires login', async () => {
    await http().get('/v1/me/photos').expect(401);
    await http().post('/v1/me/photos/upload-url').send({}).expect(401);
  });

  it('requires consent, JPEG only, and at most 5 MB', async () => {
    const { auth } = await newUser();
    const send = (body: Record<string, unknown>) =>
      http().post('/v1/me/photos/upload-url').set('Authorization', auth).send(body).expect(400);
    await send({ mimeType: 'image/jpeg', sizeBytes: 100 });
    await send({ mimeType: 'image/jpeg', sizeBytes: 100, consent: false });
    await send({ mimeType: 'image/png', sizeBytes: 100, consent: true });
    await send({ mimeType: 'image/jpeg', sizeBytes: 5 * 1024 * 1024 + 1, consent: true });
  });

  it('uploads to the private bucket and removes EXIF/GPS on confirm', async () => {
    const { auth, id } = await newUser();
    const start = await http()
      .post('/v1/me/photos/upload-url')
      .set('Authorization', auth)
      .send({ mimeType: 'image/jpeg', sizeBytes: jpegWithGps().length, consent: true })
      .expect(201);
    expect(start.body.uploadUrl).toMatch(/^https:\/\/fake-storage\/private\/user-photos\//);
    expect(start.body.headers).toEqual({ 'Content-Type': 'image/jpeg' });
    // The storage key never contains the user id.
    expect(start.body.uploadUrl).not.toContain(id);

    storage.upload(start.body.uploadUrl, jpegWithGps());
    const done = await http()
      .post(`/v1/me/photos/${start.body.photoId}/confirm`)
      .set('Authorization', auth)
      .expect(200);
    expect(done.body).toMatchObject({ width: 1200, height: 1600, isAvatar: false });
    expect(done.body.url).toContain('op=get&ttl=3600');

    const row = await prisma.userPhoto.findUniqueOrThrow({ where: { id: done.body.id } });
    expect(row.status).toBe('active');
    const stored = await storage.getObject(row.storageKey, 'private');
    expect(stored.toString('binary')).not.toContain('GPS');
    expect(row.sizeBytes).toBe(stored.length);
    expect(moderation.review).toHaveBeenCalled();

    const list = await http().get('/v1/me/photos').set('Authorization', auth).expect(200);
    expect(list.body.items.map((p: { id: string }) => p.id)).toEqual([done.body.id]);
  });

  it('refuses a confirm when the file is missing or not a JPEG, and cleans up', async () => {
    const { auth } = await newUser();
    const start = await http()
      .post('/v1/me/photos/upload-url')
      .set('Authorization', auth)
      .send({ mimeType: 'image/jpeg', sizeBytes: 11, consent: true })
      .expect(201);
    // Nothing uploaded yet.
    await http()
      .post(`/v1/me/photos/${start.body.photoId}/confirm`)
      .set('Authorization', auth)
      .expect(400);
    // A text file pretending to be a JPEG.
    storage.upload(start.body.uploadUrl, Buffer.from('hello world'));
    const res = await http()
      .post(`/v1/me/photos/${start.body.photoId}/confirm`)
      .set('Authorization', auth)
      .expect(400);
    expect(res.body.error.message).toBe('This file is not a photo');
    expect(await prisma.userPhoto.findUnique({ where: { id: start.body.photoId } })).toBeNull();
    expect(storage.has('private', new URL(start.body.uploadUrl).pathname.slice(9))).toBe(false);
  });

  it('blocks a photo the moderation hook rejects', async () => {
    const { auth } = await newUser();
    moderation.review.mockResolvedValueOnce('blocked' as never);
    const body = jpegWithGps();
    const start = await http()
      .post('/v1/me/photos/upload-url')
      .set('Authorization', auth)
      .send({ mimeType: 'image/jpeg', sizeBytes: body.length, consent: true })
      .expect(201);
    storage.upload(start.body.uploadUrl, body);
    await http()
      .post(`/v1/me/photos/${start.body.photoId}/confirm`)
      .set('Authorization', auth)
      .expect(422);
    const row = await prisma.userPhoto.findUniqueOrThrow({ where: { id: start.body.photoId } });
    expect(row.status).toBe('blocked');
    expect(storage.has('private', row.storageKey)).toBe(false);
    const list = await http().get('/v1/me/photos').set('Authorization', auth).expect(200);
    expect(list.body.items).toEqual([]);
  });

  it('keeps photos private: another user gets 404 for everything', async () => {
    const owner = await newUser('owner');
    const other = await newUser('other');
    const photo = await uploadPhoto(owner.auth);

    await http().delete(`/v1/me/photos/${photo.id}`).set('Authorization', other.auth).expect(404);
    await http()
      .post(`/v1/me/photos/${photo.id}/confirm`)
      .set('Authorization', other.auth)
      .expect(404);
    await http()
      .put('/v1/me/avatar')
      .set('Authorization', other.auth)
      .send({ photoId: photo.id })
      .expect(404);
    const list = await http().get('/v1/me/photos').set('Authorization', other.auth).expect(200);
    expect(list.body.items).toEqual([]);
    await http().delete('/v1/me/photos/not-a-uuid').set('Authorization', other.auth).expect(404);
  });

  it('sets and clears the profile photo; deleting the photo clears it too', async () => {
    const { auth } = await newUser();
    const photo = await uploadPhoto(auth);
    await http()
      .put('/v1/me/avatar')
      .set('Authorization', auth)
      .send({ photoId: photo.id })
      .expect(204);
    let me = await http().get('/v1/me').set('Authorization', auth).expect(200);
    expect(me.body.avatarPhotoId).toBe(photo.id);
    const list = await http().get('/v1/me/photos').set('Authorization', auth).expect(200);
    expect(list.body.items[0].isAvatar).toBe(true);

    await http().delete('/v1/me/avatar').set('Authorization', auth).expect(204);
    me = await http().get('/v1/me').set('Authorization', auth).expect(200);
    expect(me.body.avatarPhotoId).toBeNull();

    await http()
      .put('/v1/me/avatar')
      .set('Authorization', auth)
      .send({ photoId: photo.id })
      .expect(204);
    const row = await prisma.userPhoto.findUniqueOrThrow({ where: { id: photo.id } });
    await http().delete(`/v1/me/photos/${photo.id}`).set('Authorization', auth).expect(204);
    expect(storage.has('private', row.storageKey)).toBe(false);
    me = await http().get('/v1/me').set('Authorization', auth).expect(200);
    expect(me.body.avatarPhotoId).toBeNull();
  });

  it('limits the number of photos per account', async () => {
    const { auth, id } = await newUser();
    await prisma.userPhoto.createMany({
      data: Array.from({ length: 200 }, (_, i) => ({
        userId: id,
        storageKey: `user-photos/test/${id}-${i}.jpg`,
        sizeBytes: 1,
        status: 'active' as const,
      })),
    });
    await http()
      .post('/v1/me/photos/upload-url')
      .set('Authorization', auth)
      .send({ mimeType: 'image/jpeg', sizeBytes: 100, consent: true })
      .expect(409);
  });

  it('includes photos with download links in the data export', async () => {
    const { auth } = await newUser();
    const photo = await uploadPhoto(auth);
    const res = await http().get('/v1/me/export').set('Authorization', auth).expect(200);
    expect(res.body.photos).toEqual([
      expect.objectContaining({
        id: photo.id,
        width: 1200,
        height: 1600,
        downloadUrlExpiresInSec: 86400,
      }),
    ]);
    expect(res.body.photos[0].downloadUrl).toContain('op=get');
  });

  it('deletes photo files when the account is purged, and retries if storage fails', async () => {
    const { auth, id } = await newUser();
    await uploadPhoto(auth);
    const row = await prisma.userPhoto.findFirstOrThrow({ where: { userId: id } });
    await http().delete('/v1/me').set('Authorization', auth).expect(202);
    await prisma.user.update({
      where: { id },
      data: { deletionRequestedAt: new Date(Date.now() - 31 * 86_400_000) },
    });
    const users = app.get(UsersService);

    storage.failDeletes = true;
    await users.purgeDeletedAccounts();
    expect(await prisma.user.findUnique({ where: { id } })).not.toBeNull();
    expect(storage.has('private', row.storageKey)).toBe(true);

    storage.failDeletes = false;
    await users.purgeDeletedAccounts();
    expect(await prisma.user.findUnique({ where: { id } })).toBeNull();
    expect(storage.has('private', row.storageKey)).toBe(false);
    expect(await prisma.userPhoto.count({ where: { userId: id } })).toBe(0);
  });

  it('cleans up uploads that were never confirmed', async () => {
    const { auth, id } = await newUser();
    const start = await http()
      .post('/v1/me/photos/upload-url')
      .set('Authorization', auth)
      .send({ mimeType: 'image/jpeg', sizeBytes: 10, consent: true })
      .expect(201);
    storage.upload(start.body.uploadUrl, Buffer.alloc(10));
    await prisma.userPhoto.update({
      where: { id: start.body.photoId },
      data: { createdAt: new Date(Date.now() - 2 * 86_400_000) },
    });
    const purged = await app.get(PhotosService).purgeStalePending();
    expect(purged).toBeGreaterThanOrEqual(1);
    expect(await prisma.userPhoto.count({ where: { userId: id } })).toBe(0);
  });

  it('lets only admins take a photo down, with an audit entry', async () => {
    const owner = await newUser('owner');
    const photo = await uploadPhoto(owner.auth);
    const editor = await newUser('editor');
    await prisma.user.update({ where: { id: editor.id }, data: { role: 'editor' } });
    await http()
      .delete(`/v1/admin/user-photos/${photo.id}`)
      .set('Authorization', editor.auth)
      .send({ reason: 'legal request' })
      .expect(403);

    const admin = await newUser('admin');
    await prisma.user.update({ where: { id: admin.id }, data: { role: 'admin' } });
    await http()
      .delete(`/v1/admin/user-photos/${photo.id}`)
      .set('Authorization', admin.auth)
      .send({})
      .expect(400);
    await http()
      .delete(`/v1/admin/user-photos/${photo.id}`)
      .set('Authorization', admin.auth)
      .send({ reason: 'legal request #12' })
      .expect(204);
    expect(await prisma.userPhoto.findUnique({ where: { id: photo.id } })).toBeNull();
    const audit = await prisma.auditLog.findFirstOrThrow({
      where: { action: 'user_photo.takedown', entityId: photo.id },
    });
    expect(audit.actorId).toBe(admin.id);
    await prisma.auditLog.deleteMany({ where: { entityId: photo.id } });
  });
});
