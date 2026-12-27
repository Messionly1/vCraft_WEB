import { createHash, randomBytes, randomInt, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import type { Prisma, Role } from '@prisma/client';
import { createUser, describeDb, resetDb } from '../../../test';
import { seed } from '../../../prisma/seed/auth.seed';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { errorHandler } from '../../shared/http/errorHandler';
import { connectRedis, redis } from '../../shared/redis/client';
import { authenticate, requireRole } from '../../shared/auth/authenticate';
import { authRouter } from './auth.routes';
import { invalidateUserSnapshot, revokeSessions } from './index';

const app = express();
app.set('trust proxy', 1);
app.use(express.json());
app.use('/api/v1', authRouter);
app.get('/buyer', authenticate(), requireRole('BUYER'), (_req, res) => res.sendStatus(204));
app.use(errorHandler);

const path = '/api/v1/auth';
const password = 'fanMaker2026';
const keys = new Set<string>();
const network = randomBytes(2).toString('hex');
let addressIndex = 0;
let passwordHash: string;

function email() {
  return `auth-${randomUUID()}@example.test`;
}

function testIp() {
  const ip = `2001:db8:${network}::${(++addressIndex).toString(16)}`;
  keys.add(`rl:register:ip:${ip}`);
  return ip;
}

const register = (body: object, ip = testIp()) =>
  request(app)
    .post(path + '/register/buyer')
    .set('X-Forwarded-For', ip)
    .send(body);
function login(email: string, pwd = password, ip = testIp()) {
  const digest = hash(email.trim().toLowerCase());
  keys.add(`rl:login:email:${digest}`);
  keys.add(`lock:login:email:${digest}`);
  keys.add(`rl:login:ip:${ip}`);
  keys.add(`lock:login:ip:${ip}`);
  return request(app)
    .post(path + '/login')
    .set('X-Forwarded-For', ip)
    .send({ email, password: pwd });
}
const refresh = (cookie: string) =>
  request(app)
    .post(path + '/refresh')
    .set('Cookie', cookie);
const logout = (cookie: string) =>
  request(app)
    .post(path + '/logout')
    .set('Cookie', cookie);
const me = (token: string) =>
  request(app)
    .get(path + '/me')
    .auth(token, { type: 'bearer' });
const hash = (token: string) => createHash('sha256').update(token).digest('hex');

function cookie(res: request.Response) {
  const [header] = res.get('Set-Cookie') ?? [];
  return header!.split(';')[0]!;
}

// Factory dùng bcrypt cost 4. Các ca đăng nhập cần cost 10 như hash dự phòng.
async function account(role: Role = 'BUYER', extra: Partial<Prisma.UserCreateInput> = {}) {
  return prisma.user.create({
    data: { email: email(), displayName: 'Test User', passwordHash, role, ...extra },
  });
}

function rememberSession(res: request.Response) {
  const claims = jwt.verify(res.body.accessToken, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] });
  if (typeof claims === 'string') throw new Error('Expected JWT claims');
  keys.add('auth:session:' + claims.sid);
  keys.add('auth:user:' + claims.sub);
  return claims;
}

