import { randomBytes, randomUUID } from 'node:crypto';
import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { redis } from '../../shared/redis/client';
import { addDays, bidClosesAt, vnDate } from '../../shared/time/vn';
import { transition } from './rfq.state';

const app = createApp();
const requestIds: string[] = [];
const userIds: string[] = [];
const batchIds: string[] = [];
const productIds: string[] = [];
let dbUp = false;
let buyer: { id: string; token: string };
let otherBuyer: { id: string; token: string };
let artisans: Array<{ id: string; token: string; showroomId: string }> = [];
let categoryId: string;

async function identity(role: Role, label: string) {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      passwordHash: 'unused',
      role,
      displayName: label,
      phone: '0912345678',
    },
  });
  userIds.push(user.id);
  let showroomId: string | undefined;
  if (role === 'ARTISAN') {
    const nationalId = randomUUID().replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
    await prisma.artisanProfile.create({
      data: {
        userId: user.id,
        status: 'APPROVED',
        ownerName: `${label} owner`,
        nationalId,
        activeNationalId: nationalId,
        phone: '0912345678',
        workshopAddress: 'Chàng Sơn, Thạch Thất, Hà Nội',
      },
    });
    showroomId = (
      await prisma.showroom.create({
        data: {
          ownerId: user.id,
          status: 'PUBLISHED',
          slug: `rfq08-${randomUUID().slice(0, 8)}`,
          name: `${label} showroom`,
          contactPhone: '0912345678',
        },
      })
    ).id;
  }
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
    ...(showroomId ? { showroomId } : {}),
  };
}

async function createScenario() {
  const deadline = addDays(vnDate(), 5);
  const quote = await prisma.quoteRequest.create({
    data: {
      buyerId: buyer.id,
      title: `RFQ-08 work ${randomUUID().slice(0, 8)}`,
      quantity: 500,
      description: 'Yêu cầu làm quạt giấy thủ công, chia phần việc cho hai xưởng.',
      bidDeadline: new Date(`${deadline}T00:00:00.000Z`),
      bidClosesAt: bidClosesAt(deadline),
      deliveryDeadline: new Date(`${addDays(deadline, 14)}T00:00:00.000Z`),
      postedAt: new Date(),
    },
  });
  requestIds.push(quote.id);
  const allotmentIds: string[] = [];
  await prisma.$transaction(async (tx) => {
    await transition(tx, {
      code: 'ST-01',
      entityType: 'QUOTE_REQUEST',
      entityId: quote.id,
      quoteRequestId: quote.id,
      actorId: buyer.id,
    });
    await transition(tx, {
      code: 'ST-02',
      entityType: 'QUOTE_REQUEST',
      entityId: quote.id,
      quoteRequestId: quote.id,
      actorId: buyer.id,
    });
    await transition(tx, {
      code: 'ST-03',
      entityType: 'QUOTE_REQUEST',
      entityId: quote.id,
      quoteRequestId: quote.id,
      actorId: artisans[0]!.id,
    });
    const bids = [];
    for (const [index, artisan] of artisans.entries()) {
      const bid = await tx.bid.create({
        data: {
          quoteRequestId: quote.id,
          artisanId: artisan.id,
          versions: {
            create: {
              versionNo: 1,
              unitPrice: 10_000 + index * 1_000,
              quantity: index === 0 ? 300 : 200,
              completionDate: new Date(`${addDays(deadline, 7)}T00:00:00.000Z`),
            },
          },
        },
      });
      bids.push(bid);
      await transition(tx, {
        code: 'ST-12',
        entityType: 'BID',
        entityId: bid.id,
        quoteRequestId: quote.id,
        actorId: artisan.id,
      });
    }
    await transition(tx, {
      code: 'ST-09',
      entityType: 'QUOTE_REQUEST',
      entityId: quote.id,
      quoteRequestId: quote.id,
      actorId: buyer.id,
    });
    await tx.quoteRequest.update({
      where: { id: quote.id },
      data: { acceptedAt: new Date(), bidCount: 2, allotmentCount: 2 },
    });
    for (const [index, bid] of bids.entries()) {
      await transition(tx, {
        code: 'ST-16',
        entityType: 'BID',
        entityId: bid.id,
        quoteRequestId: quote.id,
      });
      await tx.bid.update({ where: { id: bid.id }, data: { acceptedVersion: 1 } });
      const allotment = await tx.allotment.create({
        data: {
          quoteRequestId: quote.id,
          bidId: bid.id,
          artisanId: artisans[index]!.id,
          bidVersionNo: 1,
          quantity: index === 0 ? 300 : 200,
          unitPrice: 10_000 + index * 1_000,
          committedDate: new Date(`${addDays(deadline, 7)}T00:00:00.000Z`),
        },
      });
      allotmentIds.push(allotment.id);
      await transition(tx, {
        code: 'ST-19',
        entityType: 'ALLOTMENT',
        entityId: allotment.id,
        quoteRequestId: quote.id,
      });
    }
  });
  return { quoteId: quote.id, allotmentIds };
}

