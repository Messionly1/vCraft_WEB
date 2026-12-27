import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { PERMISSION_CLASSES, createUser, denialFor, describeDb, sessionFor } from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

const app = createApp();
const path = '/api/v1/me/notifications';

describeDb('NTF permissions', () => {
  beforeAll(connectRedis);
  afterAll(async () => {
    redis.disconnect();
    await prisma.$disconnect();
  });

  it.each(['GUEST', 'LOCKED'] as const)('P33 · %s refused', async (role) => {
    const session = await sessionFor(role);
    const denied = denialFor(role);
    for (const req of [
      request(app).get(path),
      request(app).get(path + '/unread-count'),
      request(app).post(path + '/read-all'),
      request(app).post(path + '/' + randomUUID() + '/read'),
    ]) {
      session?.auth(req);
      expect((await req.expect(denied.status)).body.code).toBe(denied.code);
    }
  });

  it.each(PERMISSION_CLASSES.filter((role) => role !== 'GUEST' && role !== 'LOCKED'))(
    'P33 · %s can read and mark only their own notifications',
    async (role) => {
      const session = (await sessionFor(role))!;
      const other = await createUser();
      const notify = (recipientId: string) =>
        prisma.notification.create({
          data: { recipientId, type: 'NTF_01', summary: 'Permission test notification' },
        });
      const own = await notify(session.user.id);
      const foreign = await notify(other.id);
      const list = await session.auth(request(app).get(path)).expect(200);
      expect(list.body.items).toEqual([expect.objectContaining({ id: own.id })]);
      await session.auth(request(app).get(path + '/unread-count')).expect(200, { count: 1 });
      const mark = (id: string) => session.auth(request(app).post(path + '/' + id + '/read'));
      expect((await mark(foreign.id).expect(404)).body.code).toBe('ERR-NTF-01');
      await mark(own.id).expect(200);
      await notify(session.user.id);
      await session.auth(request(app).post(path + '/read-all')).expect(200, { count: 0 });
      expect(
        (await prisma.notification.findUniqueOrThrow({ where: { id: foreign.id } })).readAt,
      ).toBeNull();
    },
  );
});
