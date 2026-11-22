// Claim JWT sai dạng phải trả 401 ERR-AUTH-01 trước khi chạm DB (review PR #2), để web thử refresh.
import express from 'express';
import { randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, afterEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env';
import { prisma } from '../db/prisma';
import { errorHandler } from '../http/errorHandler';
import { redis } from '../redis/client';
import { authenticate } from './authenticate';
import { isLocallyRevoked } from './session-cache';
import { authRouter } from '../../modules/auth/auth.routes';
import { revokeSessions } from '../../modules/auth';

const app = express();
app.use('/api/v1', authRouter);
app.get('/private', authenticate('getMe'), (_req, res) => {
  res.json({ ok: true });
});
app.use(errorHandler);
afterEach(() => vi.restoreAllMocks());

afterAll(async () => {
  await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
});

const sign = (payload: object) => jwt.sign(payload, env.JWT_ACCESS_SECRET, { algorithm: 'HS256' });

describe('authenticate', () => {
  it.each([
    ['thiếu sid', { sub: '3f2b8c1e-4d5a-4e6f-8a9b-0c1d2e3f4a5b', role: 'BUYER' }],
    [
      'sid không phải UUID',
      { sub: '3f2b8c1e-4d5a-4e6f-8a9b-0c1d2e3f4a5b', sid: 'x', role: 'BUYER' },
    ],
    [
      'role lạ',
      {
        sub: '3f2b8c1e-4d5a-4e6f-8a9b-0c1d2e3f4a5b',
        sid: '3f2b8c1e-4d5a-4e6f-8a9b-0c1d2e3f4a5c',
        role: 'ROOT',
      },
    ],
  ])('%s → 401 ERR-AUTH-01', async (_name, payload) => {
    const res = await request(app)
      .get('/private')
      .set('Authorization', `Bearer ${sign(payload)}`);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('ERR-AUTH-01');
  });
});

function fixture() {
  const id = randomUUID();
  const userId = randomUUID();
  const now = new Date();
  const session = {
    id,
    userId,
    expiresAt: new Date(Date.now() + 604800000),
    lastUsedAt: now,
    createdAt: now,
    ipAddress: null,
    userAgent: null,
    tokenHash: 'a'.repeat(64),
  };
  const snapshot = {
    role: 'BUYER' as const,
    status: 'ACTIVE' as const,
    lockReason: null,
    showroomId: null,
    profileStatus: null,
    mustChangePassword: false,
  };
  const token = jwt.sign({ sub: userId, sid: id, role: 'BUYER' }, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    expiresIn: 900,
  });
  const keys = new Map([
    ['auth:session:' + id, userId],
    ['auth:user:' + userId, JSON.stringify(snapshot)],
  ]);
  vi.spyOn(redis, 'get').mockImplementation(async (key) => keys.get(String(key)) ?? null);
  const dbSession = vi.spyOn(prisma.session, 'findUnique').mockResolvedValue(session);
  const dbUser = vi.spyOn(prisma.user, 'findUnique');
  const getPrivate = () => request(app).get('/private').auth(token, { type: 'bearer' });
  return { session, snapshot, keys, dbUser, dbSession, getPrivate };
}

describe('session and snapshot cache', () => {
  it('accepts matching hits without reading PostgreSQL and rejects an owner mismatch', async () => {
    const { session, keys, dbUser, dbSession, getPrivate } = fixture();
    await getPrivate().expect(200);
    keys.set('auth:session:' + session.id, randomUUID());
    expect((await getPrivate().expect(401)).body.code).toBe('ERR-AUTH-01');
    expect(dbUser).not.toHaveBeenCalled();
    expect(dbSession).not.toHaveBeenCalled();
  });

  it('serves a valid database session even when Redis reads and writes throw', async () => {
    const { session, snapshot, dbUser, getPrivate } = fixture();
    vi.mocked(redis.get).mockRejectedValue(new Error('Redis offline'));
    const set = vi.spyOn(redis, 'set').mockRejectedValue(new Error('Redis offline'));
    const user = {
      ...snapshot,
      id: session.userId,
      artisanProfile: null,
      showroom: null,
      phone: null,
      email: 'buyer@example.test',
      displayName: 'Buyer',
      passwordHash: '',
      lockedAt: null,
      lockedById: null,
      adminNationalId: null,
      createdAt: new Date(),
      updatedAt: new Date(),
    };
    dbUser.mockResolvedValue(user);
    await getPrivate().expect(200);
    expect(set).toHaveBeenCalledWith(
      'auth:session:' + session.id,
      session.userId,
      'EX',
      expect.any(Number),
    );
    expect(set).toHaveBeenCalledWith('auth:user:' + session.userId, expect.any(String), 'EX', 60);
  });

  it('rejects a live JWT immediately after logout even if Redis DEL failed and the stale key survives', async () => {
    const { session, keys, dbSession, getPrivate } = fixture();
    await getPrivate().expect(200);
    const remove = vi.spyOn(prisma.session, 'delete').mockResolvedValue(session);
    const del = vi.spyOn(redis, 'del').mockRejectedValue(new Error('Redis offline during logout'));
    await request(app).post('/api/v1/auth/logout').set('Cookie', 'vc_rt=fixture').expect(204);
    expect(remove).toHaveBeenCalledOnce();
    expect(del).toHaveBeenCalledWith('auth:session:' + session.id);
    expect(remove.mock.invocationCallOrder[0]).toBeLessThan(del.mock.invocationCallOrder[0]!);
    expect(keys.get('auth:session:' + session.id)).toBe(session.userId);
    dbSession.mockResolvedValue(null);
    expect((await getPrivate().expect(401)).body.code).toBe('ERR-AUTH-01');
    keys.delete('auth:session:' + session.id);
    expect((await getPrivate().expect(401)).body.code).toBe('ERR-AUTH-01');
    keys.set('auth:session:' + session.id, session.userId);
    expect((await getPrivate().expect(401)).body.code).toBe('ERR-AUTH-01');
    vi.spyOn(Date, 'now').mockReturnValue(Date.now() + 900_000);
    expect(isLocallyRevoked(session.id)).toBe(false);
  });

  it('evicts a cached session and snapshot when revoking sessions', async () => {
    const { session, keys, dbSession, getPrivate } = fixture();
    await getPrivate().expect(200);
    vi.spyOn(prisma, '$transaction').mockResolvedValue([session.id]);
    const del = vi.spyOn(redis, 'del').mockImplementation(async (...args) => {
      for (const key of args) keys.delete(String(key));
      return args.length;
    });
    await revokeSessions(session.userId);
    expect(del).toHaveBeenCalledWith('auth:session:' + session.id, 'auth:user:' + session.userId);
    dbSession.mockResolvedValue(null);
    expect((await getPrivate().expect(401)).body.code).toBe('ERR-AUTH-01');
  });
});
