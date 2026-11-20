import type { Schema } from '../../contract';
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
    ...(row.stages.length ? { stages: row.stages.map(({ id, name }) => ({ id, name })) } : {}),
  };
}
