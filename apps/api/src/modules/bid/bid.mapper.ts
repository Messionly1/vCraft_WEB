import type { Schema } from '../../contract';
import * as media from '../media';
import type { BidDetailRow, CompareRow, MyBidRow } from './bid.repository';

const dateOnly = (value: Date) => value.toISOString().slice(0, 10);

function showroomRef(row: BidDetailRow['artisan'] | CompareRow['artisan']): Schema<'ShowroomRef'> {
  const showroom = row.showroom;
  if (!showroom) throw new Error('Approved artisan has no showroom');
  return {
    id: showroom.id,
    name: showroom.name,
    ...(showroom.status === 'PUBLISHED' && row.status === 'ACTIVE' && showroom.slug
      ? { slug: showroom.slug }
      : {}),
  };
}

function channel(row: BidDetailRow): Schema<'ChannelState'> {
  if (row.quoteRequest.status === 'CANCELLED') {
    return { isOpen: false, readOnlyReason: 'REQUEST_CANCELLED' };
  }
  if (row.quoteRequest.status === 'EXPIRED') {
    return { isOpen: false, readOnlyReason: 'REQUEST_EXPIRED' };
  }
  if (row.status === 'WITHDRAWN') return { isOpen: false, readOnlyReason: 'BID_WITHDRAWN' };
  if (row.status === 'REJECTED') return { isOpen: false, readOnlyReason: 'BID_REJECTED' };
  if (row.status === 'VOID') return { isOpen: false, readOnlyReason: 'BID_VOID' };
  if (row.allotment?.status === 'DELIVERED') {
    return { isOpen: false, readOnlyReason: 'ALLOTMENT_DELIVERED' };
  }
  return { isOpen: true };
}

export async function toBidDetail(
  row: BidDetailRow,
  viewerId: string,
  includeBuyerContact = false,
): Promise<Schema<'BidDetail'>> {
  const images = await media.listFor(
    'BID_VERSION',
    row.versions.map((version) => version.id),
  );
  return {
    id: row.id,
    quoteRequest: {
      id: row.quoteRequest.id,
      title: row.quoteRequest.title,
      status: row.quoteRequest.status,
      quantity: row.quoteRequest.quantity!,
      ...(row.quoteRequest.bidDeadline
        ? { bidDeadline: dateOnly(row.quoteRequest.bidDeadline) }
        : {}),
      ...(row.quoteRequest.deliveryDeadline
        ? { deliveryDeadline: dateOnly(row.quoteRequest.deliveryDeadline) }
        : {}),
      buyerName: row.quoteRequest.buyer.displayName,
    },
    artisan: showroomRef(row.artisan),
    status: row.status,
    currentVersion: row.currentVersion,
    ...(row.acceptedVersion != null ? { acceptedVersion: row.acceptedVersion } : {}),
    firstSubmittedAt: row.firstSubmittedAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
    versions: row.versions.map((version) => ({
      versionNo: version.versionNo,
      unitPrice: version.unitPrice,
      quantity: version.quantity,
      totalAmount: version.unitPrice * version.quantity,
      completionDate: dateOnly(version.completionDate),
      ...(version.note != null ? { note: version.note } : {}),
      sampleImages: images.get(version.id) ?? [],
      createdAt: version.createdAt.toISOString(),
      isCurrent: version.versionNo === row.currentVersion,
      isAccepted: version.versionNo === row.acceptedVersion,
    })),
    channel: channel(row),
    ...(row.allotment ? { allotmentId: row.allotment.id } : {}),
    ...((includeBuyerContact || viewerId === row.artisanId) && row.status === 'ACCEPTED'
      ? {
          buyerContact: {
            email: row.quoteRequest.buyer.email,
            ...(row.quoteRequest.buyer.phone ? { phone: row.quoteRequest.buyer.phone } : {}),
          },
        }
      : {}),
  };
}

export function toCompareRow(
  row: CompareRow,
  deliveryDeadline: Date | null,
): Schema<'BidCompareRow'> {
  const version = row.versions[0];
  if (!version) throw new Error('Bid has no current version');
  return {
    id: row.id,
    artisan: showroomRef(row.artisan),
    status: row.status,
    currentVersion: row.currentVersion,
    unitPrice: version.unitPrice,
    quantity: version.quantity,
    totalAmount: version.unitPrice * version.quantity,
    completionDate: dateOnly(version.completionDate),
    isLate: Boolean(deliveryDeadline && version.completionDate > deliveryDeadline),
    ...(version.note != null ? { note: version.note } : {}),
    firstSubmittedAt: row.firstSubmittedAt.toISOString(),
  };
}

export function toMyBidItem(row: MyBidRow): Schema<'MyBidItem'> {
  const version = row.versions[0];
  if (!version) throw new Error('Bid has no current version');
  return {
    id: row.id,
    quoteRequest: {
      id: row.quoteRequest.id,
      title: row.quoteRequest.title,
      status: row.quoteRequest.status,
      ...(row.quoteRequest.cancelledBy ? { cancelledBy: row.quoteRequest.cancelledBy } : {}),
      ...(row.quoteRequest.cancelReason ? { cancelReason: row.quoteRequest.cancelReason } : {}),
    },
    status: row.status,
    currentVersion: row.currentVersion,
    unitPrice: version.unitPrice,
    quantity: version.quantity,
    completionDate: dateOnly(version.completionDate),
    ...(row.allotment ? { allotmentId: row.allotment.id } : {}),
    updatedAt: row.updatedAt.toISOString(),
  };
}
