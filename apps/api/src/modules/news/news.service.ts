import type { AuditAction, News } from '@prisma/client';
import type { Schema } from '../../contract';
import type { Tx } from '../../shared/db/prisma';
import { withTx } from '../../shared/db/tx';
import { PAGE_SIZE, skipTake, toPage } from '../../shared/http/pagination';
import { sysErrors } from '../../shared/http/sys.errors';
import { invalidate, invalidatePrefix } from '../../shared/redis/cache';
import { audit } from '../adm';
import { attach, detachAll, listFor, toImageRef, type ImageRef } from '../media';
import { newsErrors } from './news.errors';
import * as mapper from './news.mapper';
import * as repo from './news.repository';
import type { Input, Query } from './news.schemas';

async function withImages<T>(rows: News[], map: (row: News, images: ImageRef[]) => T) {
  const images = await listFor(
    'NEWS',
    rows.map((row) => row.id),
  );
  return rows.map((row) => map(row, images.get(row.id) ?? []));
}
export async function listHomeNews(n: number): Promise<Schema<'NewsListItem'>[]> {
  if (!Number.isFinite(n) || n < 1) return [];
  return withImages(await repo.findPublic(Math.floor(n)), mapper.listItem);
}
export async function listNews({ type, page }: Query) {
  const { skip, take } = skipTake(page, PAGE_SIZE.news);
  const [rows, total] = await Promise.all([
    repo.findPublic(take, skip, type),
    repo.count({ status: 'PUBLISHED', type }),
  ]);
  return toPage(await withImages(rows, mapper.listItem), total, page, take);
}
export async function listNewsAdmin({ status, type, page }: Query) {
  const { skip, take } = skipTake(page, PAGE_SIZE.admin);
  const where = { status, type };
  const [rows, total] = await Promise.all([repo.findAdmin(where, skip, take), repo.count(where)]);
  return toPage(await withImages(rows, mapper.adminItem), total, page, take);
}
async function read<T>(id: string, published: boolean, map: (row: News, images: ImageRef[]) => T) {
  const row = await repo.find(id, published);
  if (!row) throw newsErrors.create('ERR-NEWS-04');
  return (await withImages([row], map))[0];
}
export const getNews = (id: string) => read(id, true, mapper.detail);
export const getNewsAdmin = (id: string) => read(id, false, mapper.adminItem);

async function invalidateNews() {
  await Promise.all([invalidatePrefix('cache:news:'), invalidate('cache:home:public')]);
}
function log(tx: Tx, actorId: string, row: News, action: AuditAction) {
  return audit(tx, {
    actorId,
    action,
    targetType: 'NEWS',
    targetId: row.id,
    targetLabel: row.title,
  });
}
async function result(tx: Tx, row: News) {
  const attachments = await repo.attachments(tx, row.id);
  return mapper.adminItem(
    row,
    attachments.map(({ media, alt }) => toImageRef({ ...media, alt })),
  );
}
export async function save(actorId: string, input: Input, id?: string) {
  const item = await withTx(async (tx) => {
    const previous = id ? await repo.locked(tx, id) : undefined;
    if (previous && input.version !== previous.version) throw sysErrors.create('ERR-SYS-04');
    if (previous?.isPinned && input.status === 'DRAFT') throw newsErrors.create('ERR-NEWS-05');
    const data = {
      title: input.title,
      type: input.type ?? null,
      content: input.content ?? null,
      status: input.status,
      publishedAt: previous?.publishedAt ?? (input.status === 'PUBLISHED' ? new Date() : null),
    };
    const row = previous
      ? await repo.change(tx, previous.id, data)
      : await repo.insert(tx, { ...data, authorId: actorId });
    if (input.images)
      await attach(tx, 'NEWS', row.id, input.images, {
        uploaderId: actorId,
        context: 'NEWS',
        max: 10,
      });
    await log(tx, actorId, row, previous ? 'NEWS_UPDATE' : 'NEWS_CREATE');
    return result(tx, row);
  });
  await invalidateNews();
  return item;
}
export async function deleteNews(actorId: string, id: string) {
  await withTx(async (tx) => {
    const row = await repo.locked(tx, id);
    await detachAll(tx, 'NEWS', id);
    await repo.remove(tx, id);
    await log(tx, actorId, row, 'NEWS_DELETE');
  });
  await invalidateNews();
}
export async function setNewsPin(actorId: string, id: string, isPinned: boolean | undefined) {
  const outcome = await withTx(async (tx) => {
    await repo.lockPins(tx);
    const row = await repo.locked(tx, id);
    if (row.status !== 'PUBLISHED') throw newsErrors.create('ERR-NEWS-05');
    if (isPinned === undefined || isPinned === row.isPinned)
      return { item: await result(tx, row), changed: false };
    if (isPinned && (await repo.countPins(tx)) >= 3) throw newsErrors.create('ERR-NEWS-03');
    const updated = await repo.change(tx, id, { isPinned, pinnedAt: isPinned ? new Date() : null });
    await log(tx, actorId, row, isPinned ? 'NEWS_PIN' : 'NEWS_UNPIN');
    return { item: await result(tx, updated), changed: true };
  });
  if (outcome.changed) await invalidateNews();
  return outcome.item;
}
