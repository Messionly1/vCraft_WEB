import type { MediaAsset } from '@prisma/client';
import type { Schema } from '../../contract';
import type {
  BoardRow,
  DetailRow,
  DispatchBoardRow,
  MyQuoteRequestRow,
  OwnerDetailRow,
} from './rfq.repository';
import { toImageRef } from '../media';

export type ViewerClass = Schema<'ViewerClass'>;

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

export function toDispatchItem(row: DispatchBoardRow): Schema<'DispatchItem'> {
  if (row.quantity == null || row.bidDeadline == null || row.deliveryDeadline == null) {
    throw new Error(`Published quote request ${row.id} is missing required dispatch fields.`);
  }
  return {
    id: row.id,
    title: row.title,
    buyerName: row.buyer.displayName,
    ...(row.category ? { category: row.category } : {}),
    quantity: row.quantity,
    status: row.status,
    ...(row.cancelledBy ? { cancelledBy: row.cancelledBy } : {}),
    bidCount: row.bidCount,
    bidDeadline: dateOnly(row.bidDeadline),
    deliveryDeadline: dateOnly(row.deliveryDeadline),
    ...(row.postedAt ? { postedAt: row.postedAt.toISOString() } : {}),
    ...(row.acceptedAt
      ? {
          allotments: row.allotments.map((item) => {
            const showroomName = item.artisan.showroom?.name;
            if (!showroomName)
              throw new Error(`Allotment for request ${row.id} has no workshop name.`);
            return {
              artisanName: showroomName,
              quantity: item.quantity,
              status: item.status,
              progressPercent: item.progressPercent,
              batchCount: item._count.batches,
            };
          }),
        }
      : {}),
  };
}

function isAcceptingBids(status: BoardRow['status'], bidClosesAt: Date | null, now: Date): boolean {
  return (status === 'SENT' || status === 'BIDDING') && bidClosesAt != null && now < bidClosesAt;
}

function summaryInvariant(row: BoardRow): asserts row is BoardRow & {
  quantity: number;
  bidDeadline: Date;
} {
  if (row.quantity == null || row.bidDeadline == null) {
    throw new Error(`Published quote request ${row.id} is missing required board fields.`);
  }
}

export function toQuoteRequestSummary(
  row: BoardRow,
  now: Date = new Date(),
  artisan?: { isMatch: boolean; hasMyBid: boolean },
): Schema<'QuoteRequestSummary'> {
  summaryInvariant(row);
  return {
    id: row.id,
    title: row.title,
    ...(row.category ? { category: row.category } : {}),
    quantity: row.quantity,
    bidDeadline: dateOnly(row.bidDeadline),
    status: row.status,
    bidCount: row.bidCount,
    isAcceptingBids: isAcceptingBids(row.status, row.bidClosesAt, now),
    ...(row.postedAt ? { postedAt: row.postedAt.toISOString() } : {}),
    ...(artisan ? { isMatch: artisan.isMatch, hasMyBid: artisan.hasMyBid } : {}),
  };
}

type DetailSource = DetailRow | (OwnerDetailRow & { bids?: never });

function allowedActions(
  row: DetailSource,
  viewerClass: ViewerClass,
  accepting: boolean,
): Schema<'QuoteRequestDetail'>['allowedActions'] {
  if (viewerClass === 'V1') {
    if (row.status === 'DRAFT') return ['EDIT', 'DELETE', 'PUBLISH'];
    if (row.status === 'SENT') return ['EDIT', 'CANCEL'];
    if (row.status === 'BIDDING') return ['CANCEL', 'ACCEPT'];
  }
  const bid = 'bids' in row ? row.bids?.[0] : undefined;
  if (viewerClass === 'V3' && accepting) {
    return bid?.status === 'WITHDRAWN' ? ['RESUBMIT_BID'] : ['REVISE_BID', 'WITHDRAW_BID'];
  }
  if (viewerClass === 'V4' && accepting) return ['SUBMIT_BID'];
  if (viewerClass === 'V5') return ['ADMIN_CANCEL'];
  if (viewerClass === 'V6') return ['ADMIN_VIEW_BIDS'];
  return [];
}

export interface DetailMapperOptions {
  isMatch?: boolean;
  referenceProductIsPublic?: boolean;
  attachments?: Schema<'FileRef'>[];
}

export function toFileRefs(attachments: MediaAsset[]): Schema<'FileRef'>[] {
  return attachments.map(({ id, kind, originalName, mimeType, sizeBytes, ...asset }) => ({
    id,
    kind,
    originalName,
    mimeType,
    sizeBytes,
    ...(kind === 'IMAGE'
      ? { image: toImageRef({ id, ...asset }) }
      : { url: `/api/v1/media/${id}/file` }),
  }));
}

