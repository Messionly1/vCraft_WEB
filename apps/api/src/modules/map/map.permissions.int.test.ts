import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { PERMISSION_CLASSES, describeDb, sessionFor } from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

const app = createApp();

describeDb('MAP permissions', () => {
  beforeAll(connectRedis);
  afterAll(async () => {
    redis.disconnect();
    await prisma.$disconnect();
  });

  it.each(PERMISSION_CLASSES)('P02 · %s can view the public map', async (role) => {
    const session = await sessionFor(role);
    const config = request(app).get('/api/v1/map/config');
    const workshops = request(app).get('/api/v1/map/workshops');
    session?.auth(config);
    session?.auth(workshops);
    expect((await config.expect(200)).body.center).toMatchObject({
      latitude: expect.any(Number),
      longitude: expect.any(Number),
    });
    expect((await workshops.expect(200)).body).toMatchObject({
      items: expect.any(Array),
      total: expect.any(Number),
    });
  });
});
