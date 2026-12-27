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
let categoryId = '';
let buyerToken = '';
let adminToken = '';
let buyerId = '';
let adminId = '';
const requestIds: string[] = [];
const userIds: string[] = [];

async function identity(role: Role) {
  const user = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      passwordHash: 'unused',
      role,
      displayName: `RFQ10 ${role}`,
    },
  });
  userIds.push(user.id);
  if (role === 'ARTISAN') {
    const nationalId = randomUUID().replace(/\D/g, '').padEnd(12, '0').slice(0, 12);
    await prisma.artisanProfile.create({
      data: {
        userId: user.id,
        status: 'APPROVED',
        ownerName: 'RFQ10 owner',
        nationalId,
        activeNationalId: nationalId,
        phone: '0912345678',
        workshopAddress: 'Chàng Sơn',
      },
    });
    await prisma.showroom.create({
      data: {
        ownerId: user.id,
        status: 'PUBLISHED',
        slug: `rfq10-${randomUUID().slice(0, 8)}`,
        name: 'RFQ10 Workshop',
        contactPhone: '0912345678',
      },
    });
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
  };
}

async function createPublished() {
  const deadline = addDays(vnDate(), 5);
  const draft = await request(app)
    .post('/api/v1/quote-requests')
    .auth(buyerToken, { type: 'bearer' })
    .send({
      title: `RFQ10 ${randomUUID().slice(0, 8)}`,
      categoryId,
      quantity: 120,
      description: 'Yêu cầu quạt giấy trang trí, đóng gói riêng theo từng hộp nhỏ.',
      bidDeadline: deadline,
      deliveryDeadline: addDays(deadline, 6),
    })
    .expect(201);
  requestIds.push(draft.body.id as string);
  await request(app)
    .post(`/api/v1/quote-requests/${draft.body.id}/publish`)
    .auth(buyerToken, { type: 'bearer' })
    .expect(200);
  return draft.body.id as string;
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;
  const [buyer, admin] = await Promise.all([identity('BUYER'), identity('ADMIN')]);
  buyerId = buyer.id;
  buyerToken = buyer.token;
  adminId = admin.id;
  adminToken = admin.token;
  categoryId = (
    await prisma.category.create({
      data: { name: `RFQ10 ${randomUUID().slice(0, 8)}`, sortOrder: 9202 },
    })
  ).id;
});

beforeEach(({ skip }) => {
  if (!dbUp) return skip('PostgreSQL test database is unavailable');
});