export function toQuoteRequestDetail(
  row: DetailSource,
  viewerClass: ViewerClass,
  options: DetailMapperOptions = {},
  now: Date = new Date(),
): Schema<'QuoteRequestDetail'> {
  const accepting = isAcceptingBids(row.status, row.bidClosesAt, now);
  const seesD2 = viewerClass !== 'V8';
  const seesD4D5 = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'].includes(viewerClass);
  const seesContact = ['V1', 'V2', 'V6'].includes(viewerClass);
  const seesAllotmentCount =
    row.acceptedAt != null && ['V1', 'V2', 'V3', 'V4', 'V6', 'V7'].includes(viewerClass);
  const seesCancellation = ['V1', 'V3', 'V6'].includes(viewerClass);
  const bid = 'bids' in row ? row.bids?.[0] : undefined;
  const bidVersion = bid?.versions[0];

  return {
    viewerClass,
    id: row.id,
    title: row.title,
    ...(row.category ? { category: row.category } : {}),
    ...(row.quantity != null ? { quantity: row.quantity } : {}),
    ...(row.bidDeadline ? { bidDeadline: dateOnly(row.bidDeadline) } : {}),
    status: row.status,
    bidCount: row.bidCount,
    isAcceptingBids: accepting,
    ...(row.postedAt ? { postedAt: row.postedAt.toISOString() } : {}),
    ...(seesD2 && row.description != null ? { description: row.description } : {}),
    ...(seesD2 && row.deliveryDeadline ? { deliveryDeadline: dateOnly(row.deliveryDeadline) } : {}),
    ...(seesD2 && row.referenceProductName
      ? {
          referenceProduct: {
            name: row.referenceProductName,
            ...(row.referenceProductId && options.referenceProductIsPublic
              ? { id: row.referenceProductId }
              : {}),
          },
        }
      : {}),
    ...(seesD2 ? { stages: row.stages.map(({ id, name }) => ({ id, name })) } : {}),
    ...(seesD4D5 ? { buyerName: row.buyer.displayName } : {}),
    ...(seesD4D5 && options.attachments ? { attachments: options.attachments } : {}),
    ...(seesD4D5 && row.budget != null ? { budget: Number(row.budget) } : {}),
    ...(seesContact
      ? {
          buyerContact: {
            email: row.buyer.email,
            ...(row.buyer.phone ? { phone: row.buyer.phone } : {}),
          },
        }
      : {}),
    ...(seesAllotmentCount ? { allotmentCount: row.allotmentCount } : {}),
    ...((viewerClass === 'V2' || viewerClass === 'V3') && bid && bidVersion
      ? {
          myBid: {
            id: bid.id,
            status: bid.status,
            currentVersion: bid.currentVersion,
            unitPrice: bidVersion.unitPrice,
            quantity: bidVersion.quantity,
            completionDate: dateOnly(bidVersion.completionDate),
            ...(bid.allotment ? { allotmentId: bid.allotment.id } : {}),
          },
        }
      : {}),
    ...(['V2', 'V3', 'V4'].includes(viewerClass) && options.isMatch != null
      ? { isMatch: options.isMatch }
      : {}),
    ...(seesCancellation && row.cancelledBy ? { cancelledBy: row.cancelledBy } : {}),
    ...(seesCancellation && row.cancelReason ? { cancelReason: row.cancelReason } : {}),
    ...(['V1', 'V2', 'V6'].includes(viewerClass) && row.acceptedAt
      ? { acceptedAt: row.acceptedAt.toISOString() }
      : {}),
    ...(viewerClass === 'V1'
      ? { version: row.version, updatedAt: row.updatedAt.toISOString() }
      : {}),
    allowedActions: allowedActions(row, viewerClass, accepting),
  };
}

export function toOwnerDetail(
  row: OwnerDetailRow,
  attachments: MediaAsset[],
  now: Date = new Date(),
): Schema<'QuoteRequestDetail'> {
  return toQuoteRequestDetail(
    row,
    'V1',
    {
      referenceProductIsPublic: row.referenceProductId != null,
      attachments: toFileRefs(attachments),
    },
    now,
  );
}

export function toMyQuoteRequestItem(row: MyQuoteRequestRow): Schema<'MyQuoteRequestItem'> {
  return {
    id: row.id,
    title: row.title,
    ...(row.category ? { category: row.category } : {}),
    ...(row.quantity != null ? { quantity: row.quantity } : {}),
    ...(row.bidDeadline ? { bidDeadline: dateOnly(row.bidDeadline) } : {}),
    status: row.status,
    bidCount: row.bidCount,
    ...(row.cancelledBy ? { cancelledBy: row.cancelledBy } : {}),
    ...(row.cancelReason ? { cancelReason: row.cancelReason } : {}),
    updatedAt: row.updatedAt.toISOString(),
  };
}
