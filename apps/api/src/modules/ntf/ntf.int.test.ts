import { randomBytes, randomUUID } from 'node:crypto';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { redis } from '../../shared/redis/client';

const app = createApp();
const path = '/api/v1/me/notifications';
const buyerId = randomUUID();
const artisanId = randomUUID();
const buyerIds = Array.from({ length: 21 }, () => randomUUID()).sort();
// The last two rows share a timestamp across the page boundary.
const orderedBuyerIds = [...buyerIds.slice(0, 19), buyerIds[20]!, buyerIds[19]!];
const artisanNotificationId = randomUUID();
let buyerToken: string;
let artisanToken: string;
let dbUp = false;

async function createSession(id: string, role: 'BUYER' | 'ARTISAN') {
  const sessionId = randomUUID();
  await prisma.user.create({
    data: {
      id,
      email: `ntf-${id}@example.test`,
      displayName: role,
      role,
      passwordHash: 'unused',
      sessions: {
        create: {
          id: sessionId,
          tokenHash: randomBytes(32).toString('hex'),
          expiresAt: new Date(Date.now() + 3_600_000),
        },
      },
      ...(role === 'ARTISAN' && {
        artisanProfile: {
          create: {
            status: 'PENDING',
            ownerName: 'Test artisan',
            nationalId: '123456789012',
            phone: '0123456789',
            workshopAddress: 'Test workshop',
          },
        },
      }),
    },
  });
  return jwt.sign({ sub: id, sid: sessionId, role }, env.JWT_ACCESS_SECRET, { algorithm: 'HS256' });
}

describe('notification endpoints', () => {
  beforeAll(async () => {
    dbUp = await prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    );
    if (!dbUp) return;
    buyerToken = await createSession(buyerId, 'BUYER');
    artisanToken = await createSession(artisanId, 'ARTISAN');
    const newest = Date.UTC(2026, 1, 3);
    await prisma.notification.createMany({
      data: buyerIds.map((id, index) => ({
        id,
        recipientId: buyerId,
        type: 'NTF_01',
        summary: 'Buyer notification',
        createdAt: new Date(newest - Math.min(index, 19) * 1000),
        readAt: index < 3 ? null : new Date(newest),
      })),
    });
    await prisma.notification.createMany({
      data: [artisanNotificationId, randomUUID(), randomUUID()].map((id) => ({
        id,
        recipientId: artisanId,
        type: 'NTF_06',
        summary: 'Bid selected',
      })),
    });
  });

  beforeEach(({ skip }) => {
    if (!dbUp) skip('PostgreSQL is unavailable');
  });

  afterAll(async () => {
    try {
      if (dbUp) await prisma.user.deleteMany({ where: { id: { in: [buyerId, artisanId] } } });
    } finally {
      await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
    }
  });

  it('requires authentication on all three routes', async () => {
    await request(app).get(path).expect(401);
    await request(app).get(`${path}/unread-count`).expect(401);
    await request(app).post(`${path}/${buyerIds[0]}/read`).expect(401);
  });

  it.each([
    ['', 1, 21, orderedBuyerIds.slice(0, 20)],
    ['?unreadOnly=false', 1, 21, orderedBuyerIds.slice(0, 20)],
    ['?unreadOnly=abc', 1, 21, orderedBuyerIds.slice(0, 20)],
    ['?unreadOnly=true', 1, 3, orderedBuyerIds.slice(0, 3)],
    ['?page=2', 2, 21, orderedBuyerIds.slice(20)],
    ['?page=0', 1, 21, orderedBuyerIds.slice(0, 20)],
  ] as const)(
    'lists only the buyer’s notifications in order for query "%s"',
    async (query, page, total, ids) => {
      const res = await request(app)
        .get(path + query)
        .auth(buyerToken, { type: 'bearer' })
        .expect(200);
      expect(res.body.meta).toEqual({ page, pageSize: 20, total });
      expect(res.body.items.map(({ id }: { id: string }) => id)).toEqual(ids);
    },
  );

  it('lets a pending artisan list, count three unread, and mark one read idempotently', async () => {
    const auth = { type: 'bearer' } as const;
    const list = await request(app).get(path).auth(artisanToken, auth).expect(200);
    expect(list.body.items).toHaveLength(3);
    expect(list.body.items).toContainEqual(
      expect.objectContaining({ id: artisanNotificationId, readAt: null }),
    );
    const count = () => request(app).get(`${path}/unread-count`).auth(artisanToken, auth);
    await count().expect(200, { count: 3 });

    const markRead = () =>
      request(app).post(`${path}/${artisanNotificationId}/read`).auth(artisanToken, auth);
    const first = await markRead().expect(200);
    expect(first.body).toMatchObject({ id: artisanNotificationId, readAt: expect.any(String) });
    expect(new Date(first.body.readAt).toISOString()).toBe(first.body.readAt);
    await count().expect(200, { count: 2 });
    await markRead().expect(200, first.body);
    await count().expect(200, { count: 2 });
  });

  it('returns the same not-found response for a foreign or missing notification', async () => {
    const markRead = (id: string) =>
      request(app).post(`${path}/${id}/read`).auth(artisanToken, { type: 'bearer' });
    const foreign = await markRead(buyerIds[0]!).expect(404);
    expect(foreign.body.code).toBe('ERR-NTF-01');
    await markRead(randomUUID()).expect(404, foreign.body);
    const untouched = await prisma.notification.findUniqueOrThrow({ where: { id: buyerIds[0] } });
    expect(untouched.readAt).toBeNull();
  });

  it('returns ERR-NTF-01 for a malformed notification id', async () => {
    const res = await request(app)
      .post(`${path}/not-a-uuid/read`)
      .auth(buyerToken, { type: 'bearer' })
      .expect(404);
    expect(res.body.code).toBe('ERR-NTF-01');
  });
});