describeDb('AUTH endpoints and admin seed', () => {
  beforeAll(async () => {
    passwordHash = await bcrypt.hash(password, 10);
    await connectRedis();
  });

  beforeEach(resetDb);
  afterEach(async () => {
    if (keys.size && redis.status === 'ready') await redis.del(...keys);
    keys.clear();
  });
  afterAll(async () => {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  });

  describe('registerBuyer', () => {
    it('creates a buyer and hashed session with the specified cookie, JWT and metadata', async () => {
      const address = email();
      const ip = testIp();
      const start = Date.now();
      const res = await register(
        {
          email: ' ' + address.toUpperCase() + ' ',
          displayName: 'Fan Buyer',
          password,
          phone: '0123456789',
        },
        ip,
      )
        .set('User-Agent', 'a'.repeat(301))
        .expect(201);
      const claims = rememberSession(res);
      expect(Object.keys(claims).sort()).toEqual(['exp', 'role', 'sid', 'sub']);
      expect(claims.exp).toBeGreaterThanOrEqual(Math.floor(start / 1000) + 900);
      expect(claims.exp).toBeLessThanOrEqual(Math.floor(Date.now() / 1000) + 900);
      const user = await prisma.user.findUniqueOrThrow({ where: { email: address } });
      expect(user.passwordHash).toMatch(/^\$2[ab]\$10\$/);
      expect(await bcrypt.compare(password, user.passwordHash)).toBe(true);
      expect(res.body).toEqual({
        expiresIn: 900,
        accessToken: expect.any(String),
        user: {
          id: user.id,
          email: address,
          role: 'BUYER',
          displayName: 'Fan Buyer',
          phone: '0123456789',
          mustChangePassword: false,
          status: 'ACTIVE',
        },
      });
      expect(claims).toMatchObject({ sub: user.id, role: 'BUYER' });
      const [header] = res.get('Set-Cookie')!;
      const attrs = header!.split('; ').slice(1);
      expect(attrs.includes('Secure')).toBe(env.COOKIE_SECURE);
      expect(attrs).toEqual(
        expect.arrayContaining([
          'HttpOnly',
          ...(env.COOKIE_SECURE ? ['Secure'] : []),
          'SameSite=Strict',
          'Path=/api/v1/auth',
          'Max-Age=604800',
        ]),
      );
      // Secure follows COOKIE_SECURE so a plain-HTTP LAN demo keeps its session.
      expect(header!.split('; ').includes('Secure')).toBe(env.COOKIE_SECURE);
      const raw = cookie(res).slice('vc_rt='.length);
      expect(cookie(res)).toMatch(/^vc_rt=[\w-]{43}$/);
      const session = await prisma.session.findUniqueOrThrow({ where: { id: claims.sid } });
      expect(session).toMatchObject({
        userId: user.id,
        tokenHash: hash(raw),
        userAgent: 'a'.repeat(300),
        ipAddress: ip,
      });
      expect(session.expiresAt.getTime()).toBeGreaterThanOrEqual(start + 604800000);
      expect(session.expiresAt.getTime()).toBeLessThanOrEqual(Date.now() + 604800000);
    });

    it('rejects an existing email in another case', async () => {
      const user = await createUser();
      const res = await register({
        email: user.email.toUpperCase(),
        password,
        displayName: 'Duplicate',
      }).expect(409);
      expect(res.body.code).toBe('ERR-AUTH-04');
    });

    it.each([
      ['12345678', 'Valid', 'ERR-AUTH-05', ['password']],
      [password, 'x', 'ERR-AUTH-11', ['displayName']],
      ['12345678', 'x', 'ERR-AUTH-05', ['displayName', 'password']],
    ] as const)(
      'validates password and display name (%s, %s)',
      async (pwd, displayName, code, fields) => {
        const res = await register({ email: email(), password: pwd, displayName }).expect(400);
        expect(res.body.code).toBe(code);
        expect(res.body.details.fields.map((f: { field: string }) => f.field).sort()).toEqual(
          fields,
        );
      },
    );

    it('creates exactly one buyer and session under concurrent registration', async () => {
      const body = { email: email(), displayName: 'Concurrent buyer', password };
      const responses = await Promise.all([register(body), register(body)]);
      expect(responses.map((r) => r.status).sort()).toEqual([201, 409]);
      expect(responses.find((r) => r.status === 409)?.body.code).toBe('ERR-AUTH-04');
      expect(await prisma.session.count({ where: { user: { email: body.email } } })).toBe(1);
    });

    it('limits one IP to five attempts per hour', async ({ skip }) => {
      if (redis.status !== 'ready') return skip();
      const ip = testIp();
      for (let i = 0; i < 5; i++) await register({}, ip).expect(400);
      const res = await register({}, ip).expect(429);
      expect(res.body.code).toBe('ERR-SYS-02');
      expect(Number(res.get('Retry-After'))).toBeGreaterThan(0);
    });
  });

  describe('login and getMe', () => {
    it.each(['BUYER', 'ADMIN', 'ARTISAN'] as const)(
      'returns only CurrentUser fields for %s',
      async (role) => {
        const user = await account(role, {
          ...(role === 'ADMIN' && {
            adminNationalId: '88' + String(randomInt(1e10)).padStart(10, '0'),
          }),
          ...(role === 'ARTISAN' && {
            artisanProfile: {
              create: {
                status: 'PENDING',
                ownerName: 'Test Artisan',
                nationalId: '123456789012',
                phone: '0123456789',
                workshopAddress: 'Test workshop',
              },
            },
          }),
        });
        const expected = {
          id: user.id,
          email: user.email,
          role,
          status: 'ACTIVE',
          mustChangePassword: false,
          displayName: user.displayName,
          ...(role === 'ARTISAN' && { artisanProfileStatus: 'PENDING' }),
        };
        const res = await login(' ' + user.email.toUpperCase() + ' ').expect(200);
        rememberSession(res);
        expect(res.body.user).toEqual(expected);
        expect((await me(res.body.accessToken).expect(200)).body).toEqual(expected);
        if (role === 'ADMIN') {
          const forbidden = await request(app)
            .get('/buyer')
            .auth(res.body.accessToken, { type: 'bearer' })
            .expect(403);
          expect(forbidden.body.code).toBe('ERR-AUTH-03');
        }
      },
    );

    it('uses identical errors for incorrect credentials, unknown users, and invalid bodies', async () => {
      const user = await account();
      const compare = vi.spyOn(bcrypt, 'compare');
      try {
        const wrong = await login(user.email, 'wrong').expect(401);
        const unknown = await login(email()).expect(401);
        const invalid = await request(app)
          .post(path + '/login')
          .send({ email: 'bad' })
          .expect(401);
        expect(wrong.body.code).toBe('ERR-AUTH-06');
        expect(unknown.body).toEqual(wrong.body);
        expect(invalid.body).toEqual(wrong.body);
        expect(compare).toHaveBeenCalledTimes(2);
        expect(compare.mock.calls[1]?.[1]).toMatch(/^\$2[ab]\$10\$/);
      } finally {
        compare.mockRestore();
      }
    });

    it('only discloses an account lock after password verification', async () => {
      const user = await account('BUYER', { status: 'LOCKED', lockReason: 'Test lock' });
      expect((await login(user.email, 'wrong').expect(401)).body.code).toBe('ERR-AUTH-06');
      const locked = await login(user.email).expect(403);
      expect(locked.body.code).toBe('ERR-AUTH-08');
      expect(locked.body.message).toContain('Test lock');
    });
  });

  describe('login lockout', () => {
    async function wrongLogin(address: string, ip: string) {
      const res = await login(address, 'wrong', ip).expect(401);
      expect(res.body.code).toBe('ERR-AUTH-06');
    }

    it('rejects even the correct password after five failures until the email lock expires', async () => {
      const user = await account();
      const ip = testIp();
      const digest = hash(user.email);
      for (let i = 0; i < 5; i++) await wrongLogin(user.email.toUpperCase(), ip);
      const compare = vi.spyOn(bcrypt, 'compare');
      try {
        const locked = await login(user.email, password, ip).expect(429);
        expect(compare).not.toHaveBeenCalled();
        expect(locked.body.code).toBe('ERR-AUTH-07');
        const seconds = Number(locked.get('Retry-After'));
        expect(seconds).toBeGreaterThan(0);
        expect(seconds).toBeLessThanOrEqual(900);
        expect(locked.body.details.retryAfterSeconds).toBe(seconds);
        expect(locked.body.message).toContain(`sau ${Math.ceil(seconds / 60)} phút`);
        expect(await redis.mget(`rl:login:email:${digest}`, `rl:login:ip:${ip}`)).toEqual([
          null,
          '5',
        ]);
      } finally {
        compare.mockRestore();
      }
      expect(await redis.pexpire(`lock:login:email:${digest}`, 1)).toBe(1);
      await new Promise((resolve) => setTimeout(resolve, 20));
      await login(user.email, password, ip).expect(200);
    });

    it('clears only the email counter after a correct password', async () => {
      const user = await account();
      const ip = testIp();
      for (let round = 0; round < 2; round++) {
        for (let i = 0; i < 4; i++) await wrongLogin(user.email, ip);
        await login(user.email, password, ip).expect(200);
      }
      expect(await redis.get(`rl:login:ip:${ip}`)).toBe('8');
    });

    it('locks an unknown email even when the next attempt comes from another IP', async () => {
      const address = email();
      const ip = testIp();
      for (let i = 0; i < 5; i++) await wrongLogin(address, ip);
      const locked = await login(address).expect(429);
      expect(locked.body.code).toBe('ERR-AUTH-07');
    });

    it('locks one IP after twenty failures across different emails', async () => {
      const ip = testIp();
      for (let i = 0; i < 20; i++) await wrongLogin(email(), ip);
      const user = await account();
      const locked = await login(user.email, password, ip).expect(429);
      expect(locked.body.code).toBe('ERR-AUTH-07');
      expect(await redis.get(`rl:login:ip:${ip}`)).toBeNull();
      await login(user.email).expect(200);
    }, 15000);
  });

  describe('session lifecycle', () => {
    it('rotates once for concurrent refreshes and hands every caller the same new cookie', async () => {
      const user = await account();
      const start = await login(user.email).expect(200);
      const claims = rememberSession(start);
      const oldCookie = cookie(start);
      const results = await Promise.all([
        refresh(oldCookie),
        refresh(oldCookie),
        refresh(oldCookie),
      ]);
      expect(results.map((r) => r.status)).toEqual([200, 200, 200]);
      const cookies = new Set(results.map((r) => cookie(r)));
      expect(cookies.size).toBe(1);
      const [rotated] = [...cookies];
      expect(rotated).not.toBe(oldCookie);
      for (const res of results) expect(rememberSession(res).sid).toBe(claims.sid);
      // The winner can keep rotating; once it has, the stale grace entry no longer works.
      const next = await refresh(rotated!).expect(200);
      expect((await refresh(oldCookie).expect(401)).body.code).toBe('ERR-AUTH-01');
      await refresh(cookie(next)).expect(200);
    });

    it('does not replay a rotation after logout', async () => {
      const user = await account();
      const start = await login(user.email).expect(200);
      const oldCookie = cookie(start);
      const rotated = await refresh(oldCookie).expect(200);
      await logout(cookie(rotated)).expect(204);
      expect((await refresh(oldCookie).expect(401)).body.code).toBe('ERR-AUTH-01');
    });

    it('does not replay a rotation for a different cookie', async () => {
      const user = await account();
      const start = await login(user.email).expect(200);
      await refresh(cookie(start)).expect(200);
      expect((await refresh('vc_rt=not-the-old-cookie').expect(401)).body.code).toBe('ERR-AUTH-01');
    });

    it('distinguishes expiry from a missing session and commits expired-row cleanup', async () => {
      const user = await account();
      const res = await login(user.email).expect(200);
      const { sid } = rememberSession(res);
      await prisma.session.update({
        where: { id: sid },
        data: { expiresAt: new Date(Date.now() - 1000) },
      });
      if (redis.status === 'ready') await redis.del('auth:session:' + sid);
      expect((await me(res.body.accessToken).expect(401)).body.code).toBe('ERR-AUTH-02');
      expect((await refresh(cookie(res)).expect(401)).body.code).toBe('ERR-AUTH-02');
      expect(await prisma.session.findUnique({ where: { id: sid } })).toBeNull();
      expect((await refresh(cookie(res)).expect(401)).body.code).toBe('ERR-AUTH-01');
    });

    it('refuses to rotate a locked account session', async () => {
      const user = await account();
      const res = await login(user.email).expect(200);
      await prisma.user.update({
        where: { id: user.id },
        data: { status: 'LOCKED', lockReason: 'Lock reason' },
      });
      const forbidden = await refresh(cookie(res)).expect(403);
      expect(forbidden.body.code).toBe('ERR-AUTH-08');
      expect(forbidden.body.message).toContain('Lock reason');
      expect(await prisma.session.count({ where: { tokenHash: hash(cookie(res).slice(6)) } })).toBe(
        1,
      );
    });

    it.each(['refresh', 'logout'])('%s rejects a missing cookie', async (operation) => {
      const res = await request(app)
        .post(path + '/' + operation)
        .expect(401);
      expect(res.body.code).toBe('ERR-AUTH-01');
    });

    it('clears the cookie and immediately rejects both credentials after logout', async () => {
      const user = await account();
      const res = await login(user.email).expect(200);
      rememberSession(res);
      await me(res.body.accessToken).expect(200);
      const out = await logout(cookie(res)).expect(204);
      const [header] = out.get('Set-Cookie')!;
      expect(header).toMatch(/^vc_rt=;/);
      expect(header).toContain('Path=/api/v1/auth');
      expect(header).toContain('Expires=Thu, 01 Jan 1970');
      expect((await me(res.body.accessToken).expect(401)).body.code).toBe('ERR-AUTH-01');
      expect((await logout(cookie(res)).expect(401)).body.code).toBe('ERR-AUTH-01');
      expect((await refresh(cookie(res)).expect(401)).body.code).toBe('ERR-AUTH-01');
    });

    it('revokes cached sessions, preserves an exception, and reloads invalidated snapshots', async () => {
      const user = await account();
      const removed = await login(user.email).expect(200);
      const kept = await login(user.email).expect(200);
      const removedId = rememberSession(removed).sid;
      const keptId = rememberSession(kept).sid;
      await me(removed.body.accessToken).expect(200);
      if (redis.status === 'ready') {
        expect(await redis.get('auth:session:' + removedId)).toBe(user.id);
        expect(await redis.ttl('auth:user:' + user.id)).toBeGreaterThan(0);
      }
      await revokeSessions(user.id, keptId);
      expect((await me(removed.body.accessToken).expect(401)).body.code).toBe('ERR-AUTH-01');
      await me(kept.body.accessToken).expect(200);
      await prisma.user.update({
        where: { id: user.id },
        data: { status: 'LOCKED', lockReason: 'Snapshot test' },
      });
      await invalidateUserSnapshot(user.id);
      expect((await me(kept.body.accessToken).expect(403)).body.code).toBe('ERR-AUTH-08');
    });
  });

  it('seeds two admins idempotently and preserves their passwords', async () => {
    const rollback = new Error('Roll back seed fixtures');
    const addresses = ['admin1@vcraft.local', 'admin2@vcraft.local'];
    vi.stubEnv('SEED_ADMIN_PASSWORD', 'testAdmin2026');
    try {
      await expect(
        prisma.$transaction(async (tx) => {
          const existing = await tx.user.findMany({
            where: { email: { in: addresses } },
            select: { id: true },
          });
          await seed(tx);
          const admins = () =>
            tx.user.findMany({
              where: { email: { in: addresses } },
              orderBy: { email: 'asc' },
              select: {
                id: true,
                email: true,
                passwordHash: true,
                adminNationalId: true,
                role: true,
              },
            });
          const first = await admins();
          expect(first.map((admin) => admin.email)).toEqual(addresses);
          expect(first.map((admin) => admin.adminNationalId)).toEqual([
            '001200000001',
            '001200000002',
          ]);
          expect(first.every((admin) => admin.role === 'ADMIN')).toBe(true);
          for (const admin of first) {
            if (!existing.some(({ id }) => id === admin.id)) {
              expect(bcrypt.getRounds(admin.passwordHash)).toBe(10);
              expect(await bcrypt.compare('testAdmin2026', admin.passwordHash)).toBe(true);
            }
          }
          vi.stubEnv('SEED_ADMIN_PASSWORD', 'different2026');
          await seed(tx);
          expect(await admins()).toEqual(first);
          throw rollback;
        }),
      ).rejects.toBe(rollback);
    } finally {
      vi.unstubAllEnvs();
    }
  });
});
