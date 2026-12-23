// TASK-ADM-05: listUsers, lockUser (A6), unlockUser (A7) — FR-ADM-08, 09, 10, 12.
import { randomBytes, randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { TEST_PASSWORD, createArtisan, createUser, describeDb, loginAs } from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

const app = createApp();
const users = '/api/v1/admin/users';
const REASON = 'Vi phạm quy định sàn nhiều lần';

const login = (email: string) =>
  request(app)
    .post('/api/v1/auth/login')
    .set('X-Forwarded-For', `2001:db8:ad::${randomBytes(2).toString('hex')}`)
    .send({ email, password: TEST_PASSWORD });

async function publishedArtisan() {
  const artisan = await createArtisan();
  const slug = `ho-${randomUUID().slice(0, 8)}`;
  await prisma.showroom.update({ where: { ownerId: artisan.id }, data: { slug } });
  return { artisan, slug };
}

/** Public copies that must be dropped when an Artisan is locked / unlocked. */
const publicKeys = (slug: string) => [
  `cache:showroom:${slug}`,
  'cache:map:pins',
  'cache:home:public',
  'cache:showrooms:test',
  'cache:products:test',
  'cache:rfq:guest:test',
  'cache:rfq:guest:list:test',
];
async function seedPublicCache(slug: string) {
  for (const key of publicKeys(slug)) await redis.set(key, '{}', 'EX', 30);
}
async function cachedCount(slug: string) {
  return (await Promise.all(publicKeys(slug).map((key) => redis.exists(key)))).reduce(
    (a, b) => a + b,
    0,
  );
}

describeDb('ADM accounts', () => {
  let admin: Awaited<ReturnType<typeof loginAs>>;

  beforeAll(async () => {
    await connectRedis();
    admin = await loginAs('ADMIN');
  });

  describe('listUsers', () => {
    it('lists Buyer / Artisan accounts newest first, never Admins, with filters', async () => {
      const tag = randomUUID().slice(0, 8);
      const buyer = await createUser({ email: `b-${tag}@x.vn`, displayName: `Buyer ${tag}` });
      const artisan = await createArtisan({ displayName: `Hộ ${tag}`, profileStatus: 'PENDING' });
      await createUser({ role: 'ADMIN', email: `a-${tag}@x.vn` });

      const all = await admin.auth(request(app).get(users)).query({ q: tag }).expect(200);
      expect(all.body.items.map((u: { id: string }) => u.id)).toEqual([artisan.id, buyer.id]);
      expect(all.body.meta).toMatchObject({ page: 1, pageSize: 20, total: 2 });
      expect(all.body.items[0]).toMatchObject({ role: 'ARTISAN', artisanProfileStatus: 'PENDING' });
      expect(all.body.items[1]).not.toHaveProperty('artisanProfileStatus');

      const byEmail = await admin
        .auth(request(app).get(users))
        .query({ q: `B-${tag}@X` })
        .expect(200);
      expect(byEmail.body.items.map((u: { id: string }) => u.id)).toEqual([buyer.id]);

      const artisans = await admin
        .auth(request(app).get(users))
        .query({ q: tag, role: 'ARTISAN' })
        .expect(200);
      expect(artisans.body.items).toHaveLength(1);

      const locked = await admin
        .auth(request(app).get(users))
        .query({ q: tag, status: 'LOCKED' })
        .expect(200);
      expect(locked.body.items).toHaveLength(0);

      // No 400 declared: unknown filters fall back to ALL.
      const lenient = await admin
        .auth(request(app).get(users))
        .query({ q: tag, role: 'ADMIN', status: 'x', page: 'abc' })
        .expect(200);
      expect(lenient.body.items).toHaveLength(2);
    });

    it('is Admin only', async () => {
      const buyer = await loginAs('BUYER');
      expect((await buyer.auth(request(app).get(users)).expect(403)).body.code).toBe('ERR-AUTH-03');
    });
  });

  describe('lockUser', () => {
    it('locks an Artisan: sessions revoked, login refused with the reason, public caches dropped, audited', async () => {
      const { artisan, slug } = await publishedArtisan();
      const session = await login(artisan.email).expect(200);
      await seedPublicCache(slug);

      const res = await admin
        .auth(request(app).post(`${users}/${artisan.id}/lock`))
        .send({ reason: `  ${REASON}  ` })
        .expect(200);
      expect(res.body).toMatchObject({ id: artisan.id, status: 'LOCKED', lockReason: REASON });

      const row = await prisma.user.findUniqueOrThrow({ where: { id: artisan.id } });
      expect(row).toMatchObject({ status: 'LOCKED', lockedById: admin.user.id });
      expect(row.lockedAt).toBeInstanceOf(Date);
      expect(await prisma.session.count({ where: { userId: artisan.id } })).toBe(0);
      const old = await request(app)
        .get('/api/v1/auth/me')
        .set('Authorization', `Bearer ${session.body.accessToken}`);
      expect(old.status).toBe(401);

      const again = await login(artisan.email).expect(403);
      expect(again.body.code).toBe('ERR-AUTH-08');
      expect(again.body.message).toContain(REASON);
      // Cached public copies were dropped: the workshop disappears at once.
      expect(await cachedCount(slug)).toBe(0);

      const audits = await prisma.auditLog.findMany({
        where: { targetId: artisan.id, action: 'ACCOUNT_LOCK' },
      });
      expect(audits).toHaveLength(1);
      expect(audits[0]).toMatchObject({
        actorId: admin.user.id,
        targetType: 'USER',
        targetLabel: artisan.email,
        reason: REASON,
      });
    });

    it('locks a Buyer without other side effects', async () => {
      const buyer = await loginAs('BUYER');
      await admin
        .auth(request(app).post(`${users}/${buyer.user.id}/lock`))
        .send({ reason: REASON })
        .expect(200);
      expect((await buyer.auth(request(app).get('/api/v1/auth/me'))).status).toBe(401);
    });

    it.each([
      ['a short reason', { reason: 'too short' }, 400, 'ERR-ADM-06'],
      ['a blank reason', { reason: '          ' }, 400, 'ERR-ADM-06'],
      ['no body', undefined, 400, 'ERR-ADM-06'],
    ])('rejects %s', async (_label, body, status, code) => {
      const buyer = await createUser();
      const res = await admin.auth(request(app).post(`${users}/${buyer.id}/lock`)).send(body);
      expect(res.status).toBe(status);
      expect(res.body.code).toBe(code);
      expect((await prisma.user.findUniqueOrThrow({ where: { id: buyer.id } })).status).toBe(
        'ACTIVE',
      );
    });

    it('refuses an already locked account, an Admin, an unknown or malformed id, and non-admins', async () => {
      const locked = await createUser({ status: 'LOCKED', lockReason: REASON });
      const lock = (id: string) =>
        admin.auth(request(app).post(`${users}/${id}/lock`)).send({ reason: REASON });
      expect((await lock(locked.id).expect(409)).body.code).toBe('ERR-ADM-09');
      const other = await createUser({ role: 'ADMIN' });
      expect((await lock(other.id).expect(403)).body.code).toBe('ERR-ADM-10');
      expect((await lock(randomUUID()).expect(404)).body.code).toBe('ERR-SYS-01');
      expect((await lock('not-a-uuid').expect(404)).body.code).toBe('ERR-SYS-01');
      const artisan = await loginAs('ARTISAN');
      const denied = await artisan
        .auth(request(app).post(`${users}/${locked.id}/lock`))
        .send({ reason: REASON })
        .expect(403);
      expect(denied.body.code).toBe('ERR-AUTH-03');
      expect(await prisma.auditLog.count({ where: { targetId: locked.id } })).toBe(0);
    });

    it('lets only one of two concurrent locks win', async () => {
      const buyer = await createUser();
      const lock = () =>
        admin.auth(request(app).post(`${users}/${buyer.id}/lock`)).send({ reason: REASON });
      const statuses = (await Promise.all([lock(), lock()])).map((r) => r.status).sort();
      expect(statuses).toEqual([200, 409]);
      expect(await prisma.auditLog.count({ where: { targetId: buyer.id } })).toBe(1);
    });
  });

  describe('unlockUser', () => {
    it('reactivates the account, clears the reason, shows the showroom again and audits the note', async () => {
      const { artisan, slug } = await publishedArtisan();
      await admin
        .auth(request(app).post(`${users}/${artisan.id}/lock`))
        .send({ reason: REASON })
        .expect(200);
      await seedPublicCache(slug);

      const res = await admin
        .auth(request(app).post(`${users}/${artisan.id}/unlock`))
        .send({ note: 'Đã xác minh lại' })
        .expect(200);
      expect(res.body).toMatchObject({ status: 'ACTIVE' });
      expect(res.body).not.toHaveProperty('lockReason');
      const row = await prisma.user.findUniqueOrThrow({ where: { id: artisan.id } });
      expect(row).toMatchObject({ status: 'ACTIVE', lockReason: null, lockedById: null });
      await login(artisan.email).expect(200);
      expect(await cachedCount(slug)).toBe(0);
      const audit = await prisma.auditLog.findFirstOrThrow({
        where: { targetId: artisan.id, action: 'ACCOUNT_UNLOCK' },
      });
      expect(audit.reason).toBe('Đã xác minh lại');
    });

    it('accepts no body and truncates an over-long note', async () => {
      const buyer = await createUser({ status: 'LOCKED', lockReason: REASON });
      await admin.auth(request(app).post(`${users}/${buyer.id}/unlock`)).expect(200);
      const other = await createUser({ status: 'LOCKED', lockReason: REASON });
      await admin
        .auth(request(app).post(`${users}/${other.id}/unlock`))
        .send({ note: 'x'.repeat(600) })
        .expect(200);
      const audit = await prisma.auditLog.findFirstOrThrow({ where: { targetId: other.id } });
      expect(audit.reason).toHaveLength(500);
    });

    it('refuses an active account and an Admin', async () => {
      const buyer = await createUser();
      const unlock = (id: string) => admin.auth(request(app).post(`${users}/${id}/unlock`));
      expect((await unlock(buyer.id).expect(409)).body.code).toBe('ERR-ADM-09');
      const other = await createUser({ role: 'ADMIN', status: 'LOCKED' });
      expect((await unlock(other.id).expect(403)).body.code).toBe('ERR-ADM-10');
    });
  });
});
