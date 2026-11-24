import type { News } from '@prisma/client';
import type { Schema } from '../../contract';
import type { ImageRef } from '../media';

function publicFields(row: News) {
  if (!row.type || !row.publishedAt || !row.content) throw new Error('Incomplete published news');
  return {
    id: row.id,
    title: row.title,
    type: row.type,
    publishedAt: row.publishedAt.toISOString(),
    isPinned: row.isPinned,
  };
}
export function listItem(row: News, images: ImageRef[]): Schema<'NewsListItem'> {
  return {
    ...publicFields(row),
    excerpt: Array.from(row.content!).slice(0, 160).join(''),
    coverImage: images[0],
  };
}
export function detail(row: News, images: ImageRef[]): Schema<'NewsDetail'> {
  return { ...publicFields(row), content: row.content!, images };
}
export function adminItem(row: News, images: ImageRef[]): Schema<'NewsAdminItem'> {
  return {
    id: row.id,
    title: row.title,
    status: row.status,
    type: row.type ?? undefined,
    content: row.content ?? undefined,
    images,
    isPinned: row.isPinned,
    pinnedAt: row.pinnedAt?.toISOString(),
    publishedAt: row.publishedAt?.toISOString(),
    version: row.version,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}
