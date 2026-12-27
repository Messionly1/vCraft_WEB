import type { Schema } from '../../contract';
import { vnDate } from '../../shared/time/vn';
import type { BatchRef } from '../batch';
import type { AllotmentRow } from './rfq.repository';

const dateOnly = (value: Date) => value.toISOString().slice(0, 10);

function artisanRef(row: AllotmentRow): Schema<'ShowroomRef'> {
  const showroom = row.artisan.showroom;
  if (!showroom) throw new Error(`Allotment ${row.id} has no artisan showroom`);
  return {
    id: showroom.id,
    name: showroom.name,
    ...(showroom.status === 'PUBLISHED' && row.artisan.status === 'ACTIVE' && showroom.slug
      ? { slug: showroom.slug }
      : {}),
  };
}

function overdue(row: Pick<AllotmentRow, 'status' | 'committedDate'>, now: Date): boolean {
  return (
    !['HANDED_OVER', 'DELIVERED'].includes(row.status) && vnDate(now) > dateOnly(row.committedDate)
  );
}

export function toAllotment(
  row: AllotmentRow,
  batchRefs: Map<string, BatchRef>,
  viewer: { id: string; role: string },
  now: Date = new Date(),
): Schema<'Allotment'> {
  return {
    id: row.id,
    quoteRequest: {
      id: row.quoteRequest.id,
      title: row.quoteRequest.title,
      status: row.quoteRequest.status,
    },
    bidId: row.bidId,
    bidVersionNo: row.bidVersionNo,
    artisan: artisanRef(row),
    quantity: row.quantity,
    unitPrice: row.unitPrice,
    totalAmount: row.quantity * row.unitPrice,
    committedDate: dateOnly(row.committedDate),
    status: row.status,
    progressPercent: row.progressPercent,
    isOverdue: overdue(row, now),
    ...(row.startedAt ? { startedAt: row.startedAt.toISOString() } : {}),
    ...(row.handedOverAt ? { handedOverAt: row.handedOverAt.toISOString() } : {}),
    ...(row.handoverNote ? { handoverNote: row.handoverNote } : {}),
    ...(row.deliveredAt ? { deliveredAt: row.deliveredAt.toISOString() } : {}),
    progressUpdates: row.progressUpdates.map((update) => ({
      id: update.id,
      percent: update.percent,
      ...(update.note ? { note: update.note } : {}),
      createdAt: update.createdAt.toISOString(),
    })),
    batches: row.batches.flatMap(({ batchId }) => {
      const ref = batchRefs.get(batchId);
      return ref ? [{ ...ref }] : [];
    }),
    ...(viewer.role === 'ADMIN' || (viewer.role === 'ARTISAN' && viewer.id === row.artisanId)
      ? {
          buyerContact: {
            email: row.quoteRequest.buyer.email,
            ...(row.quoteRequest.buyer.phone ? { phone: row.quoteRequest.buyer.phone } : {}),
          },
        }
      : {}),
  };
}

export function toAllotmentListItem(
  row: {
    id: string;
    quoteRequest: { id: string; title: string; status: AllotmentRow['quoteRequest']['status'] };
    quantity: number;
    unitPrice: number;
    committedDate: Date;
    status: AllotmentRow['status'];
    progressPercent: number;
  },
  now: Date = new Date(),
): Schema<'AllotmentListItem'> {
  return {
    id: row.id,
    quoteRequest: row.quoteRequest,
    quantity: row.quantity,
    unitPrice: row.unitPrice,
    committedDate: dateOnly(row.committedDate),
    status: row.status,
    progressPercent: row.progressPercent,
    isOverdue: overdue(row, now),
  };
}
