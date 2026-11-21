import { Prisma, type AttachmentOwnerType, type MediaAsset } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';

export const unreferenced = {
  attachments: { none: {} },
  showroomCovers: { none: {} },
  artisanPortraits: { none: {} },
  certificates: { none: {} },
} satisfies Prisma.MediaAssetWhereInput;

export function createAsset(data: Prisma.MediaAssetUncheckedCreateInput) {
  return prisma.mediaAsset.create({ data });
}

export async function findProtectedAsset(id: string) {
  const asset = await prisma.mediaAsset.findUnique({
    where: { id },
    select: {
      kind: true,
      visibility: true,
      uploaderId: true,
      storageKey: true,
      originalName: true,
      attachments: { select: { ownerType: true, ownerId: true } },
      _count: { select: { showroomCovers: true, artisanPortraits: true, certificates: true } },
    },
  });
  if (!asset) return null;

  const { _count, ...fields } = asset;
  return {
    ...fields,
    hasForeignKeyReference: Object.values(_count).some((count) => count > 0),
  };
}

/** Ghi nhiều MediaAsset trong transaction của module gọi (ảnh hồ sơ đăng ký, prepareProfileImages) */
export function createAssets(tx: Tx, data: Prisma.MediaAssetCreateManyInput[]) {
  return tx.mediaAsset.createMany({ data });
}

export async function lockOwner(tx: Tx, ownerType: AttachmentOwnerType, ownerId: string) {
  // ownerId là khóa đa hình. Khóa cả danh sách rỗng để hai lần ghi đè không đan xen.
  const key = `media:${ownerType}:${ownerId.toLowerCase()}`;
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended(${key}, 0))`;
}

export async function lockAssets(tx: Tx, mediaIds: string[]) {
  if (mediaIds.length === 0) return;
  await tx.$queryRaw`
    SELECT id FROM "MediaAsset"
    WHERE id IN (${Prisma.join(mediaIds.map((id) => Prisma.sql`${id}::uuid`))})
    ORDER BY id FOR UPDATE
  `;
}

export function findAssets(tx: Tx, mediaIds: string[]) {
  return tx.mediaAsset.findMany({
    where: { id: { in: mediaIds } },
    select: { id: true, context: true, uploaderId: true },
  });
}

export async function findAttachedIds(tx: Tx, ownerType: AttachmentOwnerType, ownerId: string) {
  const rows = await tx.mediaAttachment.findMany({
    where: { ownerType, ownerId },
    select: { mediaId: true },
  });
  return rows.map(({ mediaId }) => mediaId);
}

export function deleteAttachments(tx: Tx, ownerType: AttachmentOwnerType, ownerId: string) {
  return tx.mediaAttachment.deleteMany({ where: { ownerType, ownerId } });
}

export function createAttachments(tx: Tx, data: Prisma.MediaAttachmentCreateManyInput[]) {
  return tx.mediaAttachment.createMany({ data });
}

export function markAttached(tx: Tx, mediaIds: string[]) {
  return tx.mediaAsset.updateMany({
    where: { id: { in: mediaIds } },
    data: { attachedAt: new Date() },
  });
}

export async function clearUnreferenced(tx: Tx, mediaIds: string[]) {
  if (mediaIds.length === 0) return;
  await tx.mediaAsset.updateMany({
    where: { id: { in: mediaIds }, ...unreferenced },
    data: { attachedAt: null },
  });
}

export async function claimImage(
  tx: Tx,
  mediaId: string,
  opts: Pick<Prisma.MediaAssetUncheckedCreateInput, 'context' | 'uploaderId'>,
) {
  const result = await tx.mediaAsset.updateMany({
    where: { id: mediaId, kind: 'IMAGE', ...opts },
    data: { attachedAt: new Date() },
  });
  return result.count === 1;
}

export function findImages(ownerType: AttachmentOwnerType, ownerIds: string[]) {
  type ImageRow = Pick<
    MediaAsset,
    'id' | 'width' | 'height' | 'createdAt' | 'storageKey' | 'visibility'
  > & { ownerId: string; alt: string | null };
  return prisma.$queryRaw<ImageRow[]>`
    SELECT attachment."ownerId", attachment.alt,
           media.id, media.width, media.height, media."createdAt", media."storageKey",
           media.visibility::text AS visibility
    FROM "MediaAttachment" AS attachment
    JOIN "MediaAsset" AS media ON media.id = attachment."mediaId"
    WHERE attachment."ownerType" = ${ownerType}::"AttachmentOwnerType"
      AND attachment."ownerId" IN (${Prisma.join(ownerIds.map((id) => Prisma.sql`${id}::uuid`))})
      AND media.kind = 'IMAGE'
    ORDER BY attachment.position
  `;
}

export function findOrphans(before: Date) {
  return prisma.mediaAsset.findMany({
    where: { ...unreferenced, attachedAt: null, createdAt: { lt: before } },
    select: { id: true },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
    take: 200,
  });
}

export async function findExistingAssetIds(ids: string[]) {
  return prisma.mediaAsset.findMany({ where: { id: { in: ids } }, select: { id: true } });
}

export function findUnreferencedAsset(tx: Tx, id: string, filter: Prisma.MediaAssetWhereInput) {
  return tx.mediaAsset.findFirst({
    where: { ...filter, ...unreferenced, id },
    select: { storageKey: true },
  });
}

export function deleteAsset(tx: Tx, id: string) {
  return tx.mediaAsset.delete({ where: { id } });
}
