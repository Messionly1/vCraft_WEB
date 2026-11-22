import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createProduct, createShowroom, describeDb, loginAs } from '../../../test';
import { createApp } from '../../app';
import { env } from '../../config/env';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

// Mỗi ca tạo phiên đăng nhập (bcrypt) và dữ liệu riêng; trên CI chạy song song nhiều file thì
// beforeAll có thể vượt 10 giây mặc định (#48: hook timeout ở P17).
vi.setConfig({ hookTimeout: 30_000, testTimeout: 30_000 });

const app = createApp();
const mine = '/api/v1/me/showroom';
const directory = '/api/v1/showrooms';
const roles = ['GUEST', 'BUYER', 'ARTISAN_UNAPPROVED', 'REJECTED', 'ADMIN', 'LOCKED'] as const;
const operations = [
  ['get', ''],
  ['patch', ''],
  ['post', '/certificates'],
  ['patch', '/certificates/:id'],
  ['delete', '/certificates/:id'],
  ['put', '/gallery'],
  ['put', '/specialties'],
  ['put', '/location'],
  ['put', '/opening-hours'],
  ['put', '/collection'],
  ['post', '/publish'],
] as const;

async function sessionFor(role: (typeof roles)[number]) {
  if (role === 'GUEST') return undefined;
  if (role === 'REJECTED') {
    const session = await loginAs('ARTISAN_UNAPPROVED');
    await prisma.artisanProfile.update({
      where: { userId: session.user.id },
      data: { status: 'REJECTED', activeNationalId: null },
    });
    return session;
  }
  if (role === 'LOCKED') {
    const session = await loginAs('ARTISAN');
    await prisma.user.update({
      where: { id: session.user.id },
      data: { status: 'LOCKED', lockReason: 'Permission test' },
    });
    return session;
  }
  return loginAs(role);
}

async function showroomState() {
  return Promise.all([
    prisma.showroom.findMany({
      orderBy: { id: 'asc' },
      include: {
        certificates: { orderBy: { id: 'asc' } },
        artisans: { orderBy: { id: 'asc' } },
        openingHours: { orderBy: { weekday: 'asc' } },
        categories: { orderBy: { id: 'asc' } },
        stages: { orderBy: { id: 'asc' } },
        products: { orderBy: { id: 'asc' } },
      },
    }),
    prisma.mediaAttachment.findMany({ orderBy: { id: 'asc' } }),
    prisma.mediaAsset.findMany({ orderBy: { id: 'asc' } }),
  ]);
}

function createShowroomImage(uploaderId: string) {
  return prisma.mediaAsset.create({
    data: {
      uploaderId,
      context: 'SHOWROOM',
      visibility: 'PUBLIC',
      originalName: 'showroom.jpg',
      mimeType: 'image/jpeg',
      sizeBytes: 120,
      storageKey: `2026/11/${randomUUID()}`,
    },
  });
}

async function publicationDetails(ownerId: string) {
  const cover = await createShowroomImage(ownerId);
  return {
    coverImageId: cover.id,
    story: 'Our workshop has made bamboo and paper fans for three generations.',
    address: '12 Workshop Road',
    latitude: env.VILLAGE_CENTER_LAT,
    longitude: env.VILLAGE_CENTER_LNG,
  };
}

