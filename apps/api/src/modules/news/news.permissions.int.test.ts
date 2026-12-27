import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { PERMISSION_CLASSES, denialFor, describeDb, loginAs, sessionFor } from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

const app = createApp();
const publicPath = '/api/v1/news';
const adminPath = '/api/v1/admin/news';
const article = {
  title: 'Workshop opening announcement',
  type: 'EVENT',
  status: 'PUBLISHED',
  content: 'The workshop will open for village visitors.',
} as const;

describeDb('NEWS permissions', () => {
  beforeAll(connectRedis);
  afterAll(async () => {
    redis.disconnect();
    await prisma.$disconnect();
  });

  let publishedId: string;
  let draftId: string;
  beforeAll(async () => {
    const { user } = await loginAs('ADMIN');
    publishedId = (
      await prisma.news.create({ data: { ...article, authorId: user.id, publishedAt: new Date() } })
    ).id;
    draftId = (
      await prisma.news.create({ data: { title: 'Unpublished announcement', authorId: user.id } })
    ).id;
  });

  it.each(PERMISSION_CLASSES)('P03 · %s sees only published news', async (role) => {
    const session = await sessionFor(role);
    const list = request(app).get(publicPath);
    const published = request(app).get(publicPath + '/' + publishedId);
    const draft = request(app).get(publicPath + '/' + draftId);
    for (const req of [list, published, draft]) session?.auth(req);
    expect((await list.expect(200)).body.items).toEqual([
      expect.objectContaining({ id: publishedId }),
    ]);
    expect((await published.expect(200)).body.id).toBe(publishedId);
    expect((await draft.expect(404)).body.code).toBe('ERR-NEWS-04');
  });

  it.each(PERMISSION_CLASSES.filter((role) => role !== 'ADMIN'))(
    'P31 · %s refused',
    async (role) => {
      const session = await sessionFor(role);
      const detail = adminPath + '/' + publishedId;
      for (const req of [
        request(app).get(adminPath),
        request(app).get(detail),
        request(app).post(adminPath).send(article),
        request(app)
          .patch(detail)
          .send({ ...article, version: 1 }),
        request(app).delete(detail),
        request(app)
          .put(detail + '/pin')
          .send({ isPinned: true }),
      ]) {
        session?.auth(req);
        expect((await req.expect(denialFor(role).status)).body.code).toBe(denialFor(role).code);
      }
    },
  );

  it('P31 · Admin can create, update, pin and delete news', async () => {
    const { auth } = await loginAs('ADMIN');
    const { body } = await auth(request(app).post(adminPath)).send(article).expect(201);
    const detail = adminPath + '/' + body.id;
    await auth(request(app).patch(detail))
      .send({ ...article, version: body.version, title: 'Updated workshop announcement' })
      .expect(200);
    expect(
      (
        await auth(request(app).put(detail + '/pin'))
          .send({ isPinned: true })
          .expect(200)
      ).body.isPinned,
    ).toBe(true);
    await auth(request(app).delete(detail)).expect(204);
  });
});
