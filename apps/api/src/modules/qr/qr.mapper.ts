import type { Schema } from '../../contract';
import { batchPublicUrl } from '../batch/batch.code';
import { toImageRef, type ImageRef } from '../media';
import type { BatchTraceRow, RecentBatchRow } from './qr.repository';

const toDateString = (date: Date): string => date.toISOString().slice(0, 10);

export function toRecentBatch({ code, status, product }: RecentBatchRow): Schema<'RecentBatch'> {
  return { code, productName: product.name, status, publicUrl: batchPublicUrl(code) };
}

export function toBatchTrace(
  row: BatchTraceRow,
  thumbnail: ImageRef | undefined,
  milestoneImages: ReadonlyMap<string, ImageRef[]>,
): Schema<'BatchTrace'> {
  const { showroom, product } = row;
  const { owner, coverImage } = showroom;
  const showLinks =
    showroom.status === 'PUBLISHED' &&
    owner.status === 'ACTIVE' &&
    owner.artisanProfile?.status === 'APPROVED';

  return {
    showroom: {
      name: showroom.name,
      isSuspended: owner.status === 'LOCKED',
      ...(showLinks && {
        id: showroom.id,
        ...(showroom.slug !== null && { slug: showroom.slug }),
        ...(showroom.latitude !== null && { latitude: showroom.latitude.toNumber() }),
        ...(showroom.longitude !== null && { longitude: showroom.longitude.toNumber() }),
      }),
      ...(coverImage?.kind === 'IMAGE' &&
        coverImage.visibility === 'PUBLIC' && { coverImage: toImageRef(coverImage) }),
      ...(showroom.story && { storyExcerpt: Array.from(showroom.story).slice(0, 300).join('') }),
      certificates: showroom.certificates.map(({ name, issuer, issuedYear }) => ({
        name,
        ...(issuer !== null && { issuer }),
        ...(issuedYear !== null && { issuedYear }),
      })),
    },
    product: {
      name: product.name,
      ...(showLinks && product.status === 'PUBLIC' && { id: product.id }),
      ...(thumbnail && !thumbnail.isPrivate && { thumbnail }),
    },
    batch: {
      code: row.code,
      quantity: row.quantity,
      startDate: toDateString(row.startDate),
      status: row.status,
      ...(row.status === 'COMPLETED' &&
        row.completedDate !== null && { completedDate: toDateString(row.completedDate) }),
      ...(row.note !== null && { note: row.note }),
    },
    milestones: row.milestones.map((milestone) => ({
      id: milestone.id,
      ...(milestone.stageId !== null && { stageId: milestone.stageId }),
      stageName: milestone.stageName,
      performedDate: toDateString(milestone.performedDate),
      description: milestone.description,
      images: (milestoneImages.get(milestone.id) ?? []).filter((image) => !image.isPrivate),
      createdAt: milestone.createdAt.toISOString(),
    })),
  };
}