async function createBatch(artisanIndex: number) {
  const product = await prisma.product.create({
    data: {
      showroomId: artisans[artisanIndex]!.showroomId,
      categoryId,
      name: `RFQ-08 product ${randomUUID().slice(0, 6)}`,
      nameNormalized: `rfq-08 product ${randomUUID().slice(0, 6)}`,
      status: 'PUBLIC',
      publishedAt: new Date(),
    },
  });
  productIds.push(product.id);
  const batch = await prisma.batch.create({
    data: {
      code: `R08-${randomUUID().slice(0, 8)}`,
      productId: product.id,
      showroomId: artisans[artisanIndex]!.showroomId,
      quantity: 300,
      startDate: new Date(`${vnDate()}T00:00:00.000Z`),
      status: 'IN_PRODUCTION',
    },
  });
  batchIds.push(batch.id);
  return batch;
}

const auth = (token: string) => ({ Authorization: `Bearer ${token}` });

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;
  if (redis.status === 'wait' || redis.status === 'end') await redis.connect();
  const buyerIdentity = await identity('BUYER', 'RFQ-08 buyer');
  buyer = { id: buyerIdentity.id, token: buyerIdentity.token };
  const other = await identity('BUYER', 'RFQ-08 other buyer');
  otherBuyer = { id: other.id, token: other.token };
  artisans = [];
  for (let index = 0; index < 2; index += 1) {
    const artisan = await identity('ARTISAN', `RFQ-08 artisan ${index + 1}`);
    artisans.push({ id: artisan.id, token: artisan.token, showroomId: artisan.showroomId! });
  }
  categoryId = (
    await prisma.category.create({
      data: { name: `RFQ-08 ${randomUUID().slice(0, 8)}`, sortOrder: 9201, status: 'ACTIVE' },
    })
  ).id;
});

