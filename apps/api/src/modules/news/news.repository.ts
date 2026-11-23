import type { Prisma } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';
import { lockRow } from '../../shared/db/tx';
import { newsErrors } from './news.errors';

const publicOrder: Prisma.NewsOrderByWithRelationInput[] = [
  { isPinned: 'desc' },
  { pinnedAt: 'desc' },
  { publishedAt: 'desc' },
  { id: 'asc' },
];
export function findPublic(take: number, skip = 0, type?: Prisma.NewsWhereInput['type']) {
  return prisma.news.findMany({
    where: { status: 'PUBLISHED', type },
    orderBy: publicOrder,
    take,
    skip,
  });
}
export function findAdmin(where: Prisma.NewsWhereInput, skip: number, take: number) {
  return prisma.news.findMany({
    where,
    skip,
    take,
    orderBy: [{ updatedAt: 'desc' }, { id: 'asc' }],
  });
}
export const count = (where: Prisma.NewsWhereInput) => prisma.news.count({ where });
export const find = (id: string, published: boolean) =>
  prisma.news.findFirst({ where: { id, status: published ? 'PUBLISHED' : undefined } });

export async function locked(tx: Tx, id: string) {
  if (!(await lockRow(tx, 'News', id))) throw newsErrors.create('ERR-NEWS-04');
  return tx.news.findUniqueOrThrow({ where: { id } });
}
export async function lockPins(tx: Tx) {
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended('news:pin', 0))`;
}
export const countPins = (tx: Tx) => tx.news.count({ where: { isPinned: true } });
export const insert = (tx: Tx, data: Prisma.NewsUncheckedCreateInput) => tx.news.create({ data });
export const change = (tx: Tx, id: string, data: Prisma.NewsUpdateInput) =>
  tx.news.update({ where: { id }, data: { ...data, version: { increment: 1 } } });
export const remove = (tx: Tx, id: string) => tx.news.delete({ where: { id } });
export const attachments = (tx: Tx, ownerId: string) =>
  tx.mediaAttachment.findMany({
    where: { ownerType: 'NEWS', ownerId },
    orderBy: { position: 'asc' },
    include: { media: true },
  });
