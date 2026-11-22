import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { createProduct, createShowroom, describeDb, loginAs } from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

// Mỗi ca tạo phiên đăng nhập (bcrypt) và dữ liệu riêng; trên CI chạy song song nhiều file thì
// beforeAll có thể vượt 10 giây mặc định (#48: hook timeout ở P17).
vi.setConfig({ hookTimeout: 30_000, testTimeout: 30_000 });

const app = createApp();
const mine = '/api/v1/me/products';
const catalog = '/api/v1/products';
const roles = ['GUEST', 'BUYER', 'ARTISAN_UNAPPROVED', 'REJECTED', 'ADMIN', 'LOCKED'] as const;
const ownedOperations = ['get', 'patch', 'delete'] as const;
const operations = [
  ['post', false],
  ['get', false],
  ...ownedOperations.map((method) => [method, true] as const),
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

function productState() {
  return Promise.all([
    prisma.product.findMany({ orderBy: { id: 'asc' } }),
    prisma.mediaAttachment.findMany({ where: { ownerType: 'PRODUCT' }, orderBy: { id: 'asc' } }),
    prisma.mediaAsset.findMany({ where: { context: 'PRODUCT' }, orderBy: { id: 'asc' } }),
  ]);
}

describeDb('PROD permissions', () => {
  beforeAll(connectRedis);
  afterAll(async () => {
    redis.disconnect();
    await prisma.$disconnect();
  });

  describe('P16 manage products', () => {
    let product: Awaited<ReturnType<typeof createProduct>>;

    beforeAll(async () => {
      product = await createProduct();
    });

    it.each(
      roles.flatMap((role) =>
        operations.map(([method, detail]) => [role, method, detail ? '/:productId' : ''] as const),
      ),
    )('%s is denied %s /me/products%s', async (role, method, path) => {
      const session = await sessionFor(role);
      const req = request(app)[method](mine + path.replace(':productId', product.id));
      if (session) session.auth(req);
      if (method === 'post') {
        req.send({ name: 'New fan design', categoryId: product.categoryId, status: 'DRAFT' });
      }
      if (method === 'patch') req.send({ name: 'Changed fan design', version: product.version });

      const before = method === 'get' ? undefined : await productState();
      const res = await req.expect(role === 'GUEST' ? 401 : 403);
      expect(res.body.code).toBe(
        role === 'GUEST' ? 'ERR-AUTH-01' : role === 'LOCKED' ? 'ERR-AUTH-08' : 'ERR-AUTH-03',
      );
      if (before) expect(await productState()).toEqual(before);
    });

    it.each(ownedOperations)(
      'returns ERR-PROD-04 when another approved Artisan tries to %s a product',
      async (method) => {
        const artisan = await loginAs('ARTISAN');
        const req = artisan.auth(request(app)[method](`${mine}/${product.id}`));
        if (method === 'patch') req.send({ name: 'Changed fan design', version: product.version });

        const before = await productState();
        const res = await req.expect(404);
        expect(res.body.code).toBe('ERR-PROD-04');
        expect(await productState()).toEqual(before);
        expect(await prisma.product.findUnique({ where: { id: product.id } })).toEqual(product);
      },
    );
  });

  describe('P01 public product visibility', () => {
    const states = [
      'draft',
      'hidden',
      'unpublished showroom',
      'locked owner',
      'pending owner',
    ] as const;
    const viewers = ['guest', 'owner'] as const;

    it.each(states.flatMap((state) => viewers.map((viewer) => [state, viewer] as const)))(
      'conceals a product in state "%s" from the %s in detail and catalog',
      async (state, viewer) => {
        const owner = await loginAs('ARTISAN');
        const category = await prisma.category.create({
          data: { name: `Product permission ${randomUUID()}`, sortOrder: 1 },
        });
        const showroom = await prisma.showroom.update({
          where: { ownerId: owner.user.id },
          data: {
            status: state === 'unpublished showroom' ? 'DRAFT' : 'PUBLISHED',
            slug: `prod-${randomUUID()}`,
          },
        });
        const product = await createProduct({
          showroomId: showroom.id,
          categoryId: category.id,
          status: state === 'draft' ? 'DRAFT' : state === 'hidden' ? 'HIDDEN' : 'PUBLIC',
          referencePrice: 20000,
          publishedAt: state === 'draft' ? null : new Date(),
        });
        const visibleShowroom = await createShowroom({
          status: 'PUBLISHED',
          slug: `prod-${randomUUID()}`,
        });
        const visible = await createProduct({
          showroomId: visibleShowroom.id,
          categoryId: category.id,
          status: 'PUBLIC',
          referencePrice: 25000,
          publishedAt: new Date(),
        });
        if (state === 'locked owner') {
          await prisma.user.update({ where: { id: owner.user.id }, data: { status: 'LOCKED' } });
        }
        if (state === 'pending owner') {
          await prisma.artisanProfile.update({
            where: { userId: owner.user.id },
            data: { status: 'PENDING' },
          });
        }

        const detail = request(app).get(`${catalog}/${product.id}`);
        const list = request(app).get(catalog).query({ categoryId: category.id });
        if (viewer === 'owner') {
          owner.auth(detail);
          owner.auth(list);
        }

        const missing = await detail.expect(404);
        expect(missing.body.code).toBe('ERR-PROD-04');
        const res = await list.expect(200);
        expect(res.body.items).toEqual([expect.objectContaining({ id: visible.id })]);
        expect(res.body.meta.total).toBe(1);
      },
    );
  });
});
