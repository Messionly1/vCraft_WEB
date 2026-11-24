import { randomBytes, randomInt, randomUUID } from 'node:crypto';
import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import type { Schema } from '../../contract';
import { prisma } from '../../shared/db/prisma';
import { withTx } from '../../shared/db/tx';
import { redis } from '../../shared/redis/client';
import { vnDate } from '../../shared/time/vn';
import {
  createDraftShowroom,
  findMatchingArtisanIds,
  findMatchingRequestIds,
  getShowroomRefs,
  isMatch,
} from './index';
import { isInsideVillage } from './show.geo';
import { slugify } from './show.slug';

const app = createApp();
const showroomUrl = '/api/v1/me/showroom';
const phone = '0900000000';
const address = 'Làng quạt Chàng Sơn, Thạch Thất';
const story = 'Gia đình chúng tôi đã làm quạt tre và quạt giấy nhiều thế hệ tại làng Chàng Sơn.';
const center = { latitude: env.VILLAGE_CENTER_LAT, longitude: env.VILLAGE_CENTER_LNG };
const userIds: string[] = [];
const categoryIds: string[] = [];
const stageIds: string[] = [];
let dbUp = false;
let artisan: Awaited<ReturnType<typeof makeArtisan>>;

async function makeUser(role: Role, status: 'PENDING' | 'APPROVED' = 'APPROVED') {
  const { id } = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      passwordHash: 'unused',
      displayName: 'SHOW test',
      role,
    },
  });
  userIds.push(id);
  if (role === 'ARTISAN') {
    await prisma.artisanProfile.create({
      data: {
        userId: id,
        status,
        ownerName: 'SHOW test',
        nationalId: '000000000001',
        phone,
        workshopAddress: address,
      },
    });
  }
  const { id: sid } = await prisma.session.create({
    data: {
      userId: id,
      tokenHash: randomBytes(32).toString('hex'),
      expiresAt: new Date(Date.now() + 3600_000),
    },
  });
  return {
    id,
    token: jwt.sign({ sub: id, sid, role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' }),
  };
}

async function makeArtisan(name = `Xưởng quạt ${randomUUID().slice(0, 8)}`) {
  const user = await makeUser('ARTISAN');
  const showroom = await withTx((tx) =>
    createDraftShowroom(tx, user.id, { name, contactPhone: phone, address: '' }),
  );
  return { ...user, showroomId: showroom.id, name };
}

async function makeImage(uploaderId: string) {
  const id = randomUUID();
  return prisma.mediaAsset.create({
    data: {
      id,
      uploaderId,
      context: 'SHOWROOM',
      visibility: 'PUBLIC',
      originalName: 'test.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 120,
      storageKey: `2026/11/${id}`,
    },
  });
}

function makeRequest(
  method: 'get' | 'patch' | 'put' | 'post' | 'delete',
  path = '',
  token = artisan.token,
) {
  const client = request(app);
  return client[method](showroomUrl + path).auth(token, { type: 'bearer' });
}

async function preparePublication(target = artisan) {
  const image = await makeImage(target.id);
  await makeRequest('patch', '', target.token)
    .send({ version: 1, story, address, coverImageId: image.id })
    .expect(200);
  await makeRequest('put', '/location', target.token).send(center).expect(200);
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
});

