import { randomBytes, randomUUID } from 'node:crypto';
import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { redis } from '../../shared/redis/client';
import { addDays, vnDate } from '../../shared/time/vn';

const app = createApp();
let dbUp = false;
let buyerId: string;
let otherBuyerId: string;
let artisanId: string;
let secondArtisanId: string;
let thirdArtisanId: string;
let buyerToken: string;
let otherBuyerToken: string;
let artisanToken: string;
let categoryId: string;
const requestIds: string[] = [];

async function identity(role: Role, label: string) {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      passwordHash: 'unused',
      role,
      displayName: label,
    },
  });
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash: randomBytes(32).toString('hex'),
      expiresAt: new Date(Date.now() + 3_600_000),
    },
  });
  return {
    id: user.id,
    token: jwt.sign({ sub: user.id, sid: session.id, role }, env.JWT_ACCESS_SECRET, {
      algorithm: 'HS256',
      expiresIn: '15m',
    }),
  };
}

async function createAndPublish() {
  const deadline = addDays(vnDate(), 5);
  const draft = await request(app)
    .post('/api/v1/quote-requests')
    .set('Authorization', `Bearer ${buyerToken}`)
    .send({
      title: `Yêu cầu hủy ${randomUUID().slice(0, 8)}`,
      categoryId,
      quantity: 500,
      description: 'Mô tả yêu cầu dài đủ để đăng lên sàn báo giá.',
      bidDeadline: deadline,
      deliveryDeadline: addDays(deadline, 5),
    });
  expect(draft.status).toBe(201);
  requestIds.push(draft.body.id);
  const published = await request(app)
    .post(`/api/v1/quote-requests/${draft.body.id}/publish`)
    .set('Authorization', `Bearer ${buyerToken}`);
  expect(published.status).toBe(200);
  return published.body;
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;
  const buyer = await identity('BUYER', 'RFQ05 buyer');
  const otherBuyer = await identity('BUYER', 'RFQ05 other buyer');
  const artisan = await identity('ARTISAN', 'RFQ05 artisan');
  const secondArtisan = await identity('ARTISAN', 'RFQ05 second artisan');
  const thirdArtisan = await identity('ARTISAN', 'RFQ05 third artisan');
  buyerId = buyer.id;
  buyerToken = buyer.token;
  otherBuyerId = otherBuyer.id;
  otherBuyerToken = otherBuyer.token;
  artisanId = artisan.id;
  artisanToken = artisan.token;
  secondArtisanId = secondArtisan.id;
  thirdArtisanId = thirdArtisan.id;
  categoryId = (
    await prisma.category.create({
      data: {
        name: `RFQ05 category ${randomUUID().slice(0, 8)}`,
        sortOrder: 9201,
        status: 'ACTIVE',
      },
    })
  ).id;
});

beforeEach(({ skip }) => {
  if (!dbUp) return skip('PostgreSQL is unavailable');
});

