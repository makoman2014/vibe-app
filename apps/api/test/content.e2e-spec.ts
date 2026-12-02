import type { INestApplication } from '@nestjs/common';
import request from 'supertest';
import { PrismaService } from '../src/prisma/prisma.service';
import { createTestApp, fakeIp, testEmailDomain, uniqueEmail } from './helpers';

/**
 * Content, search, home, saves, collections, reactions and feedback.
 * Needs the seed data (pnpm db:seed); CI seeds before running e2e tests.
 */
describe('Content and library (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  const hiddenSlugs = ['e2e-draft-pose', 'e2e-future-pose'];

  const http = () => request(app.getHttpServer());

  async function signUp(): Promise<string> {
    const res = await http()
      .post('/v1/auth/register')
      .set('X-Forwarded-For', fakeIp())
      .send({
        email: uniqueEmail('lib'),
        password: 'library password',
        ageConfirmed: true,
        termsAccepted: true,
      })
      .expect(201);
    return `Bearer ${res.body.tokens.accessToken}`;
  }

  async function poseId(slug: string): Promise<string> {
    const res = await http().get(`/v1/poses/${slug}`).expect(200);
    return res.body.id as string;
  }

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    const category = await prisma.category.findFirstOrThrow({ where: { contentType: 'pose' } });
    await prisma.contentItem.deleteMany({ where: { slug: { in: hiddenSlugs } } });
    await prisma.contentItem.create({
      data: {
        type: 'pose',
        slug: 'e2e-draft-pose',
        title: 'Hidden draft window pose',
        summary: 'Draft that the app must never show.',
        categoryId: category.id,
        status: 'draft',
      },
    });
    await prisma.contentItem.create({
      data: {
        type: 'pose',
        slug: 'e2e-future-pose',
        title: 'Scheduled window pose',
        summary: 'Published in the future, not visible yet.',
        categoryId: category.id,
        status: 'published',
        publishedAt: new Date(Date.now() + 7 * 86_400_000),
      },
    });
  });

  afterAll(async () => {
    await prisma.contentItem.deleteMany({ where: { slug: { in: hiddenSlugs } } });
    await prisma.user.deleteMany({ where: { email: { endsWith: `@${testEmailDomain}` } } });
    await app.close();
  });

  describe('public content', () => {
    it('lists poses for guests with keyset pagination and no duplicates', async () => {
      const first = await http().get('/v1/poses?limit=4').expect(200);
      expect(first.body.items).toHaveLength(4);
      expect(first.body.items[0]).not.toHaveProperty('isSaved');
      expect(first.body.nextCursor).toEqual(expect.any(String));

      const second = await http()
        .get(`/v1/poses?limit=4&cursor=${first.body.nextCursor}`)
        .expect(200);
      const ids = [...first.body.items, ...second.body.items].map((i: { id: string }) => i.id);
      expect(new Set(ids).size).toBe(ids.length);
      expect(second.body.items.every((i: { type: string }) => i.type === 'pose')).toBe(true);
    });

    it('never shows drafts or items scheduled for the future', async () => {
      const all = await http().get('/v1/poses?limit=50').expect(200);
      const slugs = all.body.items.map((i: { slug: string }) => i.slug);
      expect(slugs).not.toContain('e2e-draft-pose');
      expect(slugs).not.toContain('e2e-future-pose');
      await http().get('/v1/poses/e2e-draft-pose').expect(404);
      await http().get('/v1/poses/e2e-future-pose').expect(404);
      const search = await http().get('/v1/search?q=window').expect(200);
      expect(search.body.items.map((i: { slug: string }) => i.slug)).not.toContain(
        'e2e-draft-pose',
      );
    });

    it('filters by tag groups (AND across groups, OR inside a group)', async () => {
      const cafe = await http().get('/v1/poses?location=cafe').expect(200);
      expect(cafe.body.items.length).toBeGreaterThan(0);
      for (const item of cafe.body.items as { tags: { group: string; slug: string }[] }[]) {
        expect(item.tags).toEqual(
          expect.arrayContaining([expect.objectContaining({ group: 'location', slug: 'cafe' })]),
        );
      }
      const both = await http().get('/v1/poses?location=cafe,street').expect(200);
      expect(both.body.items.length).toBeGreaterThanOrEqual(cafe.body.items.length);
      const none = await http().get('/v1/poses?location=cafe&people=couple').expect(200);
      expect(none.body.items.length).toBeLessThanOrEqual(cafe.body.items.length);
    });

    it('rejects bad query values and tampered cursors with 400', async () => {
      await http().get('/v1/poses?limit=500').expect(400);
      await http().get('/v1/poses?difficulty=impossible').expect(400);
      await http().get('/v1/poses?location=%27;drop%20table').expect(400);
      await http().get('/v1/poses?cursor=not-a-cursor').expect(400);
    });

    it('returns a pose detail by slug and by id, with related ideas', async () => {
      const bySlug = await http().get('/v1/poses/cafe-cup-glance').expect(200);
      expect(bySlug.body.pose).toEqual(
        expect.objectContaining({ handsTip: expect.any(String), cameraTip: expect.any(String) }),
      );
      expect(bySlug.body.reactions).toEqual({ up: 0, down: 0 });
      expect(Array.isArray(bySlug.body.related)).toBe(true);
      expect(bySlug.body.related.map((r: { id: string }) => r.id)).not.toContain(bySlug.body.id);

      const byId = await http().get(`/v1/poses/${bySlug.body.id}`).expect(200);
      expect(byId.body.slug).toBe('cafe-cup-glance');
      // A pose is not reachable under /reels.
      await http().get('/v1/reels/cafe-cup-glance').expect(404);
    });

    it('returns reel shots in order and outfit items', async () => {
      const reels = await http().get('/v1/reels').expect(200);
      const reel = await http().get(`/v1/reels/${reels.body.items[0].slug}`).expect(200);
      const positions = reel.body.reel.shots.map((s: { position: number }) => s.position);
      expect(positions).toEqual([...positions].sort((a, b) => a - b));

      const outfits = await http().get('/v1/outfits').expect(200);
      const outfit = await http().get(`/v1/outfits/${outfits.body.items[0].slug}`).expect(200);
      expect(outfit.body.outfit.items.length).toBeGreaterThan(0);
    });

    it('lists categories and tags', async () => {
      const res = await http().get('/v1/categories').expect(200);
      expect(res.body.categories.length).toBeGreaterThan(0);
      expect(res.body.tags.length).toBeGreaterThan(0);
      expect(res.headers['cache-control']).toContain('max-age');
    });

    it('searches with prefixes and typos', async () => {
      const prefix = await http().get('/v1/search?q=wind').expect(200);
      expect(prefix.body.items.map((i: { slug: string }) => i.slug)).toContain('cafe-cup-glance');
      const typo = await http().get('/v1/search?q=Cup%20windw').expect(200);
      expect(typo.body.items.map((i: { slug: string }) => i.slug)).toContain('cafe-cup-glance');
      // Accents are ignored both ways: "cafe" finds "café" and "café" finds it too.
      const plain = await http().get('/v1/search?q=cafe').expect(200);
      expect(plain.body.items.map((i: { slug: string }) => i.slug)).toContain('cafe-cup-glance');
      const accented = await http()
        .get(`/v1/search?q=${encodeURIComponent('café')}`)
        .expect(200);
      expect(accented.body.items.map((i: { slug: string }) => i.slug)).toContain('cafe-cup-glance');
      const onlyReels = await http().get('/v1/search?q=wind&type=reel').expect(200);
      expect(onlyReels.body.items.every((i: { type: string }) => i.type === 'reel')).toBe(true);
      await http().get('/v1/search?q=a').expect(400);
      // SQL-looking input is treated as plain text.
      await http()
        .get(`/v1/search?q=${encodeURIComponent("'); DROP TABLE users; --")}`)
        .expect(200);
      expect(await prisma.user.count()).toBeGreaterThanOrEqual(0);
    });
  });

  describe('home', () => {
    it('shows featured ideas to guests and interest-based ideas to users', async () => {
      const guest = await http().get('/v1/home').expect(200);
      expect(guest.body.forYou.length).toBeGreaterThan(0);
      expect(guest.body.sections.map((s: { type: string }) => s.type)).toEqual(
        expect.arrayContaining(['pose', 'reel', 'outfit']),
      );

      const auth = await signUp();
      await http()
        .put('/v1/me/preferences')
        .set('Authorization', auth)
        .send({ interests: ['video'], goal: 'make_reel' })
        .expect(200);
      const mine = await http().get('/v1/home').set('Authorization', auth).expect(200);
      expect(mine.body.forYou.length).toBeGreaterThan(0);
      expect(mine.body.forYou.every((i: { type: string }) => i.type === 'reel')).toBe(true);
      expect(mine.body.forYou[0]).toHaveProperty('isSaved', false);
    });
  });

  describe('saves, collections and reactions', () => {
    it('requires sign-in', async () => {
      await http().get('/v1/me/saves').expect(401);
      await http().post('/v1/me/collections').send({ name: 'x' }).expect(401);
      await http().put('/v1/content/00000000-0000-0000-0000-000000000000/reaction').expect(401);
    });

    it('saves and unsaves an idea; isSaved shows on cards', async () => {
      const auth = await signUp();
      const id = await poseId('cafe-cup-glance');

      await http().put(`/v1/me/saves/${id}`).set('Authorization', auth).expect(204);
      await http().put(`/v1/me/saves/${id}`).set('Authorization', auth).expect(204); // idempotent
      const saves = await http().get('/v1/me/saves').set('Authorization', auth).expect(200);
      expect(saves.body.items).toHaveLength(1);
      expect(saves.body.items[0]).toMatchObject({ id, isSaved: true });

      const detail = await http().get(`/v1/poses/${id}`).set('Authorization', auth).expect(200);
      expect(detail.body.isSaved).toBe(true);

      await http().delete(`/v1/me/saves/${id}`).set('Authorization', auth).expect(204);
      const after = await http().get('/v1/me/saves').set('Authorization', auth).expect(200);
      expect(after.body.items).toHaveLength(0);
    });

    it('cannot save drafts or unknown ids', async () => {
      const auth = await signUp();
      const draft = await prisma.contentItem.findUniqueOrThrow({
        where: { slug: 'e2e-draft-pose' },
      });
      await http().put(`/v1/me/saves/${draft.id}`).set('Authorization', auth).expect(404);
      await http().put('/v1/me/saves/not-a-uuid').set('Authorization', auth).expect(404);
    });

    it('manages collections; adding also saves; unique names', async () => {
      const auth = await signUp();
      const id = await poseId('street-walk-away');

      const created = await http()
        .post('/v1/me/collections')
        .set('Authorization', auth)
        .send({ name: 'Café shoot' })
        .expect(201);
      const cid = created.body.id as string;
      await http()
        .post('/v1/me/collections')
        .set('Authorization', auth)
        .send({ name: 'Café shoot' })
        .expect(409);

      await http()
        .put(`/v1/me/collections/${cid}/items/${id}`)
        .set('Authorization', auth)
        .expect(204);
      const list = await http().get('/v1/me/collections').set('Authorization', auth).expect(200);
      expect(list.body[0]).toMatchObject({ id: cid, name: 'Café shoot', itemCount: 1 });
      const saves = await http().get('/v1/me/saves').set('Authorization', auth).expect(200);
      expect(saves.body.items.map((i: { id: string }) => i.id)).toContain(id);

      const items = await http()
        .get(`/v1/me/collections/${cid}/items`)
        .set('Authorization', auth)
        .expect(200);
      expect(items.body.items).toHaveLength(1);

      await http()
        .patch(`/v1/me/collections/${cid}`)
        .set('Authorization', auth)
        .send({ name: 'Birthday' })
        .expect(204);
      await http().delete(`/v1/me/collections/${cid}`).set('Authorization', auth).expect(204);
      // Deleting a collection keeps the idea in Saved.
      const still = await http().get('/v1/me/saves').set('Authorization', auth).expect(200);
      expect(still.body.items.map((i: { id: string }) => i.id)).toContain(id);
    });

    it("cannot see or change another user's collection (404, no leak)", async () => {
      const owner = await signUp();
      const intruder = await signUp();
      const created = await http()
        .post('/v1/me/collections')
        .set('Authorization', owner)
        .send({ name: 'Private' })
        .expect(201);
      const cid = created.body.id as string;
      const id = await poseId('cafe-cup-glance');

      await http()
        .get(`/v1/me/collections/${cid}/items`)
        .set('Authorization', intruder)
        .expect(404);
      await http()
        .put(`/v1/me/collections/${cid}/items/${id}`)
        .set('Authorization', intruder)
        .expect(404);
      await http()
        .patch(`/v1/me/collections/${cid}`)
        .set('Authorization', intruder)
        .send({ name: 'Hacked' })
        .expect(404);
      await http().delete(`/v1/me/collections/${cid}`).set('Authorization', intruder).expect(404);
      const ownerList = await http()
        .get('/v1/me/collections')
        .set('Authorization', owner)
        .expect(200);
      expect(ownerList.body[0].name).toBe('Private');
    });

    it('records one reaction per user and lets them change or remove it', async () => {
      const auth = await signUp();
      const id = await poseId('cafe-cup-glance');
      await http()
        .put(`/v1/content/${id}/reaction`)
        .set('Authorization', auth)
        .send({ value: 'up' })
        .expect(200);
      let detail = await http().get(`/v1/poses/${id}`).set('Authorization', auth).expect(200);
      expect(detail.body.myReaction).toBe('up');
      expect(detail.body.reactions.up).toBeGreaterThanOrEqual(1);

      await http()
        .put(`/v1/content/${id}/reaction`)
        .set('Authorization', auth)
        .send({ value: 'down' })
        .expect(200);
      detail = await http().get(`/v1/poses/${id}`).set('Authorization', auth).expect(200);
      expect(detail.body.myReaction).toBe('down');

      await http().delete(`/v1/content/${id}/reaction`).set('Authorization', auth).expect(204);
      detail = await http().get(`/v1/poses/${id}`).set('Authorization', auth).expect(200);
      expect(detail.body.myReaction).toBeNull();

      await http()
        .put(`/v1/content/${id}/reaction`)
        .set('Authorization', auth)
        .send({ value: 'love' })
        .expect(400);
    });
  });

  describe('feedback', () => {
    it('stores feedback from a signed-in user', async () => {
      const auth = await signUp();
      const res = await http()
        .post('/v1/feedback')
        .set('Authorization', auth)
        .send({ category: 'idea', message: 'More travel poses please', platform: 'ios' })
        .expect(201);
      const row = await prisma.feedback.findUniqueOrThrow({ where: { id: res.body.id } });
      expect(row.status).toBe('new');
      await http()
        .post('/v1/feedback')
        .set('Authorization', auth)
        .send({ category: 'idea', message: '' })
        .expect(400);
    });
  });
});
