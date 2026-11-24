import { randomUUID } from 'node:crypto';
import { Prisma, type Showroom } from '@prisma/client';
import request from 'supertest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createArtisan, createShowroom, describeDb, resetDb } from '../../../test';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { redis } from '../../shared/redis/client';

const app = createApp();
const path = '/api/v1/map/workshops';

function createPin(overrides: Partial<Showroom> = {}) {
  return createShowroom({
    latitude: new Prisma.Decimal(21),
    longitude: new Prisma.Decimal(105),
    status: 'PUBLISHED',
    slug: randomUUID(),
    ...overrides,
  });
}

it('serves the configured village and tile source to guests', async () => {
  const { body } = await request(app).get('/api/v1/map/config').expect(200);
  expect(body).toEqual({
    center: { latitude: env.VILLAGE_CENTER_LAT, longitude: env.VILLAGE_CENTER_LNG },
    defaultZoom: expect.any(Number),
    radiusKm: env.VILLAGE_RADIUS_KM,
    tileUrl: env.MAP_TILE_URL,
    tileAttribution: '© OpenStreetMap contributors',
  });
});

describeDb('map workshops', () => {
  beforeEach(async () => {
    await resetDb();
    // Keep the global map key isolated from parallel integration suites.
    let pins: string | null = null;
    vi.spyOn(redis, 'get').mockImplementation(async (key) =>
      key === 'cache:map:pins' ? pins : null,
    );
    vi.spyOn(redis, 'set').mockImplementation(async (key, value) => {
      if (key === 'cache:map:pins') pins = String(value);
      return 'OK';
    });
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('includes only published, approved, unlocked workshops with both coordinates', async () => {
    const included = await createPin();
    const locked = await createArtisan({ status: 'LOCKED', withShowroom: false });
    const pending = await createArtisan({ profileStatus: 'PENDING' });
    await createPin({ ownerId: locked.id });
    await createPin({ ownerId: pending.id });
    await createPin({ status: 'DRAFT' });
    await createPin({ latitude: null });
    await createPin({ longitude: null });
    const { body } = await request(app)
      .get(path)
      .expect('Cache-Control', 'public, max-age=30')
      .expect(200);
    expect(body).toEqual({
      total: 1,
      items: [
        {
          showroomId: included.id,
          name: included.name,
          slug: included.slug,
          latitude: 21,
          longitude: 105,
          contactPhone: included.contactPhone,
          acceptsVisitors: false,
          categories: [],
          openingHours: [],
          isOpenNow: false,
        },
      ],
    });
  });

  it('combines filters and recalculates opening status on a cache hit', async () => {
    const category = await prisma.category.create({ data: { name: 'Fans', sortOrder: 1 } });
    const both = await createPin({ acceptsVisitors: true });
    const open = await createPin();
    const visits = await createPin({ acceptsVisitors: true });
    for (const pin of [both, open]) {
      await prisma.openingHour.create({
        data: {
          showroomId: pin.id,
          weekday: 1,
          isClosed: false,
          openTime: '08:00',
          closeTime: '17:00',
        },
      });
    }
    await prisma.showroom.update({
      where: { id: both.id },
      data: { categories: { connect: { id: category.id } } },
    });
    vi.useFakeTimers({ toFake: ['Date'] });
    vi.setSystemTime(new Date('2026-11-23T09:59:55Z'));
    async function check(query: Record<string, string>, ...expected: string[]) {
      const { body } = await request(app).get(path).query(query).expect(200);
      expect(body.total).toBe(expected.length);
      expect(body.items.map((item: { showroomId: string }) => item.showroomId).sort()).toEqual(
        expected.sort(),
      );
    }
    await check({ openNow: 'true' }, both.id, open.id);
    await check({ hasExperience: 'true' }, both.id, visits.id);
    await check({ categoryId: category.id.toUpperCase() }, both.id);
    await check({ openNow: 'true', hasExperience: 'true', categoryId: category.id }, both.id);
    await check({ openNow: 'false', hasExperience: 'false' }, both.id, open.id, visits.id);
    vi.setSystemTime(new Date('2026-11-23T10:00:00Z'));
    await check({ openNow: 'true' });
    expect(redis.set).toHaveBeenCalledWith(
      'cache:map:pins',
      expect.not.stringContaining('isOpenNow'),
      'EX',
      30,
    );
  });

  it.each([
    'openNow=1',
    'openNow=True',
    'hasExperience=no',
    'hasExperience=',
    'categoryId=bad',
    'openNow=true&openNow=false',
    'categoryId=' + randomUUID(),
  ])('rejects %s', async (query) => {
    const { body } = await request(app)
      .get(path + '?' + query)
      .expect(400);
    expect(body.code).toBe('ERR-MAP-02');
  });

  it('rejects hidden categories', async () => {
    const hidden = await prisma.category.create({
      data: { name: 'Hidden', sortOrder: 1, status: 'HIDDEN' },
    });
    const { body } = await request(app).get(path).query({ categoryId: hidden.id }).expect(400);
    expect(body.code).toBe('ERR-MAP-02');
  });
});