afterAll(async () => {
  try {
    if (userIds.length) {
      await prisma.product.deleteMany({ where: { showroom: { ownerId: { in: userIds } } } });
      await prisma.showroom.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.mediaAsset.deleteMany({ where: { uploaderId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
      await prisma.category.deleteMany({ where: { id: { in: categoryIds } } });
      await prisma.processStage.deleteMany({ where: { id: { in: stageIds } } });
    }
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

it('requires a token for owner showroom routes', async () => {
  await request(app).get(showroomUrl).expect(401);
});

describe('owner showroom API', () => {
  beforeEach(async ({ skip }) => {
    if (!dbUp) skip('PostgreSQL is unavailable');
    artisan = await makeArtisan();
  });

  it('requires approved Artisan access and returns the draft owned by the caller', async () => {
    for (const user of [await makeUser('BUYER'), await makeUser('ARTISAN', 'PENDING')]) {
      await makeRequest('get', '', user.token).expect(403);
    }
    const withoutShowroom = await makeUser('ARTISAN');
    await makeRequest('get', '', withoutShowroom.token).expect(404);
    const { body } = await makeRequest('get').expect(200);
    expect(body).toMatchObject({
      id: artisan.showroomId,
      status: 'DRAFT',
      version: 1,
      missingForPublish: ['coverImage', 'story', 'address', 'location'],
    });
    expect(body).not.toHaveProperty('ownerId');
  });

  it('checks the version and artist limit, then replaces portraits in order', async () => {
    const stale = await makeRequest('patch').send({ version: 0 }).expect(409);
    expect(stale.body.code).toBe('ERR-SYS-04');
    const tooMany = await makeRequest('patch')
      .send({
        version: 1,
        artisans: Array.from({ length: 11 }, () => ({ name: 'Nghệ nhân' })),
      })
      .expect(400);
    expect(tooMany.body.code).toBe('ERR-SHOW-09');

    const first = await makeImage(artisan.id);
    const second = await makeImage(artisan.id);
    const changed = await makeRequest('patch')
      .send({
        version: 1,
        artisans: [
          { name: 'Nghệ nhân A', portraitImageId: first.id },
          { name: 'Nghệ nhân B', portraitImageId: second.id },
        ],
      })
      .expect(200);
    expect(changed.body.artisans).toMatchObject([
      { name: 'Nghệ nhân A', portrait: { id: first.id } },
      { name: 'Nghệ nhân B', portrait: { id: second.id } },
    ]);
    expect(changed.body.version).toBe(2);
    const cleared = await makeRequest('patch')
      .send({
        version: 2,
        artisans: [{ name: 'Nghệ nhân B', portraitImageId: second.id }],
      })
      .expect(200);
    expect(cleared.body.artisans).toHaveLength(1);
    expect(await prisma.mediaAsset.findUnique({ where: { id: first.id } })).toMatchObject({
      attachedAt: null,
    });
  });

  it('returns Certificate DTOs and claims, replaces and releases certificate images', async () => {
    const first = await makeImage(artisan.id);
    const second = await makeImage(artisan.id);
    const issuedYear = Number(vnDate().slice(0, 4));
    const invalidYear = await makeRequest('post', '/certificates')
      .send({
        name: 'Chứng nhận chất lượng',
        issuedYear: issuedYear + 1,
      })
      .expect(400);
    expect(invalidYear.body).toMatchObject({
      code: 'ERR-SHOW-01',
      details: { fields: [{ field: 'issuedYear' }] },
    });
    const added = await makeRequest('post', '/certificates')
      .send({
        name: 'Chứng nhận chất lượng',
        issuedYear,
        issuer: 'Hội làng',
        imageId: first.id,
      })
      .expect(201);
    const certificate = added.body as Schema<'Certificate'>;
    expect(certificate).toMatchObject({ image: { id: first.id }, issuedYear });
    expect(await prisma.mediaAsset.findUnique({ where: { id: first.id } })).toMatchObject({
      attachedAt: expect.any(Date),
    });
    const path = `/certificates/${certificate.id}`;
    const other = await makeArtisan();
    await makeRequest('patch', path, other.token).send({ name: 'Không thuộc xưởng' }).expect(404);
    await makeRequest('delete', '/certificates/invalid').expect(404);
    const replaced = await makeRequest('patch', path)
      .send({ name: 'Tên mới', imageId: second.id })
      .expect(200);
    expect(replaced.body).toMatchObject({ name: 'Tên mới', image: { id: second.id } });
    expect(replaced.body).not.toHaveProperty('issuedYear');
    expect(replaced.body).not.toHaveProperty('issuer');
    expect(await prisma.mediaAsset.findUnique({ where: { id: first.id } })).toMatchObject({
      attachedAt: null,
    });
    await makeRequest('delete', path).expect(204);
    expect(await prisma.mediaAsset.findUnique({ where: { id: second.id } })).toMatchObject({
      attachedAt: null,
    });
    expect((await makeRequest('get').expect(200)).body.version).toBe(4);
  });

  it('rewrites the whole gallery in order and rejects more than 30 items', async () => {
    const ids = await Promise.all(Array.from({ length: 3 }, () => makeImage(artisan.id))).then(
      (rows) => rows.map(({ id }) => id),
    );
    const first = await makeRequest('put', '/gallery')
      .send({
        images: ids.map((mediaId) => ({ mediaId })),
      })
      .expect(200);
    expect((first.body as Schema<'MyShowroom'>).gallery.map(({ id }) => id)).toEqual(ids);
    const reversed = ids.slice(1).reverse();
    const second = await makeRequest('put', '/gallery')
      .send({
        images: reversed.map((mediaId) => ({ mediaId, alt: 'Xưởng quạt' })),
      })
      .expect(200);
    expect((second.body as Schema<'MyShowroom'>).gallery.map(({ id }) => id)).toEqual(reversed);
    expect(second.body.gallery[0].alt).toBe('Xưởng quạt');
    const invalid = await makeRequest('put', '/gallery')
      .send({
        images: Array.from({ length: 31 }, () => ({ mediaId: randomUUID() })),
      })
      .expect(400);
    expect(invalid.body.code).toBe('ERR-SHOW-09');
  });

  it('rounds coordinates and leaves the last location intact when outside the village', async () => {
    const coords = { ...center, latitude: center.latitude + 0.00000019 };
    const set = await makeRequest('put', '/location').send(coords).expect(200);
    expect(set.body.latitude).toBe(Number(coords.latitude.toFixed(6)));
    const outside = await makeRequest('put', '/location')
      .send({
        ...center,
        latitude: center.latitude + (env.VILLAGE_RADIUS_KM + 1) / 111,
      })
      .expect(400);
    expect(outside.body.code).toBe('ERR-SHOW-03');
    expect((await makeRequest('get').expect(200)).body.latitude).toBe(set.body.latitude);
    await makeRequest('put', '/location')
      .send({ latitude: null, longitude: center.longitude })
      .expect(400);
    const cleared = await makeRequest('put', '/location')
      .send({ latitude: null, longitude: null })
      .expect(200);
    expect(cleared.body).not.toHaveProperty('latitude');
  });

  it('rejects a location that rounds outside the village radius', async () => {
    // Tìm một điểm nằm trong bán kính, nhưng làm tròn 6 chữ số thì ra ngoài (không phụ thuộc tâm làng).
    let latitude = 0;
    let longitude = env.VILLAGE_CENTER_LNG;
    for (let step = 0; step < 1000 && !latitude; step++) {
      longitude = env.VILLAGE_CENTER_LNG + step * 0.0000137;
      let inside = env.VILLAGE_CENTER_LAT;
      let outside = inside + 0.1;
      for (let i = 0; i < 60; i++) {
        const middle = (inside + outside) / 2;
        if (isInsideVillage(middle, longitude)) inside = middle;
        else outside = middle;
      }
      const candidate = Math.ceil(inside * 1e6) / 1e6 - 4e-7;
      if (
        isInsideVillage(candidate, longitude) &&
        !isInsideVillage(Number(candidate.toFixed(6)), longitude)
      ) {
        latitude = candidate;
      }
    }
    expect(isInsideVillage(latitude, longitude)).toBe(true);
    expect(isInsideVillage(Number(latitude.toFixed(6)), longitude)).toBe(false);
    const rejected = await makeRequest('put', '/location')
      .send({ latitude, longitude })
      .expect(400);
    expect(rejected.body.code).toBe('ERR-SHOW-03');
    const { body } = await makeRequest('get').expect(200);
    expect(body.version).toBe(1);
    expect(body).not.toHaveProperty('latitude');
  });

  it('replaces opening hours, rejects overlaps in weekdays and validates times', async () => {
    const monday = { weekday: 1, isClosed: false, openTime: '08:00', closeTime: '17:00' };
    const malformed = await makeRequest('put', '/opening-hours')
      .send({ hours: [{ ...monday, openTime: '8:00', closeTime: '24:00' }], acceptsVisitors: true })
      .expect(400);
    expect(malformed.body).toMatchObject({
      code: 'ERR-SHOW-01',
      details: { fields: [{ field: 'hours[0].openTime' }, { field: 'hours[0].closeTime' }] },
    });
    const invalid = await makeRequest('put', '/opening-hours')
      .send({
        hours: [{ ...monday, closeTime: monday.openTime }],
        acceptsVisitors: true,
      })
      .expect(400);
    expect(invalid.body.code).toBe('ERR-SHOW-04');
    const duplicate = await makeRequest('put', '/opening-hours')
      .send({
        hours: [monday, monday],
        acceptsVisitors: true,
      })
      .expect(400);
    expect(duplicate.body.code).toBe('ERR-SHOW-01');
    const sunday = { weekday: 7, isClosed: true };
    const saved = await makeRequest('put', '/opening-hours')
      .send({
        hours: [{ ...sunday, openTime: '08:00', closeTime: '09:00' }, monday],
        acceptsVisitors: true,
      })
      .expect(200);
    expect(saved.body).toMatchObject({ openingHours: [monday, sunday], acceptsVisitors: true });
    expect(saved.body.openingHours[1]).not.toHaveProperty('openTime');
    const replaced = await makeRequest('put', '/opening-hours')
      .send({ hours: [monday], acceptsVisitors: false })
      .expect(200);
    expect(replaced.body.openingHours).toEqual([monday]);
  });

  it('reports publication fields missing from the draft', async () => {
    await makeRequest('patch').send({ version: 1, story, address }).expect(200);
    const res = await makeRequest('post', '/publish').expect(409);
    expect(res.body).toMatchObject({
      code: 'ERR-SHOW-02',
      details: { missing: ['coverImage', 'location'] },
    });
    expect(res.body.message).toContain('ảnh bìa, tọa độ');
  });

  it('allocates collision-free permanent slugs and keeps repeated publication idempotent', async () => {
    const duplicate = await makeArtisan(artisan.name);
    await Promise.all([preparePublication(), preparePublication(duplicate)]);
    const published = await Promise.all([
      makeRequest('post', '/publish').expect(200),
      makeRequest('post', '/publish', duplicate.token).expect(200),
    ]);
    const [first, second] = published;
    const base = slugify(artisan.name);
    expect([first.body.slug, second.body.slug].sort()).toEqual([base, `${base}-2`]);
    expect(first.body).toMatchObject({ status: 'PUBLISHED', version: 4, missingForPublish: [] });
    const renamed = await makeRequest('patch')
      .send({ version: 4, name: 'Tên xưởng mới' })
      .expect(200);
    expect(renamed.body.slug).toBe(first.body.slug);
    const repeated = await makeRequest('post', '/publish').expect(200);
    expect(repeated.body).toMatchObject({
      slug: first.body.slug,
      publishedAt: first.body.publishedAt,
      version: 5,
    });
  });

  it('protects required details after publication', async () => {
    await preparePublication();
    const published = await makeRequest('post', '/publish').expect(200);
    const cover = await makeRequest('patch')
      .send({ version: published.body.version, coverImageId: null })
      .expect(400);
    expect(cover.body.code).toBe('ERR-SHOW-08');
    expect(cover.body.message).toContain('ảnh bìa');
    const location = await makeRequest('put', '/location')
      .send({ latitude: null, longitude: null })
      .expect(400);
    expect(location.body.code).toBe('ERR-SHOW-08');
    expect(location.body.message).toContain('tọa độ');
    expect((await makeRequest('get').expect(200)).body.version).toBe(published.body.version);
  });

  it('invalidates map pins on publication and when published pin data changes', async () => {
    const mapKey = 'cache:map:pins';
    const category = await prisma.category.create({ data: { name: randomUUID(), sortOrder: 170 } });
    categoryIds.push(category.id);
    const cover = await makeImage(artisan.id);
    const hours = [{ weekday: 1, isClosed: false, openTime: '08:00', closeTime: '17:00' }];

    await redis.set(mapKey, '[]', 'EX', 60);
    await preparePublication();
    expect(await redis.get(mapKey)).toBe('[]');
    const { body } = await makeRequest('post', '/publish').expect(200);
    expect(await redis.get(mapKey)).toBeNull();

    const showroomKey = `cache:showroom:${body.slug}`;
    const changes = [
      () => makeRequest('patch').send({ version: body.version, name: 'Renamed workshop' }),
      () => makeRequest('patch').send({ version: body.version + 1, coverImageId: cover.id }),
      () => makeRequest('patch').send({ version: body.version + 2, contactPhone: '0900000001' }),
      () => makeRequest('put', '/location').send({ ...center, latitude: center.latitude + 0.001 }),
      () => makeRequest('put', '/opening-hours').send({ hours, acceptsVisitors: false }),
      () => makeRequest('put', '/opening-hours').send({ hours, acceptsVisitors: true }),
      () => makeRequest('put', '/specialties').send({ categoryIds: [category.id], stageIds: [] }),
    ];
    for (const change of changes) {
      await redis.set(mapKey, '[]', 'EX', 60);
      await redis.set(showroomKey, '{}', 'EX', 60);
      await change().expect(200);
      expect(await redis.mget(mapKey, showroomKey)).toEqual([null, null]);
    }

    const current = await makeRequest('get').expect(200);
    await redis.set(mapKey, '[]', 'EX', 60);
    await redis.set(showroomKey, '{}', 'EX', 60);
    try {
      await makeRequest('patch')
        .send({ version: current.body.version, story: `${story} The workshop is still active.` })
        .expect(200);
      expect(await redis.mget(mapKey, showroomKey)).toEqual(['[]', null]);
    } finally {
      await redis.del(mapKey, showroomKey);
    }
  });

  it('matches category, stage and reference product while excluding locked recipients', async () => {
    const tag = randomUUID();
    const category = await prisma.category.create({ data: { name: tag, sortOrder: 170 } });
    categoryIds.push(category.id);
    const hidden = await prisma.category.create({
      data: { name: `Hidden ${tag}`, sortOrder: 171, status: 'HIDDEN' },
    });
    categoryIds.push(hidden.id);
    const stage = await prisma.processStage.create({
      data: { name: tag, sortOrder: randomInt(1000, 2_000_000_000) },
    });
    stageIds.push(stage.id);

    const saved = await makeRequest('put', '/specialties')
      .send({
        categoryIds: [category.id, category.id],
        stageIds: [stage.id],
      })
      .expect(200);
    expect(saved.body.categories).toEqual([{ id: category.id, name: tag }]);
    const invalid = await makeRequest('put', '/specialties')
      .send({ categoryIds: [hidden.id], stageIds: [] })
      .expect(400);
    expect(invalid.body.code).toBe('ERR-SHOW-10');
    const product = await prisma.product.create({
      data: {
        showroomId: artisan.showroomId,
        categoryId: category.id,
        name: 'Quạt lụa',
        nameNormalized: 'quat lua',
        status: 'PUBLIC',
        publishedAt: new Date(),
        featuredOrder: 1,
      },
    });
    await prisma.product.createMany({
      data: (['DRAFT', 'HIDDEN', 'PUBLIC'] as const).map((status, index) => ({
        showroomId: artisan.showroomId,
        categoryId: category.id,
        name: `Fan ${index}`,
        nameNormalized: `fan ${index}`,
        status,
        featuredOrder: status === 'PUBLIC' ? null : index + 2,
      })),
    });
    expect((await makeRequest('get').expect(200)).body.featuredProductIds).toEqual([product.id]);

    const absent = randomUUID();
    for (const criteria of [
      { categoryId: category.id, stageIds: [] },
      { categoryId: absent, stageIds: [stage.id] },
      { categoryId: absent, stageIds: [], referenceProductId: product.id },
      { categoryId: 'invalid', stageIds: ['invalid', stage.id], referenceProductId: 'invalid' },
    ]) {
      await expect(withTx((tx) => findMatchingArtisanIds(tx, criteria))).resolves.toEqual([
        artisan.id,
      ]);
      await expect(isMatch(artisan.id, criteria)).resolves.toBe(true);
    }
    const invalidCriteria = {
      categoryId: 'invalid',
      stageIds: ['invalid'],
      referenceProductId: 'invalid',
    };
    await expect(withTx((tx) => findMatchingArtisanIds(tx, invalidCriteria))).resolves.toEqual([]);
    await expect(isMatch(artisan.id, invalidCriteria)).resolves.toBe(false);
    const categoryMatch = { categoryId: category.id, stageIds: [] };
    await prisma.user.update({ where: { id: artisan.id }, data: { status: 'LOCKED' } });
    await expect(withTx((tx) => findMatchingArtisanIds(tx, categoryMatch))).resolves.toEqual([]);
    await expect(isMatch(artisan.id, categoryMatch)).resolves.toBe(false);
    await expect(
      findMatchingRequestIds(artisan.id, [{ id: absent, ...categoryMatch }]),
    ).resolves.toEqual(new Set());
    await expect(isMatch(absent, categoryMatch)).resolves.toBe(false);
  });

  it('includes the slug in refs only for visible showrooms and omits absent owners', async () => {
    const absent = randomUUID();
    const expected = { id: artisan.showroomId, name: artisan.name };
    const draft = await getShowroomRefs([artisan.id, absent]);
    expect(draft.get(artisan.id)).toEqual(expected);
    expect(draft.has(absent)).toBe(false);
    await preparePublication();
    const res = await makeRequest('post', '/publish').expect(200);
    expect((await getShowroomRefs([artisan.id])).get(artisan.id)).toEqual({
      ...expected,
      slug: res.body.slug,
    });
    await prisma.user.update({ where: { id: artisan.id }, data: { status: 'LOCKED' } });
    expect((await getShowroomRefs([artisan.id])).get(artisan.id)).toEqual(expected);
  });
});
