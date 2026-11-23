import type { MediaAsset } from '@prisma/client';
import type { Schema } from '../../contract';
import { toImageRef } from '../media';
import type { OwnerDetailRow } from './rfq.repository';

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function allowedActions(row: OwnerDetailRow): Schema<'QuoteRequestDetail'>['allowedActions'] {
  if (row.status === 'DRAFT') return ['EDIT', 'DELETE', 'PUBLISH'];
  if (row.status === 'SENT') return ['EDIT', 'CANCEL'];
  if (row.status === 'BIDDING') return ['CANCEL', 'ACCEPT'];
  return [];
}

export function toOwnerDetail(
  row: OwnerDetailRow,
  attachments: MediaAsset[],
  now: Date = new Date(),
): Schema<'QuoteRequestDetail'> {
  const isAcceptingBids =
    (row.status === 'SENT' || row.status === 'BIDDING') &&
    row.bidClosesAt != null &&
    now < row.bidClosesAt;
  return {
    viewerClass: 'V1',
    id: row.id,
    title: row.title,
    status: row.status,
    bidCount: row.bidCount,
    isAcceptingBids,
    allowedActions: allowedActions(row),
    version: row.version,
    updatedAt: row.updatedAt.toISOString(),
    buyerName: row.buyer.displayName,
    buyerContact: {
      email: row.buyer.email,
      ...(row.buyer.phone ? { phone: row.buyer.phone } : {}),
    },
    attachments: attachments.map(({ id, kind, originalName, mimeType, sizeBytes, ...asset }) => ({
      id,
      kind,
      originalName,
      mimeType,
      sizeBytes,
      ...(kind === 'IMAGE'
        ? { image: toImageRef({ id, ...asset }) }
        : { url: `/api/v1/media/${id}/file` }),
    })),
    ...(row.category ? { category: row.category } : {}),
    ...(row.quantity != null ? { quantity: row.quantity } : {}),
    ...(row.description != null ? { description: row.description } : {}),
    ...(row.budget != null ? { budget: Number(row.budget) } : {}),
    ...(row.bidDeadline ? { bidDeadline: dateOnly(row.bidDeadline) } : {}),
    ...(row.deliveryDeadline ? { deliveryDeadline: dateOnly(row.deliveryDeadline) } : {}),
    ...(row.postedAt ? { postedAt: row.postedAt.toISOString() } : {}),
    ...(row.referenceProductName
      ? {
          referenceProduct: {
            name: row.referenceProductName,
            ...(row.referenceProductId ? { id: row.referenceProductId } : {}),
          },
        }
      : {}),
    stages: row.stages.map(({ id, name }) => ({ id, name })),
  };
}
