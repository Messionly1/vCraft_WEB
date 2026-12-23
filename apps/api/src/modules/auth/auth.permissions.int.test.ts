import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  PERMISSION_CLASSES,
  TEST_PASSWORD,
  createUser,
  denialFor,
  describeDb,
  sessionFor,
} from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

const app = createApp();
app.set('trust proxy', 1);
const path = '/api/v1/auth';

describeDb('AUTH permissions', () => {
  beforeAll(connectRedis);
  afterAll(async () => {
    redis.disconnect();
    await prisma.$disconnect();
  });

  // P08 concerns the role created by public registration. Neither operation authenticates the caller.
  it.each(['BUYER', 'ARTISAN'] as const)(
    'P08 · guest registration creates only a %s despite Admin fields',
    async (role) => {
      const admins = () => prisma.user.count({ where: { role: 'ADMIN' } });
      const before = await admins();
      const email = 'register-' + randomUUID() + '@example.test';
      const fields = {
        email,
        password: TEST_PASSWORD,
        role: 'ADMIN',
        adminNationalId: '100000000001',
      };
      const nationalId = String(randomInt(1e11, 1e12));
      const req = request(app)
        .post(path + '/register/' + role.toLowerCase())
        .set('X-Forwarded-For', '2001:db8:ab::' + randomBytes(2).toString('hex'));
      if (role === 'BUYER') {
        req.send({ ...fields, displayName: 'Test Buyer' });
      } else {
        const jpeg = await sharp({
          create: { width: 32, height: 32, channels: 3, background: 'white' },
        })
          .jpeg()
          .toBuffer();
        req
          .field({
            ...fields,
            ownerName: 'Test Owner',
            phone: '0912345678',
            nationalId,
            workshopAddress: '12 Workshop Road',
          })
          .attach('workshopImages', jpeg, 'workshop.jpg');
      }
      const { body } = await req.expect(201);
      expect(body.user).toMatchObject({ email, role });
      expect(await prisma.user.findUniqueOrThrow({ where: { email } })).toMatchObject({
        role,
        adminNationalId: null,
      });
      expect(await admins()).toBe(before);
      const json = JSON.stringify(body);
      expect(body.user).not.toHaveProperty('nationalId');
      expect(json).not.toMatch(/"(?:adminNationalId|nationalId|activeNationalId)"\s*:/);
      expect(json).not.toContain(nationalId);
      expect(json).not.toContain(fields.adminNationalId);
      // A generated UUID can end in twelve decimal digits.
      expect(
        json.replaceAll(body.user.id, 'user-id').replaceAll(email, 'registration-email'),
      ).not.toMatch(/\b\d{12}\b/);
    },
  );

  it.each(PERMISSION_CLASSES.filter((role) => role !== 'GUEST' && role !== 'LOCKED'))(
    'P09 · %s can read and update only their own account',
    async (role) => {
      const session = (await sessionFor(role))!;
      const other = await createUser();
      const unreachable = await session
        .auth(request(app).get(path + '/me/' + other.id))
        .expect(404);
      expect(unreachable.body.code).toBe('ERR-SYS-01');
      const read = await session
        .auth(request(app).get(path + '/me'))
        .query({ userId: other.id })
        .expect(200);
      expect(read.body).toMatchObject({ id: session.user.id, email: session.user.email });
      const updated = await session
        .auth(request(app).patch(path + '/me'))
        .send({
          userId: other.id,
          displayName: 'Updated owner',
          phone: '0912345678',
        })
        .expect(200);
      expect(updated.body).toMatchObject({ id: session.user.id, displayName: 'Updated owner' });
      expect(await prisma.user.findUniqueOrThrow({ where: { id: other.id } })).toEqual(other);
      await session
        .auth(request(app).post(path + '/change-password'))
        .send({
          currentPassword: TEST_PASSWORD,
          newPassword: 'Replacement42',
        })
        .expect(204);
      // P09: login's x-roles specify Guest. Sign in without the existing token.
      const login = await request(app)
        .post(path + '/login')
        .set('X-Forwarded-For', '2001:db8:ac::' + randomBytes(2).toString('hex'))
        .send({
          email: session.user.email,
          password: 'Replacement42',
        })
        .expect(200);
      expect(login.body.user.id).toBe(session.user.id);
      const cookie = login.get('Set-Cookie')![0]!.split(';')[0]!;
      await request(app)
        .post(path + '/logout')
        .set('Cookie', cookie)
        .expect(204);
      const revoked = await request(app)
        .get(path + '/me')
        .auth(login.body.accessToken, { type: 'bearer' })
        .expect(401);
      expect(revoked.body.code).toBe('ERR-AUTH-01');
    },
  );

  it.each(['GUEST', 'LOCKED'] as const)(
    'P09 · %s refused for protected account operations',
    async (role) => {
      const session = await sessionFor(role);
      for (const req of [
        request(app).get(path + '/me'),
        request(app)
          .patch(path + '/me')
          .send({ displayName: 'Changed name' }),
        request(app)
          .post(path + '/change-password')
          .send({ currentPassword: TEST_PASSWORD, newPassword: 'Replacement42' }),
      ]) {
        session?.auth(req);
        expect((await req.expect(denialFor(role).status)).body.code).toBe(denialFor(role).code);
      }
    },
  );
});
