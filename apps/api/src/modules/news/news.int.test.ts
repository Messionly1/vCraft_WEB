import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { beforeEach, expect, it, vi } from 'vitest';
import { createUser, describeDb, loginAs, resetDb } from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { invalidate, invalidatePrefix } from '../../shared/redis/cache';
import { listHomeNews } from './index';

vi.mock('../../shared/redis/cache', async (importOriginal) => ({
  ...(await importOriginal<typeof import('../../shared/redis/cache')>()),
  invalidate: vi.fn(),
  invalidatePrefix: vi.fn(),
}));
const app = createApp();
const http = request(app);
const publicPath = '/api/v1/news';
const path = '/api/v1/admin/news';
const draft = { title: 'Community announcement', status: 'DRAFT' };
const published = {
  ...draft,
  status: 'PUBLISHED',
  type: 'EVENT',
  content: 'Community news. '.repeat(15),
};

describeDb('community news', () => {
  beforeEach(async () => {
    await resetDb();
    vi.clearAllMocks();
  });

  it('publishes a draft, preserves its first publication date and writes an audit trail', async () => {
    const { auth, user } = await loginAs('ADMIN');
    const created = await auth(http.post(path)).send(draft).expect(201);
    const { id, version } = created.body;
    const url = path + '/' + id;
    const guestUrl = publicPath + '/' + id;
    const hidden = await http.get(guestUrl).expect(404);
    expect(hidden.body.code).toBe('ERR-NEWS-04');
    for (const other of ['bad-id', randomUUID()]) {
      expect((await http.get(publicPath + '/' + other).expect(404)).body).toEqual(hidden.body);
    }
    expect((await http.get(publicPath).expect(200)).body.items).toEqual([]);
    expect((await auth(http.get(url)).expect(200)).body).toEqual(created.body);
    expect((await auth(http.get(path)).query({ status: 'DRAFT' }).expect(200)).body.items).toEqual([
      created.body,
    ]);
    expect(
      (await auth(http.get(path)).query({ status: 'PUBLISHED' }).expect(200)).body.items,
    ).toEqual([]);
    const pin = (isPinned: boolean) => auth(http.put(url + '/pin')).send({ isPinned });
    expect((await pin(true).expect(409)).body.code).toBe('ERR-NEWS-05');

    const asset = await prisma.mediaAsset.create({
      data: {
        uploaderId: user.id,
        context: 'NEWS',
        visibility: 'PUBLIC',
        originalName: 'cover.png',
        mimeType: 'image/png',
        sizeBytes: 50,
        storageKey: randomUUID(),
      },
    });
    const live = await auth(http.patch(url))
      .send({ ...published, version, images: [{ mediaId: asset.id }] })
      .expect(200);
    const edited = await auth(http.patch(url))
      .send({ ...published, title: '  An updated title  ', version: live.body.version })
      .expect(200);
    expect(edited.body.publishedAt).toBe(live.body.publishedAt);
    expect(edited.body.title).toBe('An updated title');
    expect(
      (
        await auth(http.patch(url))
          .send({ ...published, version })
          .expect(409)
      ).body.code,
    ).toBe('ERR-SYS-04');
    const list = await http.get(publicPath).query({ type: 'EVENT' }).expect(200);
    expect(list.headers['cache-control']).toBe('public, max-age=30');
    expect(list.body.items[0]).toMatchObject({
      id,
      coverImage: { id: asset.id },
      excerpt: published.content.slice(0, 160),
    });
    expect(
      (await http.get(publicPath).query({ type: 'POWER_OUTAGE' }).expect(200)).body.items,
    ).toEqual([]);
    expect((await http.get(guestUrl).expect(200)).body.images[0].id).toBe(asset.id);
    const pinned = await pin(true).expect(200);
    expect(pinned.body.pinnedAt).toEqual(expect.any(String));
    expect((await pin(true).expect(200)).body).toEqual(pinned.body);
    expect(
      (
        await auth(http.put(url + '/pin'))
          .send({ isPinned: 'false' })
          .expect(200)
      ).body,
    ).toEqual(pinned.body);
    expect(
      (
        await auth(http.patch(url))
          .send({ ...draft, version: pinned.body.version })
          .expect(409)
      ).body.code,
    ).toBe('ERR-NEWS-05');
    const unpinned = await pin(false).expect(200);
    expect(unpinned.body.pinnedAt).toBeUndefined();
    expect((await pin(false).expect(200)).body).toEqual(unpinned.body);
    await pin(true).expect(200);
    await auth(http.delete(url)).expect(204);
    expect((await http.get(guestUrl).expect(404)).body).toEqual(hidden.body);
    expect(
      (
        await auth(http.patch(url))
          .send({ ...draft, version })
          .expect(404)
      ).body.code,
    ).toBe('ERR-NEWS-04');
    expect(await prisma.mediaAttachment.count({ where: { ownerId: id } })).toBe(0);
    expect(
      (await prisma.mediaAsset.findUniqueOrThrow({ where: { id: asset.id } })).attachedAt,
    ).toBeNull();
    const audit = await prisma.auditLog.findMany({
      where: { actorId: user.id, targetId: id },
      orderBy: { createdAt: 'asc' },
    });
    expect(audit.map((row) => row.action)).toEqual([
      'NEWS_CREATE',
      'NEWS_UPDATE',
      'NEWS_UPDATE',
      'NEWS_PIN',
      'NEWS_UNPIN',
      'NEWS_PIN',
      'NEWS_DELETE',
    ]);
    expect(audit.at(-1)?.targetLabel).toBe(edited.body.title);
    expect(invalidate).toHaveBeenCalledWith('cache:home:public');
    expect(invalidatePrefix).toHaveBeenCalledWith('cache:news:');
    expect(invalidate).toHaveBeenCalledTimes(audit.length);
  });

  it('saves a draft with only a valid title, even if the content is still short', async () => {
    const { auth } = await loginAs('ADMIN');
    const res = await auth(http.post(path))
      .send({ ...draft, content: 'note' })
      .expect(201);
    expect(res.body).toMatchObject({ status: 'DRAFT', content: 'note' });
  });

  it('reports errors on the associated fields and rolls back failed media attachment', async () => {
    const { auth } = await loginAs('ADMIN');
    for (const [body, field, code] of [
      [{ ...draft, title: '    short    ' }, 'title', 'ERR-NEWS-01'],
      [{ ...published, type: 'OTHER' }, 'type', 'ERR-NEWS-02'],
      [{ ...published, type: undefined }, 'type', 'ERR-NEWS-02'],
      [{ ...published, content: '   short   ' }, 'content', 'ERR-NEWS-01'],
      [{ ...published, content: undefined }, 'content', 'ERR-NEWS-01'],
      [
        { ...draft, images: Array.from({ length: 11 }, () => ({ mediaId: randomUUID() })) },
        'images',
        'ERR-NEWS-01',
      ],
    ] as const) {
      const res = await auth(http.post(path)).send(body).expect(400);
      expect(res.body).toMatchObject({
        code,
        details: { fields: expect.arrayContaining([expect.objectContaining({ field, code })]) },
      });
    }
    expect(
      (
        await auth(http.post(path))
          .send({ ...draft, images: [{ mediaId: randomUUID() }] })
          .expect(400)
      ).body.code,
    ).toBe('ERR-MEDIA-10');
    expect((await http.get(publicPath).query({ type: 'OTHER' }).expect(400)).body.code).toBe(
      'ERR-NEWS-02',
    );
    expect(await prisma.news.count()).toBe(0);
    expect(await prisma.auditLog.count()).toBe(0);
    expect(invalidate).not.toHaveBeenCalled();
  });

  it('serializes competing pins and frees the slot when pinned news is deleted', async () => {
    const first = await loginAs('ADMIN');
    const second = await loginAs('ADMIN');
    const create = async (): Promise<string> =>
      (await first.auth(http.post(path)).send(published).expect(201)).body.id;
    const [oldest, next, left, right] = await Promise.all([create(), create(), create(), create()]);
    const pin = (id: string, session = first) =>
      session.auth(http.put(path + '/' + id + '/pin')).send({ isPinned: true });
    await Promise.all([pin(oldest).expect(200), pin(next, second).expect(200)]);
    const results = await Promise.all([pin(left), pin(right, second)]);
    expect(results.map((r) => r.status).sort()).toEqual([200, 409]);
    expect(results.find((r) => r.status === 409)?.body.code).toBe('ERR-NEWS-03');
    expect(await prisma.news.count({ where: { isPinned: true } })).toBe(3);
    const winner = results.find((r) => r.status === 200)?.body.id;
    const home = await listHomeNews(2);
    expect(home).toHaveLength(2);
    expect(home[0]?.id).toBe(winner);
    expect(home.every((item) => item.isPinned)).toBe(true);
    await first.auth(http.delete(path + '/' + oldest)).expect(204);
    await pin(winner === left ? right : left).expect(200);
  });

  it('paginates and orders public news independently of drafts and admin filters', async () => {
    const user = await createUser({ role: 'ADMIN' });
    await prisma.news.createMany({
      data: Array.from({ length: 12 }, (_, i) => ({
        authorId: user.id,
        title: 'Announcement ' + i,
        status: 'PUBLISHED' as const,
        type: 'EVENT' as const,
        content: published.content,
        publishedAt: new Date(2026, 0, i + 1),
      })),
    });
    const first = await http.get(publicPath).expect(200);
    expect(first.body.meta).toEqual({ page: 1, pageSize: 10, total: 12 });
    expect(first.body.items[0].title).toBe('Announcement 11');
    const last = await http.get(publicPath).query({ page: 2 }).expect(200);
    expect(last.body.items.map((row: { title: string }) => row.title)).toEqual([
      'Announcement 1',
      'Announcement 0',
    ]);
    const { auth } = await loginAs('ADMIN');
    expect(
      (await auth(http.get(path)).query({ status: 'bad', page: 'bad', type: 'bad' }).expect(200))
        .body.meta,
    ).toEqual({ page: 1, pageSize: 20, total: 12 });
  });

  it.each(['BUYER', 'ARTISAN'] as const)('blocks %s on all admin operations', async (role) => {
    const { auth } = await loginAs(role);
    const url = path + '/' + randomUUID();
    // Build each request lazily: a supertest Test starts its own server when created.
    for (const req of [
      () => http.get(path),
      () => http.post(path),
      () => http.get(url),
      () => http.patch(url),
      () => http.delete(url),
      () => http.put(url + '/pin'),
    ]) {
      expect((await auth(req()).expect(403)).body.code).toBe('ERR-AUTH-03');
    }
  });
});