afterAll(async () => {
  try {
    if (dbUp) {
      await prisma.notification.deleteMany({ where: { recipientId: { in: userIds } } });
      await prisma.allotmentProgress.deleteMany({
        where: { allotment: { quoteRequestId: { in: requestIds } } },
      });
      await prisma.allotmentBatch.deleteMany({
        where: { allotment: { quoteRequestId: { in: requestIds } } },
      });
      await prisma.allotment.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.bidVersion.deleteMany({
        where: { bid: { quoteRequestId: { in: requestIds } } },
      });
      await prisma.bid.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      await prisma.batch.deleteMany({ where: { id: { in: batchIds } } });
      await prisma.product.deleteMany({ where: { id: { in: productIds } } });
      await prisma.session.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.showroom.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.artisanProfile.deleteMany({ where: { userId: { in: userIds } } });
      await prisma.category.deleteMany({ where: { id: categoryId } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

describe('TASK-RFQ-08 allotments', () => {
  it('serializes two starts, updates progress, and protects batches and handover', async ({
    skip,
  }) => {
    if (!dbUp) return skip('PostgreSQL is unavailable');
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const scenario = await createScenario();
      const [firstId, secondId] = scenario.allotmentIds;
      const guestDetailKey = `cache:rfq:guest:${scenario.quoteId}`;
      const guestListKey = `cache:rfq:guest:list:${randomUUID()}`;
      await redis.set(guestDetailKey, 'stale-detail', 'EX', 30);
      await redis.set(guestListKey, 'stale-list', 'EX', 30);
      const [first, second] = await Promise.all([
        request(app).post(`/api/v1/allotments/${firstId}/start`).set(auth(artisans[0]!.token)),
        request(app).post(`/api/v1/allotments/${secondId}/start`).set(auth(artisans[1]!.token)),
      ]);
      expect(first.status).toBe(200);
      expect(second.status).toBe(200);
      expect(
        await prisma.quoteRequest.findUniqueOrThrow({ where: { id: scenario.quoteId } }),
      ).toMatchObject({ status: 'IN_PRODUCTION' });
      expect(
        await prisma.statusHistory.count({
          where: { quoteRequestId: scenario.quoteId, transitionCode: 'ST-10' },
        }),
      ).toBe(1);
      expect(
        await prisma.notification.count({
          where: { quoteRequestId: scenario.quoteId, type: 'NTF_14' },
        }),
      ).toBe(1);
      expect(await redis.get(guestDetailKey)).toBeNull();
      expect(await redis.get(guestListKey)).toBeNull();
      const repeatedStart = await request(app)
        .post(`/api/v1/allotments/${firstId}/start`)
        .set(auth(artisans[0]!.token));
      expect(repeatedStart.status).toBe(409);
      expect(repeatedStart.body.code).toBe('ERR-RFQ-17');

      const tooLarge = await request(app)
        .post(`/api/v1/allotments/${firstId}/progress`)
        .set(auth(artisans[0]!.token))
        .send({ percent: 120 });
      expect(tooLarge.status).toBe(400);
      expect(tooLarge.body.code).toBe('ERR-RFQ-20');
      const progress = await request(app)
        .post(`/api/v1/allotments/${firstId}/progress`)
        .set(auth(artisans[0]!.token))
        .send({ percent: 60, note: 'Đã hoàn thành phần nan quạt.' });
      expect(progress.status).toBe(200);
      expect(progress.body).toMatchObject({
        status: 'IN_PRODUCTION',
        progressPercent: 60,
        progressUpdates: [expect.objectContaining({ percent: 60 })],
      });
      const laterProgress = await request(app)
        .post(`/api/v1/allotments/${firstId}/progress`)
        .set(auth(artisans[0]!.token))
        .send({ percent: 75, note: 'Đã hoàn thiện phần nan quạt.' });
      expect(laterProgress.status).toBe(200);
      expect(laterProgress.body.progressUpdates).toHaveLength(2);

      const ownBatch = await createBatch(0);
      const foreignBatch = await createBatch(1);
      const foreign = await request(app)
        .put(`/api/v1/allotments/${firstId}/batches/${foreignBatch.id}`)
        .set(auth(artisans[0]!.token));
      expect(foreign.status).toBe(400);
      expect(foreign.body.code).toBe('ERR-RFQ-19');
      const missingBatch = await request(app)
        .put(`/api/v1/allotments/${firstId}/batches/${randomUUID()}`)
        .set(auth(artisans[0]!.token));
      expect(missingBatch.status).toBe(404);
      expect(missingBatch.body.code).toBe('ERR-BATCH-09');
      const handoverWithoutBatch = await request(app)
        .post(`/api/v1/allotments/${firstId}/hand-over`)
        .set(auth(artisans[0]!.token))
        .send({});
      expect(handoverWithoutBatch.status).toBe(409);
      expect(handoverWithoutBatch.body.code).toBe('ERR-RFQ-18');
      await request(app)
        .put(`/api/v1/allotments/${firstId}/batches/${ownBatch.id}`)
        .set(auth(artisans[0]!.token))
        .expect(200);
      await request(app)
        .put(`/api/v1/allotments/${firstId}/batches/${ownBatch.id}`)
        .set(auth(artisans[0]!.token))
        .expect(200);
      expect(await prisma.allotmentBatch.count({ where: { allotmentId: firstId } })).toBe(1);
      const buyerView = await request(app)
        .get(`/api/v1/quote-requests/${scenario.quoteId}/allotments`)
        .set(auth(buyer.token));
      const buyerFirstAllotment = buyerView.body.items.find(
        (item: { id: string }) => item.id === firstId,
      );
      expect(buyerFirstAllotment.progressUpdates).toHaveLength(2);
      expect(buyerFirstAllotment.progressUpdates).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ percent: 60, note: 'Đã hoàn thành phần nan quạt.' }),
          expect.objectContaining({ percent: 75, note: 'Đã hoàn thiện phần nan quạt.' }),
        ]),
      );
      expect(buyerFirstAllotment.batches).toEqual([
        expect.objectContaining({ id: ownBatch.id, publicUrl: expect.any(String) }),
      ]);
      const earlyConfirm = await request(app)
        .post(`/api/v1/allotments/${firstId}/confirm-delivery`)
        .set(auth(buyer.token));
      expect(earlyConfirm.status).toBe(409);
      expect(earlyConfirm.body.code).toBe('ERR-RFQ-22');
      const handedOver = await request(app)
        .post(`/api/v1/allotments/${firstId}/hand-over`)
        .set(auth(artisans[0]!.token))
        .send({ handoverNote: 'Đã bàn giao cho đơn vị vận chuyển.' });
      expect(handedOver.status).toBe(200);
      expect(handedOver.body).toMatchObject({
        status: 'HANDED_OVER',
        progressPercent: 100,
        batches: [expect.objectContaining({ id: ownBatch.id })],
      });
      const lockedBatchChange = await request(app)
        .delete(`/api/v1/allotments/${firstId}/batches/${ownBatch.id}`)
        .set(auth(artisans[0]!.token));
      expect(lockedBatchChange.status).toBe(409);
      expect(lockedBatchChange.body.code).toBe('ERR-RFQ-21');
      const lockedProgressChange = await request(app)
        .post(`/api/v1/allotments/${firstId}/progress`)
        .set(auth(artisans[0]!.token))
        .send({ percent: 90 });
      expect(lockedProgressChange.status).toBe(409);
      expect(lockedProgressChange.body.code).toBe('ERR-RFQ-21');
      expect(
        await prisma.notification.count({
          where: { quoteRequestId: scenario.quoteId, type: 'NTF_12' },
        }),
      ).toBe(1);
    }
  }, 60_000);

  it('isolates artisan allotments and delivers a request only after every buyer confirmation', async ({
    skip,
  }) => {
    if (!dbUp) return skip('PostgreSQL is unavailable');
    for (let attempt = 0; attempt < 20; attempt += 1) {
      const scenario = await createScenario();
      const [firstId, secondId] = scenario.allotmentIds;
      const firstBatch = await createBatch(0);
      const secondBatch = await createBatch(1);
      await Promise.all([
        request(app)
          .post(`/api/v1/allotments/${firstId}/start`)
          .set(auth(artisans[0]!.token))
          .expect(200),
        request(app)
          .post(`/api/v1/allotments/${secondId}/start`)
          .set(auth(artisans[1]!.token))
          .expect(200),
      ]);
      await request(app)
        .put(`/api/v1/allotments/${firstId}/batches/${firstBatch.id}`)
        .set(auth(artisans[0]!.token))
        .expect(200);
      await request(app)
        .put(`/api/v1/allotments/${secondId}/batches/${secondBatch.id}`)
        .set(auth(artisans[1]!.token))
        .expect(200);
      await request(app)
        .post(`/api/v1/allotments/${firstId}/hand-over`)
        .set(auth(artisans[0]!.token))
        .send({})
        .expect(200);
      await request(app)
        .post(`/api/v1/allotments/${secondId}/hand-over`)
        .set(auth(artisans[1]!.token))
        .send({})
        .expect(200);

      const hidden = await request(app)
        .get(`/api/v1/allotments/${firstId}`)
        .set(auth(artisans[1]!.token));
      expect(hidden.status).toBe(404);
      expect(hidden.body.code).toBe('ERR-RFQ-15');
      const ownDetail = await request(app)
        .get(`/api/v1/allotments/${firstId}`)
        .set(auth(artisans[0]!.token));
      expect(ownDetail.body).toHaveProperty('buyerContact.email');
      const mine = await request(app)
        .get('/api/v1/me/allotments?page=1')
        .set(auth(artisans[0]!.token));
      expect(mine.body.items.map((item: { id: string }) => item.id)).toContain(firstId);
      const otherBuyerView = await request(app)
        .get(`/api/v1/quote-requests/${scenario.quoteId}/allotments`)
        .set(auth(otherBuyer.token));
      expect(otherBuyerView.status).toBe(404);

      const firstDelivered = await request(app)
        .post(`/api/v1/allotments/${firstId}/confirm-delivery`)
        .set(auth(buyer.token));
      expect(firstDelivered.status).toBe(200);
      expect(firstDelivered.body.status).toBe('DELIVERED');
      expect(
        await prisma.quoteRequest.findUniqueOrThrow({ where: { id: scenario.quoteId } }),
      ).toMatchObject({ status: 'IN_PRODUCTION' });
      expect(
        (
          await request(app)
            .post(`/api/v1/allotments/${firstId}/confirm-delivery`)
            .set(auth(buyer.token))
        ).body.code,
      ).toBe('ERR-RFQ-17');
      expect(
        await prisma.notification.count({
          where: { quoteRequestId: scenario.quoteId, type: 'NTF_13' },
        }),
      ).toBe(1);

      const deliveredGuestDetailKey = `cache:rfq:guest:${scenario.quoteId}`;
      const deliveredGuestListKey = `cache:rfq:guest:list:${randomUUID()}`;
      await redis.set(deliveredGuestDetailKey, 'stale-detail', 'EX', 30);
      await redis.set(deliveredGuestListKey, 'stale-list', 'EX', 30);
      const simultaneousLastConfirmations = await Promise.all([
        request(app).post(`/api/v1/allotments/${secondId}/confirm-delivery`).set(auth(buyer.token)),
        request(app).post(`/api/v1/allotments/${secondId}/confirm-delivery`).set(auth(buyer.token)),
      ]);
      expect(simultaneousLastConfirmations.map(({ status }) => status).sort()).toEqual([200, 409]);
      expect(simultaneousLastConfirmations.find(({ status }) => status === 409)?.body.code).toBe(
        'ERR-RFQ-17',
      );
      expect(await redis.get(deliveredGuestDetailKey)).toBeNull();
      expect(await redis.get(deliveredGuestListKey)).toBeNull();
      expect(
        await prisma.quoteRequest.findUniqueOrThrow({ where: { id: scenario.quoteId } }),
      ).toMatchObject({ status: 'DELIVERED' });
      expect(
        await prisma.statusHistory.count({
          where: { quoteRequestId: scenario.quoteId, transitionCode: 'ST-11' },
        }),
      ).toBe(1);
      expect(
        await prisma.notification.count({
          where: { quoteRequestId: scenario.quoteId, type: 'NTF_13' },
        }),
      ).toBe(2);
      expect(
        await prisma.notification.count({
          where: { quoteRequestId: scenario.quoteId, type: 'NTF_15' },
        }),
      ).toBe(1);
      const buyerAllotments = await request(app)
        .get(`/api/v1/quote-requests/${scenario.quoteId}/allotments`)
        .set(auth(buyer.token));
      expect(buyerAllotments.body.items).toHaveLength(2);
      expect(JSON.stringify(buyerAllotments.body.items)).not.toContain('buyerContact');
    }
  }, 60_000);
});
