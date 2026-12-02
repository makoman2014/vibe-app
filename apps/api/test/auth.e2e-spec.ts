import type { INestApplication } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { sha256Hex } from '../src/auth/token.util';
import { JWT_AUDIENCE, JWT_ISSUER } from '../src/auth/tokens.service';
import { MailService } from '../src/mail/mail.service';
import { PrismaService } from '../src/prisma/prisma.service';
import { UsersService } from '../src/users/users.service';
import { createTestApp, fakeIp, testEmailDomain, uniqueEmail } from './helpers';

/**
 * Security-focused end-to-end tests for authentication and the /me endpoints.
 * They run the real app against a real PostgreSQL database.
 */
describe('Auth and /me (e2e)', () => {
  let app: INestApplication;
  let prisma: PrismaService;
  let mail: MailService;
  const password = 'correct horse battery';

  beforeAll(async () => {
    app = await createTestApp();
    prisma = app.get(PrismaService);
    mail = app.get(MailService);
  });

  afterAll(async () => {
    await prisma.user.deleteMany({ where: { email: { endsWith: `@${testEmailDomain}` } } });
    await app.close();
  });

  const http = () => request(app.getHttpServer());

  async function register(email = uniqueEmail('user'), extra: Record<string, unknown> = {}) {
    const res = await http()
      .post('/v1/auth/register')
      .set('X-Forwarded-For', fakeIp())
      .send({ email, password, ageConfirmed: true, termsAccepted: true, ...extra })
      .expect(201);
    return { email, body: res.body };
  }

  describe('register', () => {
    it('creates an account and returns tokens; stores only hashes', async () => {
      const { email, body } = await register(uniqueEmail('Reg').toUpperCase());
      expect(body.user.email).toBe(email.toLowerCase());
      expect(body.user.role).toBe('user');
      expect(body.tokens.tokenType).toBe('Bearer');
      expect(body.tokens.expiresIn).toBe(900);

      const user = await prisma.user.findUniqueOrThrow({ where: { email: email.toLowerCase() } });
      expect(user.passwordHash).toMatch(/^\$argon2id\$/);
      expect(user.passwordHash).not.toContain(password);
      expect(user.termsVersion).toBe('1.0');

      const stored = await prisma.refreshToken.findMany({ where: { userId: user.id } });
      expect(stored).toHaveLength(1);
      expect(stored[0]?.tokenHash).toHaveLength(64);
      expect(stored[0]?.tokenHash).not.toBe(body.tokens.refreshToken);
    });

    it('rejects a duplicate email regardless of letter case (409 EMAIL_TAKEN)', async () => {
      const { email } = await register();
      const res = await http()
        .post('/v1/auth/register')
        .set('X-Forwarded-For', fakeIp())
        .send({ email: email.toUpperCase(), password, ageConfirmed: true, termsAccepted: true })
        .expect(409);
      expect(res.body.error.code).toBe('EMAIL_TAKEN');
    });

    it('requires the 16+ confirmation and terms (400 with details)', async () => {
      const res = await http()
        .post('/v1/auth/register')
        .set('X-Forwarded-For', fakeIp())
        .send({ email: uniqueEmail('young'), password, ageConfirmed: false, termsAccepted: true })
        .expect(400);
      expect(res.body.error.code).toBe('VALIDATION_ERROR');
      expect(res.body.error.details).toEqual(
        expect.arrayContaining([expect.objectContaining({ path: 'ageConfirmed' })]),
      );
    });

    it('ignores a role sent by the client (no self-promotion to admin)', async () => {
      const { body } = await register(uniqueEmail('sneaky'), { role: 'admin' });
      expect(body.user.role).toBe('user');
    });
  });

  describe('login', () => {
    it('returns the same 401 for a wrong password and an unknown email', async () => {
      const { email } = await register();
      const wrong = await http()
        .post('/v1/auth/login')
        .set('X-Forwarded-For', fakeIp())
        .send({ email, password: 'wrong password' })
        .expect(401);
      const unknown = await http()
        .post('/v1/auth/login')
        .set('X-Forwarded-For', fakeIp())
        .send({ email: uniqueEmail('nobody'), password })
        .expect(401);
      expect(wrong.body.error).toMatchObject({ code: 'INVALID_CREDENTIALS' });
      expect(unknown.body.error.code).toBe(wrong.body.error.code);
      expect(unknown.body.error.message).toBe(wrong.body.error.message);
    });

    it('signs in with the right password', async () => {
      const { email } = await register();
      const res = await http()
        .post('/v1/auth/login')
        .set('X-Forwarded-For', fakeIp())
        .send({ email, password })
        .expect(200);
      expect(res.body.tokens.accessToken).toEqual(expect.any(String));
    });

    it('rate-limits password guessing per IP (429 after 10 tries in 15 minutes)', async () => {
      const ip = fakeIp();
      const email = uniqueEmail('target');
      for (let i = 0; i < 10; i++) {
        await http()
          .post('/v1/auth/login')
          .set('X-Forwarded-For', ip)
          .send({ email, password: `guess-${i}` })
          .expect(401);
      }
      const res = await http()
        .post('/v1/auth/login')
        .set('X-Forwarded-For', ip)
        .send({ email, password: 'guess-11' })
        .expect(429);
      expect(res.body.error.code).toBe('RATE_LIMITED');
    });
  });

  describe('per-account lock', () => {
    it('locks an account after 10 wrong passwords from different IPs, even for the right password', async () => {
      const email = uniqueEmail('locked');
      const password = 'right password 123';
      await http()
        .post('/v1/auth/register')
        .set('X-Forwarded-For', fakeIp())
        .send({ email, password, ageConfirmed: true, termsAccepted: true })
        .expect(201);
      for (let i = 0; i < 10; i++) {
        await http()
          .post('/v1/auth/login')
          .set('X-Forwarded-For', fakeIp())
          .send({ email, password: `wrong-${i}` })
          .expect(401);
      }
      const res = await http()
        .post('/v1/auth/login')
        .set('X-Forwarded-For', fakeIp())
        .send({ email, password })
        .expect(429);
      expect(res.body.error.code).toBe('RATE_LIMITED');
      // Other accounts are not affected.
      const other = uniqueEmail('not-locked');
      await http()
        .post('/v1/auth/register')
        .set('X-Forwarded-For', fakeIp())
        .send({ email: other, password, ageConfirmed: true, termsAccepted: true })
        .expect(201);
      await http()
        .post('/v1/auth/login')
        .set('X-Forwarded-For', fakeIp())
        .send({ email: other, password })
        .expect(200);
    });
  });

  describe('access token', () => {
    it('protects /v1/me by default', async () => {
      const res = await http().get('/v1/me').expect(401);
      expect(res.body.error.code).toBe('UNAUTHORIZED');
      await http().get('/v1/me').set('Authorization', 'Bearer not-a-jwt').expect(401);
    });

    it('rejects tokens signed with another secret or without a signature', async () => {
      const { body } = await register();
      const userId = body.user.id;
      const forged = await new JwtService().signAsync(
        { sub: userId, role: 'admin' },
        {
          secret: 'attacker-secret-attacker-secret-attacker',
          issuer: JWT_ISSUER,
          audience: JWT_AUDIENCE,
        },
      );
      await http().get('/v1/me').set('Authorization', `Bearer ${forged}`).expect(401);

      const b64 = (o: object) => Buffer.from(JSON.stringify(o)).toString('base64url');
      const unsigned = `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: userId, role: 'admin', iss: JWT_ISSUER, aud: JWT_AUDIENCE })}.`;
      await http().get('/v1/me').set('Authorization', `Bearer ${unsigned}`).expect(401);
    });

    it('reports an expired token as TOKEN_EXPIRED so the app knows to refresh', async () => {
      const { body } = await register();
      const expired = await app
        .get(JwtService)
        .signAsync(
          { sub: body.user.id, role: 'user', exp: Math.floor(Date.now() / 1000) - 10 },
          { issuer: JWT_ISSUER, audience: JWT_AUDIENCE },
        );
      const res = await http().get('/v1/me').set('Authorization', `Bearer ${expired}`).expect(401);
      expect(res.body.error.code).toBe('TOKEN_EXPIRED');
    });
  });

  describe('refresh rotation', () => {
    it('rotates tokens and revokes the whole family when an old token is reused', async () => {
      const { body } = await register();
      const first = body.tokens.refreshToken as string;

      const r1 = await http()
        .post('/v1/auth/refresh')
        .set('X-Forwarded-For', fakeIp())
        .send({ refreshToken: first })
        .expect(200);
      const second = r1.body.refreshToken as string;
      expect(second).not.toBe(first);

      // A parallel request with the same token right away is refused, but the session lives.
      await http()
        .post('/v1/auth/refresh')
        .set('X-Forwarded-For', fakeIp())
        .send({ refreshToken: first })
        .expect(401);
      const stillAlive = await prisma.refreshToken.count({
        where: { tokenHash: sha256Hex(second), revokedAt: null },
      });
      expect(stillAlive).toBe(1);

      // Later, someone replays the old (stolen) token → rejected, and the family is revoked.
      await prisma.refreshToken.updateMany({
        where: { tokenHash: sha256Hex(first) },
        data: { revokedAt: new Date(Date.now() - 60_000) },
      });
      const replay = await http()
        .post('/v1/auth/refresh')
        .set('X-Forwarded-For', fakeIp())
        .send({ refreshToken: first })
        .expect(401);
      expect(replay.body.error.code).toBe('INVALID_TOKEN');

      // The legitimate newer token no longer works either.
      await http()
        .post('/v1/auth/refresh')
        .set('X-Forwarded-For', fakeIp())
        .send({ refreshToken: second })
        .expect(401);
    });

    it('logout revokes the session', async () => {
      const { body } = await register();
      const token = body.tokens.refreshToken as string;
      await http()
        .post('/v1/auth/logout')
        .set('X-Forwarded-For', fakeIp())
        .send({ refreshToken: token })
        .expect(204);
      await http()
        .post('/v1/auth/refresh')
        .set('X-Forwarded-For', fakeIp())
        .send({ refreshToken: token })
        .expect(401);
    });
  });

  describe('password reset', () => {
    it('answers the same for unknown and known emails', async () => {
      const { email } = await register();
      const a = await http()
        .post('/v1/auth/password/forgot')
        .set('X-Forwarded-For', fakeIp())
        .send({ email: uniqueEmail('ghost') })
        .expect(202);
      const b = await http()
        .post('/v1/auth/password/forgot')
        .set('X-Forwarded-For', fakeIp())
        .send({ email })
        .expect(202);
      expect(a.body).toEqual(b.body);
    });

    it('resets the password once, signs out other devices, and the link cannot be reused', async () => {
      const { email, body } = await register();
      const oldRefresh = body.tokens.refreshToken as string;
      await http()
        .post('/v1/auth/password/forgot')
        .set('X-Forwarded-For', fakeIp())
        .send({ email })
        .expect(202);

      const sent = mail.outbox.get(email);
      expect(sent?.subject).toBe('Reset your VIBE password');
      const token = new URL(
        /vibe:\/\/reset-password\?token=\S+/.exec(sent!.text)![0],
      ).searchParams.get('token')!;

      const newPassword = 'a brand new password';
      await http()
        .post('/v1/auth/password/reset')
        .set('X-Forwarded-For', fakeIp())
        .send({ token, password: newPassword })
        .expect(204);

      const again = await http()
        .post('/v1/auth/password/reset')
        .set('X-Forwarded-For', fakeIp())
        .send({ token, password: 'yet another password' })
        .expect(400);
      expect(again.body.error.code).toBe('INVALID_TOKEN');

      await http()
        .post('/v1/auth/refresh')
        .set('X-Forwarded-For', fakeIp())
        .send({ refreshToken: oldRefresh })
        .expect(401);
      await http()
        .post('/v1/auth/login')
        .set('X-Forwarded-For', fakeIp())
        .send({ email, password })
        .expect(401);
      await http()
        .post('/v1/auth/login')
        .set('X-Forwarded-For', fakeIp())
        .send({ email, password: newPassword })
        .expect(200);
    });
  });

  describe('/v1/me', () => {
    it('reads and updates the profile, but not the role', async () => {
      const { body } = await register();
      const auth = `Bearer ${body.tokens.accessToken}`;

      const me = await http().get('/v1/me').set('Authorization', auth).expect(200);
      expect(me.body.preferences.onboardingCompleted).toBe(false);

      const updated = await http()
        .patch('/v1/me')
        .set('Authorization', auth)
        .send({ displayName: 'Ani', locale: 'hy' })
        .expect(200);
      expect(updated.body).toMatchObject({ displayName: 'Ani', locale: 'hy' });

      await http().patch('/v1/me').set('Authorization', auth).send({ role: 'admin' }).expect(400);
    });

    it('saves onboarding preferences', async () => {
      const { body } = await register();
      const auth = `Bearer ${body.tokens.accessToken}`;
      const res = await http()
        .put('/v1/me/preferences')
        .set('Authorization', auth)
        .send({ interests: ['photos', 'video', 'photos'], goal: 'make_reel' })
        .expect(200);
      expect(res.body).toEqual({
        interests: ['photos', 'video'],
        goal: 'make_reel',
        // Analytics is opt-in (GDPR): off until the user turns it on.
        analyticsOptIn: false,
        onboardingCompleted: true,
      });
      await http()
        .put('/v1/me/preferences')
        .set('Authorization', auth)
        .send({ interests: ['cooking'], goal: null })
        .expect(400);
    });

    it('purges sign-in tokens that can no longer be used', async () => {
      const { email } = await register();
      const user = await prisma.user.findUniqueOrThrow({ where: { email } });
      const before = await prisma.refreshToken.count({ where: { userId: user.id } });
      expect(before).toBe(1);
      const users = app.get(UsersService);
      // Still valid: kept.
      await users.purgeExpiredTokens();
      expect(await prisma.refreshToken.count({ where: { userId: user.id } })).toBe(1);
      // Expired two days ago: removed. (Only this user's token is moved back in time,
      // so test files running in parallel keep their tokens.)
      await prisma.refreshToken.updateMany({
        where: { userId: user.id },
        data: { expiresAt: new Date(Date.now() - 2 * 86_400_000) },
      });
      await users.purgeExpiredTokens();
      expect(await prisma.refreshToken.count({ where: { userId: user.id } })).toBe(0);
    });

    it('exports all personal data without any secrets', async () => {
      const { email, body } = await register();
      const auth = `Bearer ${body.tokens.accessToken}`;
      await http().get('/v1/me/export').expect(401);
      const res = await http().get('/v1/me/export').set('Authorization', auth).expect(200);
      expect(res.body).toMatchObject({
        email,
        preferences: { analyticsOptIn: false },
        savedItems: [],
        collections: [],
        activeSessions: [expect.objectContaining({ createdAt: expect.any(String) })],
      });
      const raw = JSON.stringify(res.body);
      expect(raw).not.toMatch(/passwordHash|tokenHash|argon2|\$argon/);
      expect(raw).not.toContain(body.tokens.refreshToken);
    });

    it('deletes the account: locked at once, erased after the grace period', async () => {
      const { email, body } = await register();
      const auth = `Bearer ${body.tokens.accessToken}`;

      const del = await http().delete('/v1/me').set('Authorization', auth).expect(202);
      expect(Date.parse(del.body.purgeAfter)).toBeGreaterThan(Date.now());

      await http().get('/v1/me').set('Authorization', auth).expect(401);
      await http()
        .post('/v1/auth/login')
        .set('X-Forwarded-For', fakeIp())
        .send({ email, password })
        .expect(401);
      await http()
        .post('/v1/auth/refresh')
        .set('X-Forwarded-For', fakeIp())
        .send({ refreshToken: body.tokens.refreshToken })
        .expect(401);

      const users = app.get(UsersService);
      const userId = body.user.id as string;
      expect(await prisma.user.count({ where: { id: userId } })).toBe(1);
      const in31Days = new Date(Date.now() + 31 * 86_400_000);
      expect(await users.purgeDeletedAccounts(in31Days)).toBeGreaterThanOrEqual(1);
      expect(await prisma.user.count({ where: { id: userId } })).toBe(0);
      expect(await prisma.refreshToken.count({ where: { userId } })).toBe(0);
    });
  });
});
