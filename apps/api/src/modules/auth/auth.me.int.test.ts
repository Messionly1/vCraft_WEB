// TASK-AUTH-04: updateMe (FR-AUTH-07), changePassword (FR-AUTH-08, FR-ADM-11 audit).
import { randomBytes } from 'node:crypto';
import bcrypt from 'bcrypt';
import request from 'supertest';
import { beforeAll, describe, expect, it } from 'vitest';
import { TEST_PASSWORD, describeDb, loginAs } from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis } from '../../shared/redis/client';

const app = createApp();
const me = '/api/v1/auth/me';
const change = '/api/v1/auth/change-password';
const NEW_PASSWORD = 'NewFan2026';

async function extraSession(userId: string) {
  return prisma.session.create({
    data: {
      userId,
      tokenHash: randomBytes(32).toString('hex'),
      expiresAt: new Date(Date.now() + 86_400_000),
    },
  });
}

describeDb('AUTH profile and password', () => {
  beforeAll(async () => {
    await connectRedis();
  });

  describe('updateMe', () => {
    it('updates the display name (trimmed) and phone of the caller', async () => {
      const buyer = await loginAs('BUYER');
      const res = await buyer.auth(request(app).patch(me)).send({
        displayName: '  Trường THPT A  ',
        phone: '0912345678',
      });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        id: buyer.user.id,
        email: buyer.user.email,
        displayName: 'Trường THPT A',
        phone: '0912345678',
        role: 'BUYER',
      });
      const row = await prisma.user.findUniqueOrThrow({ where: { id: buyer.user.id } });
      expect(row.displayName).toBe('Trường THPT A');
    });

    it('keeps the phone when it is omitted and ignores email / role in the body', async () => {
      const buyer = await loginAs('BUYER', { phone: '0987654321' });
      const res = await buyer
        .auth(request(app).patch(me))
        .send({ displayName: 'New name', email: 'x@example.test', role: 'ADMIN' });
      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        phone: '0987654321',
        role: 'BUYER',
        email: buyer.user.email,
      });
    });

    it.each([
      [{ displayName: 'A' }, 'displayName'],
      [{ displayName: ' '.repeat(5) + 'A' }, 'displayName'],
      [{ displayName: 'x'.repeat(61) }, 'displayName'],
      [{ displayName: 'Valid name', phone: '12345' }, 'phone'],
      [{}, 'displayName'],
    ])('rejects %o with ERR-AUTH-11 on %s', async (body, field) => {
      const buyer = await loginAs('BUYER');
      const res = await buyer.auth(request(app).patch(me)).send(body);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('ERR-AUTH-11');
      expect(res.body.details.fields.map((f: { field: string }) => f.field)).toContain(field);
    });

    it('requires an Artisan to keep a phone number', async () => {
      const artisan = await loginAs('ARTISAN_UNAPPROVED', { phone: null });
      const res = await artisan.auth(request(app).patch(me)).send({ displayName: 'Hộ quạt A' });
      expect(res.status).toBe(400);
      expect(res.body.code).toBe('ERR-AUTH-11');
      expect(res.body.details.fields[0].field).toBe('phone');
    });

    it('is blocked by mustChangePassword (ERR-AUTH-10) and needs a login', async () => {
      const artisan = await loginAs('ARTISAN', { mustChangePassword: true });
      const blocked = await artisan.auth(request(app).patch(me)).send({ displayName: 'Hộ quạt A' });
      expect(blocked.status).toBe(403);
      expect(blocked.body.code).toBe('ERR-AUTH-10');
      const guest = await request(app).patch(me).send({ displayName: 'Hộ quạt A' });
      expect(guest.status).toBe(401);
    });
  });

  describe('changePassword', () => {
    it('stores the new password and revokes other sessions only', async () => {
      const buyer = await loginAs('BUYER');
      const other = await extraSession(buyer.user.id);
      const res = await buyer
        .auth(request(app).post(change))
        .send({ currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD });
      expect(res.status).toBe(204);
      const row = await prisma.user.findUniqueOrThrow({ where: { id: buyer.user.id } });
      expect(await bcrypt.compare(NEW_PASSWORD, row.passwordHash)).toBe(true);
      expect(await bcrypt.compare(TEST_PASSWORD, row.passwordHash)).toBe(false);
      const sessions = await prisma.session.findMany({ where: { userId: buyer.user.id } });
      expect(sessions.map(({ id }) => id)).toEqual([buyer.sessionId]);
      expect(other.id).not.toBe(buyer.sessionId);
      // The current session keeps working.
      expect((await buyer.auth(request(app).get(me))).status).toBe(200);

      const login = (password: string) =>
        request(app)
          .post('/api/v1/auth/login')
          .set('X-Forwarded-For', `2001:db8::${randomBytes(2).toString('hex')}`)
          .send({ email: buyer.user.email, password });
      expect((await login(NEW_PASSWORD)).status).toBe(200);
      expect((await login(TEST_PASSWORD)).body.code).toBe('ERR-AUTH-06');
    });

    it('clears mustChangePassword and audits the first change of an admin-created Artisan', async () => {
      const artisan = await loginAs('ARTISAN', { mustChangePassword: true });
      expect((await artisan.auth(request(app).get('/api/v1/me/notifications'))).body.code).toBe(
        'ERR-AUTH-10',
      );
      const res = await artisan
        .auth(request(app).post(change))
        .send({ currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD });
      expect(res.status).toBe(204);
      const row = await prisma.user.findUniqueOrThrow({ where: { id: artisan.user.id } });
      expect(row.mustChangePassword).toBe(false);
      const audits = await prisma.auditLog.findMany({
        where: { targetId: artisan.user.id, action: 'ARTISAN_INITIAL_PASSWORD_CHANGE' },
      });
      expect(audits).toHaveLength(1);
      expect(audits[0]).toMatchObject({ actorId: artisan.user.id, targetType: 'USER' });
      // Snapshot cache was dropped: other operations work at once.
      expect((await artisan.auth(request(app).get('/api/v1/me/notifications'))).status).toBe(200);
    });

    it('does not audit a regular password change', async () => {
      const artisan = await loginAs('ARTISAN');
      await artisan
        .auth(request(app).post(change))
        .send({ currentPassword: TEST_PASSWORD, newPassword: NEW_PASSWORD })
        .expect(204);
      expect(await prisma.auditLog.count({ where: { targetId: artisan.user.id } })).toBe(0);
    });

    it.each([
      [{ currentPassword: 'wrongPass1', newPassword: NEW_PASSWORD }, 'ERR-AUTH-09'],
      [{ newPassword: NEW_PASSWORD }, 'ERR-AUTH-09'],
      [{ currentPassword: TEST_PASSWORD, newPassword: 'short1' }, 'ERR-AUTH-05'],
      [{ currentPassword: TEST_PASSWORD, newPassword: 'onlyletters' }, 'ERR-AUTH-05'],
      [{ currentPassword: TEST_PASSWORD, newPassword: '12345678' }, 'ERR-AUTH-05'],
      [{ currentPassword: TEST_PASSWORD, newPassword: TEST_PASSWORD }, 'ERR-AUTH-13'],
    ])('rejects %o with %s and changes nothing', async (body, code) => {
      const buyer = await loginAs('BUYER');
      const other = await extraSession(buyer.user.id);
      const before = await prisma.user.findUniqueOrThrow({ where: { id: buyer.user.id } });
      const res = await buyer.auth(request(app).post(change)).send(body);
      expect(res.status).toBe(400);
      expect(res.body.code).toBe(code);
      const after = await prisma.user.findUniqueOrThrow({ where: { id: buyer.user.id } });
      expect(after.passwordHash).toBe(before.passwordHash);
      expect(await prisma.session.count({ where: { id: other.id } })).toBe(1);
    });

    it('lets only one of two concurrent changes from the same password win', async () => {
      const buyer = await loginAs('BUYER');
      const send = (newPassword: string) =>
        buyer.auth(request(app).post(change)).send({ currentPassword: TEST_PASSWORD, newPassword });
      const results = await Promise.all([send('RaceOne2026'), send('RaceTwo2026')]);
      const statuses = results.map((r) => r.status).sort();
      expect(statuses).toEqual([204, 400]);
      expect(results.find((r) => r.status === 400)!.body.code).toBe('ERR-AUTH-09');
    });
  });
});