describeDb('SHOW permissions', () => {
  beforeAll(connectRedis);
  afterAll(async () => {
    redis.disconnect();
    await prisma.$disconnect();
  });

  describe('P15 manage showroom', () => {
    let showroom: Awaited<ReturnType<typeof createShowroom>>;
    let product: Awaited<ReturnType<typeof createProduct>>;
    let certificateId: string;
    let galleryImageId: string;

    beforeAll(async () => {
      showroom = await createShowroom();
      galleryImageId = (await createShowroomImage(showroom.ownerId)).id;
      showroom = await prisma.showroom.update({
        where: { id: showroom.id },
        data: await publicationDetails(showroom.ownerId),
      });
      product = await createProduct({
        showroomId: showroom.id,
        status: 'PUBLIC',
        referencePrice: 20000,
      });
      const certificate = await prisma.certificate.create({
        data: { showroomId: showroom.id, name: 'Original certificate' },
      });
      certificateId = certificate.id;
    });

    it.each(
      roles.flatMap((role) => operations.map(([method, path]) => [role, method, path] as const)),
    )('%s is denied %s /me/showroom%s', async (role, method, path) => {
      const session = await sessionFor(role);
      const bodies: Record<string, object> = {
        'patch ': { name: 'Renamed workshop', version: showroom.version },
        'post /certificates': { name: 'New certificate' },
        'patch /certificates/:id': { name: 'Changed certificate' },
        'put /gallery': { images: [{ mediaId: galleryImageId }] },
        'put /specialties': { categoryIds: [product.categoryId], stageIds: [] },
        'put /location': {
          latitude: env.VILLAGE_CENTER_LAT + 0.001,
          longitude: env.VILLAGE_CENTER_LNG,
        },
        'put /opening-hours': { acceptsVisitors: true, hours: [{ weekday: 1, isClosed: true }] },
        'put /collection': { featuredProductIds: [product.id], collectionOrder: [product.id] },
      };
      const req = request(app)[method](mine + path.replace(':id', certificateId));
      if (session) session.auth(req);
      const body = bodies[`${method} ${path}`];
      if (body) req.send(body);

      const before = method === 'get' ? undefined : await showroomState();
      const res = await req.expect(role === 'GUEST' ? 401 : 403);
      expect(res.body.code).toBe(
        role === 'GUEST' ? 'ERR-AUTH-01' : role === 'LOCKED' ? 'ERR-AUTH-08' : 'ERR-AUTH-03',
      );
      if (before) expect(await showroomState()).toEqual(before);
    });

    it.each(['patch', 'delete'] as const)(
      'returns ERR-SYS-01 when another approved Artisan tries to %s a certificate',
      async (method) => {
        const artisan = await loginAs('ARTISAN');
        const req = artisan.auth(request(app)[method](`${mine}/certificates/${certificateId}`));
        if (method === 'patch') req.send({ name: 'Changed certificate' });

        const before = await showroomState();
        const res = await req.expect(404);
        expect(res.body.code).toBe('ERR-SYS-01');
        expect(await showroomState()).toEqual(before);
      },
    );
  });

  describe('P01 public showroom visibility', () => {
    const states = ['unpublished', 'locked', 'pending', 'rejected'] as const;
    const viewers = ['guest', 'owner'] as const;

    it.each(states.flatMap((state) => viewers.map((viewer) => [state, viewer] as const)))(
      'conceals a %s showroom from the %s in detail and directory',
      async (state, viewer) => {
        const owner = await loginAs('ARTISAN');
        const category = await prisma.category.create({
          data: { name: `Showroom permission ${randomUUID()}`, sortOrder: 1 },
        });
        const slug = `show-${randomUUID()}`;
        const status = state === 'unpublished' ? 'DRAFT' : 'PUBLISHED';
        const showroom = await prisma.showroom.update({
          where: { ownerId: owner.user.id },
          data: {
            ...(await publicationDetails(owner.user.id)),
            status,
            slug,
            publishedAt: status === 'PUBLISHED' ? new Date() : null,
            categories: { connect: { id: category.id } },
          },
        });
        const visible = await createShowroom({ status: 'PUBLISHED', slug: `show-${randomUUID()}` });
        await prisma.showroom.update({
          where: { id: visible.id },
          data: {
            ...(await publicationDetails(visible.ownerId)),
            publishedAt: new Date(),
            categories: { connect: { id: category.id } },
          },
        });
        if (state === 'locked') {
          await prisma.user.update({ where: { id: owner.user.id }, data: { status: 'LOCKED' } });
        }
        if (state === 'pending' || state === 'rejected') {
          await prisma.artisanProfile.update({
            where: { userId: owner.user.id },
            data: { status: state === 'pending' ? 'PENDING' : 'REJECTED', activeNationalId: null },
          });
        }

        const detail = request(app).get(`${directory}/${slug}`);
        const list = request(app).get(directory).query({ categoryId: category.id });
        if (viewer === 'owner') {
          owner.auth(detail);
          owner.auth(list);
        }

        const missing = await detail.expect(404);
        expect(missing.body.code).toBe('ERR-SHOW-06');
        const res = await list.expect(200);
        expect(res.body.items).toEqual([expect.objectContaining({ id: visible.id })]);
        expect(res.body.items).not.toContainEqual(expect.objectContaining({ id: showroom.id }));
        expect(res.body.meta.total).toBe(1);
      },
    );
  });
});
