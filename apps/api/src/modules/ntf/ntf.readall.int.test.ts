// TASK-NTF-03: markAllNotificationsRead (FR-NTF-04).
import request from 'supertest';
import { beforeAll, expect, it } from 'vitest';
import { describeDb, loginAs } from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis } from '../../shared/redis/client';

const app = createApp();
const path = '/api/v1/me/notifications';

describeDb('mark all notifications read', () => {
  beforeAll(async () => {
    await connectRedis();
  });

  it('marks only the caller’s unread notifications and returns count 0', async () => {
    const buyer = await loginAs('BUYER');
    const other = await loginAs('ARTISAN_UNAPPROVED');
    const readAt = new Date(Date.UTC(2026, 0, 1));
    await prisma.notification.createMany({
      data: [
        ...Array.from({ length: 5 }, () => ({
          recipientId: buyer.user.id,
          type: 'NTF_01' as const,
          summary: 'Unread',
        })),
        { recipientId: buyer.user.id, type: 'NTF_01', summary: 'Old', readAt },
        { recipientId: other.user.id, type: 'NTF_06', summary: 'Other user' },
      ],
    });
    expect((await buyer.auth(request(app).get(`${path}/unread-count`))).body).toEqual({ count: 5 });

    const res = await buyer.auth(request(app).post(`${path}/read-all`)).expect(200);
    expect(res.body).toEqual({ count: 0 });
    // Already-read rows keep their original readAt; other users are untouched.
    const old = await prisma.notification.findFirstOrThrow({
      where: { recipientId: buyer.user.id, summary: 'Old' },
    });
    expect(old.readAt).toEqual(readAt);
    expect((await other.auth(request(app).get(`${path}/unread-count`))).body).toEqual({ count: 1 });
    // Idempotent.
    expect((await buyer.auth(request(app).post(`${path}/read-all`)).expect(200)).body).toEqual({
      count: 0,
    });
  });

  it('requires authentication', async () => {
    expect((await request(app).post(`${path}/read-all`)).status).toBe(401);
  });
});