afterAll(async () => {
  try {
    if (dbUp) {
      await prisma.notification.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.statusHistory.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.bid.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      await prisma.category.deleteMany({ where: { id: categoryId } });
      await prisma.user.deleteMany({
        where: {
          id: { in: [buyerId, otherBuyerId, artisanId, secondArtisanId, thirdArtisanId] },
        },
      });
    }
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

describe('TASK-RFQ-05 API integration', () => {
  it('cancels SENT once and rejects repeated or other-Buyer cancellation', async () => {
    const rfq = await createAndPublish();
    const path = `/api/v1/quote-requests/${rfq.id}/cancel`;
    const first = await request(app)
      .post(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ reason: 'Không còn nhu cầu' });
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      status: 'CANCELLED',
      cancelledBy: 'BUYER',
      cancelReason: 'Không còn nhu cầu',
    });
    expect(first.body.bidCount).toBe(0);

    const repeated = await request(app)
      .post(path)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({});
    expect(repeated.status).toBe(409);
    expect(repeated.body.code).toBe('ERR-RFQ-09');

    const other = await request(app)
      .post(path)
      .set('Authorization', `Bearer ${otherBuyerToken}`)
      .send({});
    expect(other.status).toBe(404);
    expect(other.body.code).toBe('ERR-RFQ-15');

    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: rfq.id, transitionCode: 'ST-04' },
      }),
    ).toBe(1);
  });

  it('cancels BIDDING, voids Submitted bids and notifies submitted and withdrawn artisans once', async () => {
    const rfq = await createAndPublish();
    await prisma.quoteRequest.update({
      where: { id: rfq.id },
      data: { status: 'BIDDING', bidCount: 2 },
    });
    const submittedOne = await prisma.bid.create({
      data: { quoteRequestId: rfq.id, artisanId, status: 'SUBMITTED', currentVersion: 1 },
    });
    const submittedTwo = await prisma.bid.create({
      data: {
        quoteRequestId: rfq.id,
        artisanId: secondArtisanId,
        status: 'SUBMITTED',
        currentVersion: 1,
      },
    });
    const withdrawn = await prisma.bid.create({
      data: {
        quoteRequestId: rfq.id,
        artisanId: thirdArtisanId,
        status: 'WITHDRAWN',
        currentVersion: 1,
      },
    });

    const response = await request(app)
      .post(`/api/v1/quote-requests/${rfq.id}/cancel`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ reason: 'Hủy theo kế hoạch' });
    expect(response.status).toBe(200);
    expect(response.body.status).toBe('CANCELLED');

    expect(await prisma.bid.findUniqueOrThrow({ where: { id: submittedOne.id } })).toMatchObject({
      status: 'VOID',
    });
    expect(await prisma.bid.findUniqueOrThrow({ where: { id: submittedTwo.id } })).toMatchObject({
      status: 'VOID',
    });
    expect(await prisma.bid.findUniqueOrThrow({ where: { id: withdrawn.id } })).toMatchObject({
      status: 'WITHDRAWN',
    });
    expect(await prisma.quoteRequest.findUniqueOrThrow({ where: { id: rfq.id } })).toMatchObject({
      bidCount: 2,
    });
    expect(
      await prisma.notification.findMany({
        where: { quoteRequestId: rfq.id, type: 'NTF_08' },
      }),
    ).toHaveLength(3);
  });

  it('rejects Accepted and expired requests and rejects invalid cancellation reason', async () => {
    const accepted = await createAndPublish();
    await prisma.quoteRequest.update({
      where: { id: accepted.id },
      data: { status: 'ACCEPTED' },
    });
    const acceptedResponse = await request(app)
      .post(`/api/v1/quote-requests/${accepted.id}/cancel`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({});
    expect(acceptedResponse.status).toBe(409);
    expect(acceptedResponse.body.code).toBe('ERR-RFQ-07');

    const expired = await createAndPublish();
    await prisma.quoteRequest.update({
      where: { id: expired.id },
      data: { status: 'EXPIRED' },
    });
    const expiredResponse = await request(app)
      .post(`/api/v1/quote-requests/${expired.id}/cancel`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({});
    expect(expiredResponse.status).toBe(409);
    expect(expiredResponse.body.code).toBe('ERR-RFQ-08');

    const sent = await createAndPublish();
    const invalid = await request(app)
      .post(`/api/v1/quote-requests/${sent.id}/cancel`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ reason: 'x'.repeat(501) });
    expect(invalid.status).toBe(400);
    expect(invalid.body.code).toBe('ERR-RFQ-01');
  });

  it('lists only the current Buyer and includes Draft and Admin-cancelled records', async () => {
    const draft = await request(app)
      .post('/api/v1/quote-requests')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ title: 'Bản nháp mục danh sách' });
    expect(draft.status).toBe(201);
    requestIds.push(draft.body.id);

    const adminCancelled = await createAndPublish();
    await prisma.quoteRequest.update({
      where: { id: adminCancelled.id },
      data: {
        status: 'CANCELLED',
        cancelledBy: 'ADMIN',
        cancelReason: 'Vi phạm quy định',
      },
    });

    const otherDraft = await request(app)
      .post('/api/v1/quote-requests')
      .set('Authorization', `Bearer ${otherBuyerToken}`)
      .send({ title: 'Nháp của Buyer khác' });
    expect(otherDraft.status).toBe(201);
    requestIds.push(otherDraft.body.id);

    const list = await request(app)
      .get('/api/v1/me/quote-requests')
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(list.status).toBe(200);
    expect(list.body.items.map((item: { id: string }) => item.id)).not.toContain(otherDraft.body.id);
    expect(list.body.items.some((item: { id: string }) => item.id === draft.body.id)).toBe(true);
    expect(
      list.body.items.find((item: { id: string }) => item.id === adminCancelled.id),
    ).toMatchObject({
      status: 'CANCELLED',
      cancelledBy: 'ADMIN',
      cancelReason: 'Vi phạm quy định',
    });

    const filtered = await request(app)
      .get('/api/v1/me/quote-requests?status=DRAFT&page=1')
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(filtered.status).toBe(200);
    expect(filtered.body.items.every((item: { status: string }) => item.status === 'DRAFT')).toBe(
      true,
    );
  });

  it('serializes concurrent cancellation and creates no duplicate history or NTF-08', async () => {
    const rfq = await createAndPublish();
    await prisma.quoteRequest.update({
      where: { id: rfq.id },
      data: { status: 'BIDDING', bidCount: 1 },
    });
    await prisma.bid.create({
      data: { quoteRequestId: rfq.id, artisanId, status: 'SUBMITTED', currentVersion: 1 },
    });

    const path = `/api/v1/quote-requests/${rfq.id}/cancel`;
    const responses = await Promise.all([
      request(app).post(path).set('Authorization', `Bearer ${buyerToken}`).send({}),
      request(app).post(path).set('Authorization', `Bearer ${buyerToken}`).send({}),
    ]);
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);

    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: rfq.id, transitionCode: { in: ['ST-04', 'ST-05'] } },
      }),
    ).toBe(1);
    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: rfq.id, transitionCode: 'ST-18' },
      }),
    ).toBe(1);
    expect(
      await prisma.notification.count({
        where: { quoteRequestId: rfq.id, recipientId: artisanId, type: 'NTF_08' },
      }),
    ).toBe(1);
  });

  it('filters all 8 statuses and sorts owner list by updatedAt descending with 20-row pages', async () => {
    const statuses = [
      'DRAFT',
      'SENT',
      'BIDDING',
      'ACCEPTED',
      'IN_PRODUCTION',
      'DELIVERED',
      'CANCELLED',
      'EXPIRED',
    ] as const;
    const ids: string[] = [];
    for (const [index, status] of statuses.entries()) {
      const row = await prisma.quoteRequest.create({
        data: {
          buyerId,
          title: `RFQ05 owner status ${status}`,
          categoryId,
          quantity: 100,
          status,
          bidCount: status === 'SENT' ? 0 : status === 'DRAFT' ? 0 : 1,
          bidDeadline: new Date('2026-12-01T00:00:00.000Z'),
          updatedAt: new Date(Date.UTC(2026, 10, 21, 10, index)),
        },
      });
      ids.push(row.id);
      requestIds.push(row.id);
    }

    for (const status of statuses) {
      const response = await request(app)
        .get(`/api/v1/me/quote-requests?status=${status}`)
        .set('Authorization', `Bearer ${buyerToken}`);
      expect(response.status).toBe(200);
      expect(response.body.items.every((item: { status: string }) => item.status === status)).toBe(
        true,
      );
    }

    const firstPage = await request(app)
      .get('/api/v1/me/quote-requests?page=1')
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(firstPage.status).toBe(200);
    expect(firstPage.body.meta.pageSize).toBe(20);
    expect(firstPage.body.items.length).toBeLessThanOrEqual(20);
    const timestamps = firstPage.body.items.map(
      (item: { updatedAt: string }) => new Date(item.updatedAt).getTime(),
    );
    expect(timestamps).toEqual([...timestamps].sort((a, b) => b - a));
  });

  it('forbids roles other than Buyer from owner list and cancellation', async () => {
    const rfq = await createAndPublish();
    const list = await request(app)
      .get('/api/v1/me/quote-requests')
      .set('Authorization', `Bearer ${artisanToken}`);
    expect(list.status).toBe(403);

    const cancel = await request(app)
      .post(`/api/v1/quote-requests/${rfq.id}/cancel`)
      .set('Authorization', `Bearer ${artisanToken}`)
      .send({});
    expect(cancel.status).toBe(403);
  });
});