afterAll(async () => {
  try {
    if (dbUp) {
      await prisma.notification.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      const bids = await prisma.bid.findMany({
        where: { quoteRequestId: { in: requestIds } },
        select: { id: true },
      });
      await prisma.message.deleteMany({ where: { bidId: { in: bids.map(({ id }) => id) } } });
      await prisma.allotment.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      const versions = await prisma.bidVersion.findMany({
        where: { bidId: { in: bids.map(({ id }) => id) } },
        select: { id: true },
      });
      await prisma.mediaAttachment.deleteMany({
        where: { ownerType: 'BID_VERSION', ownerId: { in: versions.map(({ id }) => id) } },
      });
      await prisma.bidVersion.deleteMany({ where: { id: { in: versions.map(({ id }) => id) } } });
      await prisma.bid.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
      if (categoryId) await prisma.category.deleteMany({ where: { id: categoryId } });
    }
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

describe('TASK-RFQ-10 admin RFQ operations', () => {
  it('lists requests without private quote data and defaults invalid filters leniently', async () => {
    const id = await createPublished();
    const response = await request(app)
      .get('/api/v1/admin/quote-requests?status=INVALID&page=0&categoryId=bad')
      .auth(adminToken, { type: 'bearer' })
      .expect(200);
    const item = response.body.items.find((row: { id: string }) => row.id === id);
    expect(item).toMatchObject({ id, bidCount: 0, status: 'SENT' });
    expect(item).not.toHaveProperty('bids');
    expect(item).not.toHaveProperty('allotments');
  });

  it('cancels a violation atomically, hides it, notifies the Buyer and audits once', async () => {
    const id = await createPublished();
    await request(app)
      .post(`/api/v1/admin/quote-requests/${id}/cancel`)
      .auth(adminToken, { type: 'bearer' })
      .send({ reason: 'Nội dung yêu cầu vi phạm quy định sàn.' })
      .expect(200)
      .expect(({ body }) => {
        expect(body).toMatchObject({ id, status: 'CANCELLED', cancelledBy: 'ADMIN' });
      });
    expect(
      await prisma.auditLog.count({
        where: { actorId: adminId, targetId: id, action: 'RFQ_CANCEL_VIOLATION' },
      }),
    ).toBe(1);
    expect(
      await prisma.notification.count({
        where: { recipientId: buyerId, quoteRequestId: id, type: 'NTF_09' },
      }),
    ).toBe(1);
    expect(
      (
        await prisma.notification.findFirstOrThrow({
          where: { recipientId: buyerId, quoteRequestId: id, type: 'NTF_09' },
        })
      ).summary,
    ).toBe(
      `Yêu cầu ${(await prisma.quoteRequest.findUniqueOrThrow({ where: { id } })).title} đã bị Ban quản lý hủy. Lý do: Nội dung yêu cầu vi phạm quy định sàn.`,
    );
    const publicBoard = await request(app)
      .get('/api/v1/quote-requests?state=CLOSED')
      .auth(buyerToken, { type: 'bearer' })
      .expect(200);
    expect(publicBoard.body.items.some((row: { id: string }) => row.id === id)).toBe(false);
    await request(app)
      .get(`/api/v1/admin/quote-requests/${id}/bids`)
      .auth(adminToken, { type: 'bearer' })
      .expect(200);
    expect(
      await prisma.auditLog.count({
        where: { actorId: adminId, targetId: id, action: 'RFQ_VIEW_CLOSED_BIDS' },
      }),
    ).toBe(1);
  });

  it('rejects a short reason and does not audit or reveal an open request', async () => {
    const id = await createPublished();
    await request(app)
      .post(`/api/v1/admin/quote-requests/${id}/cancel`)
      .auth(adminToken, { type: 'bearer' })
      .send({ reason: 'bad' })
      .expect(400)
      .expect(({ body }) => expect(body.code).toBe('ERR-RFQ-14'));
    await request(app)
      .get(`/api/v1/admin/quote-requests/${id}/bids`)
      .auth(adminToken, { type: 'bearer' })
      .expect(403)
      .expect(({ body }) => expect(body.code).toBe('ERR-RFQ-24'));
    expect(await prisma.auditLog.count({ where: { targetId: id } })).toBe(0);
  });

  it('serves status history to the Buyer owner', async () => {
    const id = await createPublished();
    const response = await request(app)
      .get(`/api/v1/quote-requests/${id}/history`)
      .auth(buyerToken, { type: 'bearer' })
      .expect(200);
    expect(
      response.body.items.map((row: { transitionCode: string }) => row.transitionCode),
    ).toEqual(['ST-01', 'ST-02']);
  });

  it('uses showroom names and the shared Vietnam-day allotment mapper for closed Admin details', async () => {
    const requestId = await createPublished();
    const artisan = await identity('ARTISAN');
    const bid = await request(app)
      .post(`/api/v1/quote-requests/${requestId}/bids`)
      .auth(artisan.token, { type: 'bearer' })
      .send({ unitPrice: 12000, quantity: 120, completionDate: vnDate() })
      .expect(201);
    await request(app)
      .post(`/api/v1/quote-requests/${requestId}/accept`)
      .auth(buyerToken, { type: 'bearer' })
      .send({ selections: [{ bidId: bid.body.id, seenVersion: 1 }] })
      .expect(200);

    const board = await request(app)
      .get('/api/v1/admin/quote-requests')
      .auth(adminToken, { type: 'bearer' })
      .expect(200);
    const item = board.body.items.find((row: { id: string }) => row.id === requestId);
    expect(item.allotments[0].artisanName).toBe('RFQ10 Workshop');

    const details = await request(app)
      .get(`/api/v1/admin/quote-requests/${requestId}/bids`)
      .auth(adminToken, { type: 'bearer' })
      .expect(200);
    expect(details.body.allotments[0]).toMatchObject({
      isOverdue: false,
      buyerContact: { email: expect.any(String) },
    });
    expect(details.body.bids[0]).toHaveProperty('buyerContact');
  });

  it('paginates Admin message history by message ID when message timestamps tie', async () => {
    const requestId = await createPublished();
    const artisan = await identity('ARTISAN');
    const bid = await request(app)
      .post(`/api/v1/quote-requests/${requestId}/bids`)
      .auth(artisan.token, { type: 'bearer' })
      .send({ unitPrice: 12000, quantity: 100, completionDate: addDays(vnDate(), 1) })
      .expect(201);
    await request(app)
      .post(`/api/v1/admin/quote-requests/${requestId}/cancel`)
      .auth(adminToken, { type: 'bearer' })
      .send({ reason: 'Violation reason for pagination coverage.' })
      .expect(200);
    const createdAt = new Date();
    await prisma.message.createMany({
      data: Array.from({ length: 52 }, (_, index) => ({
        bidId: bid.body.id as string,
        senderId: buyerId,
        content: `message-${index}`,
        createdAt,
      })),
    });

    const first = await request(app)
      .get(`/api/v1/admin/bids/${bid.body.id}/messages`)
      .auth(adminToken, { type: 'bearer' })
      .expect(200);
    expect(first.body.items).toHaveLength(50);
    expect(first.body.channel).toEqual({ isOpen: false });
    const cursor = first.body.items[0].id as string;
    const second = await request(app)
      .get(`/api/v1/admin/bids/${bid.body.id}/messages`)
      .query({ before: cursor })
      .auth(adminToken, { type: 'bearer' })
      .expect(200);
    expect(second.body.items).toHaveLength(2);
    expect(
      new Set(
        [...first.body.items, ...second.body.items].map((message: { id: string }) => message.id),
      ).size,
    ).toBe(52);
    expect(
      await prisma.auditLog.count({
        where: { actorId: adminId, targetId: bid.body.id, action: 'RFQ_VIEW_CONVERSATION' },
      }),
    ).toBe(2);
  });
});
