import { randomBytes, randomUUID } from 'node:crypto';
import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { redis } from '../../shared/redis/client';
import { addDays, vnDate } from '../../shared/time/vn';

const app = createApp();
let dbUp = false;
let buyerId: string;
let artisanId: string;
let secondArtisanId: string;
let thirdArtisanId: string;
let listBuyerId: string;
let buyerToken: string;
let otherBuyerToken: string;
let artisanToken: string;
let adminToken: string;
let listBuyerToken: string;
let categoryId: string;
const requestIds: string[] = [];
const userIds: string[] = [];

async function identity(role: Role, label: string) {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      passwordHash: 'unused',
      role,
      displayName: label,
    },
  });
  userIds.push(user.id);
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
  const admin = await identity('ADMIN', 'RFQ05 admin');
  const listBuyer = await identity('BUYER', 'RFQ05 pagination buyer');
  buyerId = buyer.id;
  buyerToken = buyer.token;
  otherBuyerToken = otherBuyer.token;
  artisanId = artisan.id;
  artisanToken = artisan.token;
  secondArtisanId = secondArtisan.id;
  thirdArtisanId = thirdArtisan.id;
  adminToken = admin.token;
  listBuyerId = listBuyer.id;
  listBuyerToken = listBuyer.token;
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
      await prisma.bid.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      // StatusHistory is append-only. Deleting its QuoteRequest parent is the only supported
      // fixture cleanup path; the production trigger explicitly permits this cascade.
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      await prisma.category.deleteMany({ where: { id: categoryId } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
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

    const cancellationHistory = await prisma.statusHistory.findMany({
      where: { quoteRequestId: rfq.id, transitionCode: { in: ['ST-05', 'ST-18'] } },
      orderBy: [{ transitionCode: 'asc' }, { entityId: 'asc' }],
    });
    expect(cancellationHistory).toHaveLength(3);
    expect(cancellationHistory.filter(({ transitionCode }) => transitionCode === 'ST-05')).toEqual([
      expect.objectContaining({
        entityId: rfq.id,
        actorId: buyerId,
        fromStatus: 'BIDDING',
        toStatus: 'CANCELLED',
      }),
    ]);
    expect(cancellationHistory.filter(({ transitionCode }) => transitionCode === 'ST-18')).toEqual(
      expect.arrayContaining([
        expect.objectContaining({
          entityId: submittedOne.id,
          actorId: null,
          fromStatus: 'SUBMITTED',
          toStatus: 'VOID',
        }),
        expect.objectContaining({
          entityId: submittedTwo.id,
          actorId: null,
          fromStatus: 'SUBMITTED',
          toStatus: 'VOID',
        }),
      ]),
    );

    const notifications = await prisma.notification.findMany({
      where: { quoteRequestId: rfq.id, type: 'NTF_08' },
      select: { recipientId: true },
      orderBy: { recipientId: 'asc' },
    });
    expect(notifications.map(({ recipientId }) => recipientId)).toEqual(
      [artisanId, secondArtisanId, thirdArtisanId].sort(),
    );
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

  it('returns the documented validation and invalid-state errors', async () => {
    const draft = await request(app)
      .post('/api/v1/quote-requests')
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({ title: 'Draft cannot be cancelled' });
    expect(draft.status).toBe(201);
    requestIds.push(draft.body.id);

    const cancelDraft = await request(app)
      .post(`/api/v1/quote-requests/${draft.body.id}/cancel`)
      .set('Authorization', `Bearer ${buyerToken}`)
      .send({});
    expect(cancelDraft.status).toBe(409);
    expect(cancelDraft.body.code).toBe('ERR-RFQ-06');
    expect(cancelDraft.body.details).toEqual({ currentStatus: 'DRAFT' });
    expect(
      await prisma.quoteRequest.findUniqueOrThrow({ where: { id: draft.body.id } }),
    ).toMatchObject({
      status: 'DRAFT',
      cancelledAt: null,
    });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: draft.body.id } })).toBe(1);

    const invalidList = await request(app)
      .get('/api/v1/me/quote-requests?status=INVALID&page=0')
      .set('Authorization', `Bearer ${buyerToken}`);
    expect(invalidList.status).toBe(200);
    expect(invalidList.body.meta.page).toBe(1);
  });

  it('rolls back every cancellation side effect when notification insertion fails', async () => {
    const rfq = await createAndPublish();
    await prisma.quoteRequest.update({
      where: { id: rfq.id },
      data: { status: 'BIDDING', bidCount: 1 },
    });
    const bid = await prisma.bid.create({
      data: { quoteRequestId: rfq.id, artisanId, status: 'SUBMITTED', currentVersion: 1 },
    });
    const historyBefore = await prisma.statusHistory.count({
      where: { quoteRequestId: rfq.id },
    });
    const notificationsBefore = await prisma.notification.count({
      where: { quoteRequestId: rfq.id },
    });

    const suffix = rfq.id.replaceAll('-', '');
    const functionName = `vcraft_test_fail_ntf_${suffix}`;
    const triggerName = `vcraft_test_fail_ntf_${suffix}`;
    await prisma.$executeRawUnsafe(`
      CREATE FUNCTION "${functionName}"() RETURNS trigger AS $$
      BEGIN
        IF NEW."quoteRequestId" = '${rfq.id}'::uuid AND NEW.type = 'NTF_08' THEN
          RAISE EXCEPTION 'forced RFQ-05 notification failure';
        END IF;
        RETURN NEW;
      END;
      $$ LANGUAGE plpgsql
    `);
    await prisma.$executeRawUnsafe(`
      CREATE TRIGGER "${triggerName}"
      BEFORE INSERT ON "Notification"
      FOR EACH ROW EXECUTE FUNCTION "${functionName}"()
    `);

    const consoleError = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    try {
      const response = await request(app)
        .post(`/api/v1/quote-requests/${rfq.id}/cancel`)
        .set('Authorization', `Bearer ${buyerToken}`)
        .send({ reason: 'This transaction must roll back' });
      expect(response.status).toBe(500);
      expect(response.body.code).toBe('ERR-SYS-03');
    } finally {
      consoleError.mockRestore();
      await prisma.$executeRawUnsafe(`DROP TRIGGER IF EXISTS "${triggerName}" ON "Notification"`);
      await prisma.$executeRawUnsafe(`DROP FUNCTION IF EXISTS "${functionName}"()`);
    }

    expect(await prisma.quoteRequest.findUniqueOrThrow({ where: { id: rfq.id } })).toMatchObject({
      status: 'BIDDING',
      cancelledBy: null,
      cancelReason: null,
      cancelledAt: null,
      bidCount: 1,
    });
    expect(await prisma.bid.findUniqueOrThrow({ where: { id: bid.id } })).toMatchObject({
      status: 'SUBMITTED',
    });
    expect(await prisma.statusHistory.count({ where: { quoteRequestId: rfq.id } })).toBe(
      historyBefore,
    );
    expect(await prisma.notification.count({ where: { quoteRequestId: rfq.id } })).toBe(
      notificationsBefore,
    );
    expect(
      await prisma.statusHistory.count({
        where: { quoteRequestId: rfq.id, transitionCode: { in: ['ST-05', 'ST-18'] } },
      }),
    ).toBe(0);
    expect(
      await prisma.notification.count({ where: { quoteRequestId: rfq.id, type: 'NTF_08' } }),
    ).toBe(0);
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
    expect(list.body.items.map((item: { id: string }) => item.id)).not.toContain(
      otherDraft.body.id,
    );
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

  it('serializes concurrent cancellation in 20 real PostgreSQL races without duplicate effects', async () => {
    const rfqs: Array<{ id: string }> = [];
    for (let index = 0; index < 20; index++) {
      const rfq = await createAndPublish();
      await prisma.quoteRequest.update({
        where: { id: rfq.id },
        data: { status: 'BIDDING', bidCount: 1 },
      });
      await prisma.bid.create({
        data: { quoteRequestId: rfq.id, artisanId, status: 'SUBMITTED', currentVersion: 1 },
      });
      rfqs.push(rfq);
    }

    const responsePairs = await Promise.all(
      rfqs.map((rfq) => {
        const path = `/api/v1/quote-requests/${rfq.id}/cancel`;
        return Promise.all([
          request(app).post(path).set('Authorization', `Bearer ${buyerToken}`).send({}),
          request(app).post(path).set('Authorization', `Bearer ${buyerToken}`).send({}),
        ]);
      }),
    );

    for (const responses of responsePairs) {
      expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
      expect(responses.find(({ status }) => status === 409)?.body.code).toBe('ERR-RFQ-09');
    }

    const ids = rfqs.map(({ id }) => id);
    const histories = await prisma.statusHistory.findMany({
      where: {
        quoteRequestId: { in: ids },
        transitionCode: { in: ['ST-04', 'ST-05', 'ST-18'] },
      },
      select: { quoteRequestId: true, transitionCode: true },
    });
    const notifications = await prisma.notification.findMany({
      where: { quoteRequestId: { in: ids }, recipientId: artisanId, type: 'NTF_08' },
      select: { quoteRequestId: true },
    });
    for (const id of ids) {
      expect(
        histories.filter(
          (history) =>
            history.quoteRequestId === id && ['ST-04', 'ST-05'].includes(history.transitionCode),
        ),
      ).toHaveLength(1);
      expect(
        histories.filter(
          (history) => history.quoteRequestId === id && history.transitionCode === 'ST-18',
        ),
      ).toHaveLength(1);
      expect(
        notifications.filter((notification) => notification.quoteRequestId === id),
      ).toHaveLength(1);
    }
  }, 60_000);

  it('filters all 8 QuoteRequest statuses', async () => {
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
      expect(response.body.items.length).toBeGreaterThan(0);
      expect(response.body.items.every((item: { status: string }) => item.status === status)).toBe(
        true,
      );
    }
  });

  it('paginates 25 owner records without overlap and orders by updatedAt DESC, id DESC', async () => {
    const fixtures = Array.from({ length: 25 }, (_, index) => ({
      id: randomUUID(),
      buyerId: listBuyerId,
      title: `RFQ05 pagination ${index + 1}`,
      status: 'DRAFT' as const,
      updatedAt: new Date(Date.UTC(2026, 10, 21, 10, Math.floor(index / 2))),
    }));
    const sent = {
      id: randomUUID(),
      buyerId: listBuyerId,
      title: 'RFQ05 pagination status control',
      status: 'SENT' as const,
      updatedAt: new Date(Date.UTC(2026, 10, 22, 10, 0)),
    };
    const otherBuyerDraft = {
      id: randomUUID(),
      buyerId,
      title: 'RFQ05 pagination foreign owner',
      status: 'DRAFT' as const,
      updatedAt: new Date(Date.UTC(2026, 10, 23, 10, 0)),
    };
    await prisma.quoteRequest.createMany({ data: [...fixtures, sent, otherBuyerDraft] });
    requestIds.push(...fixtures.map(({ id }) => id), sent.id, otherBuyerDraft.id);

    const [pageOne, pageTwo] = await Promise.all([
      request(app)
        .get('/api/v1/me/quote-requests?status=DRAFT&page=1')
        .set('Authorization', `Bearer ${listBuyerToken}`),
      request(app)
        .get('/api/v1/me/quote-requests?status=DRAFT&page=2')
        .set('Authorization', `Bearer ${listBuyerToken}`),
    ]);
    expect(pageOne.status).toBe(200);
    expect(pageTwo.status).toBe(200);
    expect(pageOne.body.meta).toEqual({ page: 1, pageSize: 20, total: 25 });
    expect(pageTwo.body.meta).toEqual({ page: 2, pageSize: 20, total: 25 });
    expect(pageOne.body.items).toHaveLength(20);
    expect(pageTwo.body.items).toHaveLength(5);

    const expected = [...fixtures].sort(
      (left, right) =>
        right.updatedAt.getTime() - left.updatedAt.getTime() ||
        (left.id < right.id ? 1 : left.id > right.id ? -1 : 0),
    );
    const pageOneIds = pageOne.body.items.map((item: { id: string }) => item.id);
    const pageTwoIds = pageTwo.body.items.map((item: { id: string }) => item.id);
    expect(pageOneIds).toEqual(expected.slice(0, 20).map(({ id }) => id));
    expect(pageTwoIds).toEqual(expected.slice(20).map(({ id }) => id));
    expect(new Set([...pageOneIds, ...pageTwoIds]).size).toBe(25);
    expect([...pageOneIds, ...pageTwoIds]).not.toContain(otherBuyerDraft.id);
    expect(
      [...pageOne.body.items, ...pageTwo.body.items].every(
        (item: { status: string }) => item.status === 'DRAFT',
      ),
    ).toBe(true);

    const sentFilter = await request(app)
      .get('/api/v1/me/quote-requests?status=SENT')
      .set('Authorization', `Bearer ${listBuyerToken}`);
    expect(sentFilter.status).toBe(200);
    expect(sentFilter.body.items.map((item: { id: string }) => item.id)).toEqual([sent.id]);
  });

  it('forbids Guest, Artisan and Admin from owner list and cancellation', async () => {
    const rfq = await createAndPublish();
    const artisanList = await request(app)
      .get('/api/v1/me/quote-requests')
      .set('Authorization', `Bearer ${artisanToken}`);
    expect(artisanList.status).toBe(403);
    expect(artisanList.body.code).toBe('ERR-AUTH-03');

    const artisanCancel = await request(app)
      .post(`/api/v1/quote-requests/${rfq.id}/cancel`)
      .set('Authorization', `Bearer ${artisanToken}`)
      .send({});
    expect(artisanCancel.status).toBe(403);
    expect(artisanCancel.body.code).toBe('ERR-AUTH-03');

    const adminList = await request(app)
      .get('/api/v1/me/quote-requests')
      .set('Authorization', `Bearer ${adminToken}`);
    expect(adminList.status).toBe(403);
    expect(adminList.body.code).toBe('ERR-AUTH-03');

    const adminCancel = await request(app)
      .post(`/api/v1/quote-requests/${rfq.id}/cancel`)
      .set('Authorization', `Bearer ${adminToken}`)
      .send({});
    expect(adminCancel.status).toBe(403);
    expect(adminCancel.body.code).toBe('ERR-AUTH-03');

    const guestList = await request(app).get('/api/v1/me/quote-requests');
    expect(guestList.status).toBe(401);
    expect(guestList.body.code).toBe('ERR-AUTH-01');

    const guestCancel = await request(app).post(`/api/v1/quote-requests/${rfq.id}/cancel`).send({});
    expect(guestCancel.status).toBe(401);
    expect(guestCancel.body.code).toBe('ERR-AUTH-01');
  });
});
