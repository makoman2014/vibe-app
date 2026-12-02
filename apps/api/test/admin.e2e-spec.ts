import type { INestApplication } from '@nestjs/common';
import type { UserRole } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, fakeIp, testEmailDomain, uniqueEmail } from './helpers';

/** Admin API: roles, content lifecycle, publish rules, audit log. */
describe('Admin (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const slugPrefix = `e2e-admin-${randomUUID().slice(0, 6)}`;
  let ownedMediaId: string;
  let placeholderMediaId: string;

  const http = () => request(app.getHttpServer());

  async function userWithRole(role: UserRole): Promise<{ auth: string; id: string }> {
    const res = await http()
      .post('/v1/auth/register')
      .set('X-Forwarded-For', fakeIp())
      .send({
        email: uniqueEmail(role),
        password: 'admin e2e password',
        ageConfirmed: true,
        termsAccepted: true,
      })
      .expect(201);
    await prisma.user.update({ where: { id: res.body.user.id }, data: { role } });
    return { auth: `Bearer ${res.body.tokens.accessToken}`, id: res.body.user.id };
  }

  const posePayload = (slug: string, extra: Record<string, unknown> = {}) => ({
    type: 'pose',
    slug,
    title: 'Leaning on a railing',
    summary: 'Relaxed pose against a railing with the city behind you.',
    categorySlug: 'full-body',
    difficulty: 'easy',
    tags: ['location:street', 'people:solo'],
    pose: {
      handsTip: 'Rest both forearms on the railing.',
      bodyTip: 'Lean forward slightly, weight on one leg.',
      gazeTip: 'Look past the camera.',
      cameraTip: 'Shoot from the side at chest height.',
    },
    ...extra,
  });

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    const owned = await prisma.mediaAsset.create({
      data: {
        storageKey: `uploads/e2e/${randomUUID()}.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: 1000,
        source: 'Own shoot',
        license: 'owned',
      },
    });
    const placeholder = await prisma.mediaAsset.create({
      data: {
        storageKey: `uploads/e2e/${randomUUID()}.jpg`,
        mimeType: 'image/jpeg',
        sizeBytes: 1000,
        source: 'seed',
        license: 'placeholder',
      },
    });
    ownedMediaId = owned.id;
    placeholderMediaId = placeholder.id;
  });

  afterAll(async () => {
    await prisma.contentItem.deleteMany({ where: { slug: { startsWith: slugPrefix } } });
    await prisma.mediaAsset.deleteMany({
      where: { id: { in: [ownedMediaId, placeholderMediaId] } },
    });
    await prisma.user.deleteMany({ where: { email: { endsWith: `@${testEmailDomain}` } } });
    await app.close();
  });

  it('blocks guests (401) and regular users (403)', async () => {
    await http().get('/v1/admin/content').expect(401);
    const user = await userWithRole('user');
    const res = await http().get('/v1/admin/content').set('Authorization', user.auth).expect(403);
    expect(res.body.error.code).toBe('FORBIDDEN');
    await http()
      .post('/v1/admin/content')
      .set('Authorization', user.auth)
      .send(posePayload(`${slugPrefix}-x`))
      .expect(403);
  });

  it('lets an editor create, edit, publish, schedule, unpublish and archive', async () => {
    const editor = await userWithRole('editor');
    const slug = `${slugPrefix}-railing`;

    const created = await http()
      .post('/v1/admin/content')
      .set('Authorization', editor.auth)
      .send(posePayload(slug))
      .expect(201);
    expect(created.body).toMatchObject({ status: 'draft', slug, type: 'pose' });
    const id = created.body.id as string;

    // Drafts are invisible in the app.
    await http().get(`/v1/poses/${slug}`).expect(404);

    // Publishing without a cover is refused with a reason.
    const noCover = await http()
      .post(`/v1/admin/content/${id}/publish`)
      .set('Authorization', editor.auth)
      .expect(400);
    expect(noCover.body.error.details).toContain('Add a cover image');

    // A placeholder image cannot be published (image rights).
    await http()
      .put(`/v1/admin/content/${id}`)
      .set('Authorization', editor.auth)
      .send(posePayload(slug, { coverMediaId: placeholderMediaId }))
      .expect(200);
    const placeholder = await http()
      .post(`/v1/admin/content/${id}/publish`)
      .set('Authorization', editor.auth)
      .expect(400);
    expect(placeholder.body.error.details).toEqual([
      'Replace placeholder images with images you have the rights to',
    ]);

    const edited = await http()
      .put(`/v1/admin/content/${id}`)
      .set('Authorization', editor.auth)
      .send(posePayload(slug, { coverMediaId: ownedMediaId, title: 'Railing lean' }))
      .expect(200);
    expect(edited.body.title).toBe('Railing lean');

    // Scheduled publishing: not visible until the time comes.
    const future = new Date(Date.now() + 3 * 86_400_000).toISOString();
    await http()
      .post(`/v1/admin/content/${id}/publish`)
      .set('Authorization', editor.auth)
      .send({ publishAt: future })
      .expect(200);
    await http().get(`/v1/poses/${slug}`).expect(404);

    await http()
      .post(`/v1/admin/content/${id}/publish`)
      .set('Authorization', editor.auth)
      .expect(200);
    const live = await http().get(`/v1/poses/${slug}`).expect(200);
    expect(live.body.title).toBe('Railing lean');
    expect(live.body.tags.map((t: { slug: string }) => t.slug)).toEqual(
      expect.arrayContaining(['street', 'solo']),
    );

    await http()
      .post(`/v1/admin/content/${id}/unpublish`)
      .set('Authorization', editor.auth)
      .expect(200);
    await http().get(`/v1/poses/${slug}`).expect(404);

    const archived = await http()
      .post(`/v1/admin/content/${id}/archive`)
      .set('Authorization', editor.auth)
      .expect(200);
    expect(archived.body.status).toBe('archived');

    const list = await http()
      .get(`/v1/admin/content?status=archived&q=${slugPrefix}`)
      .set('Authorization', editor.auth)
      .expect(200);
    expect(list.body.items.map((i: { id: string }) => i.id)).toContain(id);
  });

  it('creates a reel with ordered shots and computes the total duration', async () => {
    const editor = await userWithRole('editor');
    const res = await http()
      .post('/v1/admin/content')
      .set('Authorization', editor.auth)
      .send({
        type: 'reel',
        slug: `${slugPrefix}-reel`,
        title: 'Three looks transition',
        summary: 'One base outfit, three quick looks.',
        categorySlug: (await prisma.category.findFirstOrThrow({ where: { contentType: 'reel' } }))
          .slug,
        reel: {
          hook: 'Which look is your favorite?',
          hashtags: ['#ootd'],
          shots: [
            { description: 'Base outfit', durationSec: 2 },
            { description: 'Look 1', durationSec: 3 },
            { description: 'Look 2', durationSec: 3 },
          ],
        },
      })
      .expect(201);
    expect(res.body.reel.totalDurationSec).toBe(8);
    expect(res.body.reel.shots.map((s: { position: number }) => s.position)).toEqual([1, 2, 3]);
  });

  it('validates input and reports unknown references', async () => {
    const editor = await userWithRole('editor');
    const bad = await http()
      .post('/v1/admin/content')
      .set('Authorization', editor.auth)
      .send(posePayload('Not A Slug!'))
      .expect(400);
    expect(bad.body.error.code).toBe('VALIDATION_ERROR');

    const refs = await http()
      .post('/v1/admin/content')
      .set('Authorization', editor.auth)
      .send(
        posePayload(`${slugPrefix}-refs`, {
          categorySlug: 'no-such-category',
          tags: ['location:moon'],
        }),
      )
      .expect(400);
    expect(refs.body.error.details).toEqual(
      expect.arrayContaining([
        'Unknown pose category "no-such-category"',
        'Unknown tag "location:moon"',
      ]),
    );

    await http()
      .post('/v1/admin/content')
      .set('Authorization', editor.auth)
      .send(posePayload(`${slugPrefix}-dup`))
      .expect(201);
    const dup = await http()
      .post('/v1/admin/content')
      .set('Authorization', editor.auth)
      .send(posePayload(`${slugPrefix}-dup`))
      .expect(409);
    expect(dup.body.error.code).toBe('CONFLICT');
  });

  it('only admins delete content, manage roles and read the audit log', async () => {
    const editor = await userWithRole('editor');
    const admin = await userWithRole('admin');
    const target = await userWithRole('user');

    const created = await http()
      .post('/v1/admin/content')
      .set('Authorization', editor.auth)
      .send(posePayload(`${slugPrefix}-del`))
      .expect(201);
    await http()
      .delete(`/v1/admin/content/${created.body.id}`)
      .set('Authorization', editor.auth)
      .expect(403);
    await http().get('/v1/admin/users').set('Authorization', editor.auth).expect(403);
    await http().get('/v1/admin/audit').set('Authorization', editor.auth).expect(403);

    await http()
      .delete(`/v1/admin/content/${created.body.id}`)
      .set('Authorization', admin.auth)
      .expect(204);

    const promoted = await http()
      .patch(`/v1/admin/users/${target.id}/role`)
      .set('Authorization', admin.auth)
      .send({ role: 'editor' })
      .expect(200);
    expect(promoted.body.role).toBe('editor');
    // The role change applies immediately to the existing token.
    await http().get('/v1/admin/content').set('Authorization', target.auth).expect(200);

    await http()
      .patch(`/v1/admin/users/${admin.id}/role`)
      .set('Authorization', admin.auth)
      .send({ role: 'user' })
      .expect(400);

    const audit = await http().get('/v1/admin/audit').set('Authorization', admin.auth).expect(200);
    const actions = audit.body.items.map((i: { action: string }) => i.action);
    expect(actions).toEqual(
      expect.arrayContaining(['content.create', 'content.delete', 'user.role_change']),
    );
    const roleEntry = audit.body.items.find(
      (i: { action: string }) => i.action === 'user.role_change',
    );
    expect(roleEntry.changes).toEqual({ before: 'user', after: 'editor' });
    const raw = await prisma.auditLog.findFirstOrThrow({
      where: { action: 'user.role_change', entityId: target.id },
    });
    expect(raw.ipHash).toMatch(/^[0-9a-f]{64}$/);
  });

  it('reports image storage as not configured instead of failing silently', async () => {
    const editor = await userWithRole('editor');
    const res = await http()
      .post('/v1/admin/media/upload-url')
      .set('Authorization', editor.auth)
      .send({ mimeType: 'image/jpeg', sizeBytes: 1000 })
      .expect(503);
    expect(res.body.error.message).toBe('Image storage is not configured yet');
    await http()
      .post('/v1/admin/media/upload-url')
      .set('Authorization', editor.auth)
      .send({ mimeType: 'image/svg+xml', sizeBytes: 1000 })
      .expect(400);
    await http()
      .post('/v1/admin/media/upload-url')
      .set('Authorization', editor.auth)
      .send({ mimeType: 'image/jpeg', sizeBytes: 50 * 1024 * 1024 })
      .expect(400);
  });

  it('lets editors triage feedback', async () => {
    const editor = await userWithRole('editor');
    const user = await userWithRole('user');
    const fb = await http()
      .post('/v1/feedback')
      .set('Authorization', user.auth)
      .send({ category: 'bug', message: 'Saved tab is empty after restart' })
      .expect(201);
    const list = await http()
      .get('/v1/admin/feedback?status=new')
      .set('Authorization', editor.auth)
      .expect(200);
    expect(list.body.items.map((i: { id: string }) => i.id)).toContain(fb.body.id);
    await http()
      .patch(`/v1/admin/feedback/${fb.body.id}`)
      .set('Authorization', editor.auth)
      .send({ status: 'reviewed' })
      .expect(200);
  });
});
