import { Prisma, type BidStatus } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';

export const bidDetailInclude = {
  quoteRequest: {
    include: { buyer: { select: { displayName: true, email: true, phone: true } } },
  },
  artisan: {
    select: {
      status: true,
      showroom: { select: { id: true, name: true, slug: true, status: true } },
    },
  },
  versions: { orderBy: { versionNo: 'desc' as const } },
  allotment: { select: { id: true, status: true } },
} satisfies Prisma.BidInclude;

export type BidDetailRow = Prisma.BidGetPayload<{ include: typeof bidDetailInclude }>;

export function findBidIdentity(bidId: string) {
  return prisma.bid.findUnique({
    where: { id: bidId },
    select: { id: true, quoteRequestId: true, artisanId: true },
  });
}

export function findBidMessageIdentity(bidId: string) {
  return prisma.bid.findUnique({
    where: { id: bidId },
    select: {
      id: true,
      quoteRequestId: true,
      artisanId: true,
      quoteRequest: { select: { buyerId: true } },
    },
  });
}

export function findAdminMessageContext(bidId: string) {
  return prisma.bid.findUnique({
    where: { id: bidId },
    select: {
      id: true,
      quoteRequest: { select: { status: true, title: true } },
    },
  });
}

export function findBidIdsForRequest(requestId: string) {
  return prisma.bid.findMany({
    where: { quoteRequestId: requestId },
    select: { id: true },
    orderBy: [{ firstSubmittedAt: 'asc' }, { id: 'asc' }],
  });
}

export function findMessageParticipants(tx: Tx, bidId: string) {
  return tx.bid.findUnique({
    where: { id: bidId },
    select: { artisanId: true, quoteRequest: { select: { buyerId: true } } },
  });
}

export function findBidMessages(bidId: string, before?: { id: string; createdAt: Date }) {
  return prisma.message.findMany({
    where: {
      bidId,
      ...(before
        ? {
            OR: [
              { createdAt: { lt: before.createdAt } },
              { createdAt: before.createdAt, id: { lt: before.id } },
            ],
          }
        : {}),
    },
    include: { sender: { select: { id: true, displayName: true, role: true } } },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    take: 51,
  });
}

export function findMessageCursor(bidId: string, messageId: string) {
  return prisma.message.findFirst({
    where: { id: messageId, bidId },
    select: { id: true, createdAt: true },
  });
}

export function findBidWithMessageState(tx: Tx, bidId: string) {
  return tx.bid.findUnique({
    where: { id: bidId },
    include: {
      quoteRequest: { select: { id: true, buyerId: true, title: true, status: true } },
      artisan: { select: { id: true, displayName: true, role: true } },
      allotment: { select: { status: true } },
    },
  });
}

export function createMessage(
  tx: Tx,
  bidId: string,
  senderId: string,
  content: string | undefined,
) {
  return tx.message.create({
    data: { bidId, senderId, content },
    include: { sender: { select: { id: true, displayName: true, role: true } } },
  });
}

export function findBidForWrite(tx: Tx, bidId: string) {
  return tx.bid.findUnique({ where: { id: bidId }, include: bidDetailInclude });
}

export function findBidDetail(bidId: string) {
  return prisma.bid.findUnique({ where: { id: bidId }, include: bidDetailInclude });
}

export function findRequestForWrite(tx: Tx, requestId: string) {
  return tx.quoteRequest.findUnique({ where: { id: requestId } });
}

export function findExistingBid(tx: Tx, requestId: string, artisanId: string) {
  return tx.bid.findUnique({
    where: { quoteRequestId_artisanId: { quoteRequestId: requestId, artisanId } },
    select: { id: true },
  });
}

export function findUserState(tx: Tx, userId: string) {
  return tx.user.findUnique({
    where: { id: userId },
    select: {
      status: true,
      lockReason: true,
      role: true,
      artisanProfile: { select: { status: true } },
      showroom: { select: { name: true } },
    },
  });
}

export function findVersionAccess(versionId: string) {
  return prisma.bidVersion.findUnique({
    where: { id: versionId },
    select: {
      bid: {
        select: {
          artisanId: true,
          quoteRequest: { select: { buyerId: true, status: true } },
        },
      },
    },
  });
}

export function createBid(
  tx: Tx,
  requestId: string,
  artisanId: string,
  input: { unitPrice: number; quantity: number; completionDate: Date; note?: string },
) {
  return tx.bid.create({
    data: {
      quoteRequestId: requestId,
      artisanId,
      versions: {
        create: {
          versionNo: 1,
          unitPrice: input.unitPrice,
          quantity: input.quantity,
          completionDate: input.completionDate,
          note: input.note,
        },
      },
    },
    include: { versions: true },
  });
}

export function createVersion(
  tx: Tx,
  bidId: string,
  versionNo: number,
  input: { unitPrice: number; quantity: number; completionDate: Date; note?: string },
) {
  return tx.bidVersion.create({ data: { bidId, versionNo, ...input } });
}

export function setCurrentVersion(tx: Tx, bidId: string, currentVersion: number) {
  return tx.bid.update({ where: { id: bidId }, data: { currentVersion } });
}

export function incrementBidCount(tx: Tx, requestId: string, amount: number) {
  return tx.quoteRequest.update({
    where: { id: requestId },
    data: { bidCount: amount > 0 ? { increment: amount } : { decrement: -amount } },
  });
}

export function findVersionAttachments(tx: Tx, versionId: string) {
  return tx.mediaAttachment.findMany({
    where: { ownerType: 'BID_VERSION', ownerId: versionId },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
    select: { mediaId: true, alt: true },
  });
}

export function findRequestOwner(requestId: string) {
  return prisma.quoteRequest.findUnique({ where: { id: requestId }, select: { buyerId: true } });
}

export const compareSelect = {
  id: true,
  status: true,
  currentVersion: true,
  firstSubmittedAt: true,
  artisan: {
    select: {
      status: true,
      showroom: { select: { id: true, name: true, slug: true, status: true } },
    },
  },
  versions: {
    orderBy: { versionNo: 'desc' as const },
    take: 1,
    select: {
      unitPrice: true,
      quantity: true,
      completionDate: true,
      note: true,
    },
  },
} satisfies Prisma.BidSelect;

export type CompareRow = Prisma.BidGetPayload<{ select: typeof compareSelect }>;

export function findRequestBids(requestId: string) {
  return prisma.bid.findMany({
    where: {
      quoteRequestId: requestId,
      artisan: { showroom: { isNot: null } },
      versions: { some: {} },
    },
    select: compareSelect,
  });
}

export function findRequestComparison(requestId: string) {
  return prisma.quoteRequest.findUnique({
    where: { id: requestId },
    select: { buyerId: true, deliveryDeadline: true },
  });
}

export const myBidSelect = {
  id: true,
  status: true,
  currentVersion: true,
  updatedAt: true,
  quoteRequest: {
    select: {
      id: true,
      title: true,
      status: true,
      cancelledBy: true,
      cancelReason: true,
    },
  },
  versions: {
    orderBy: { versionNo: 'desc' as const },
    take: 1,
    select: { unitPrice: true, quantity: true, completionDate: true },
  },
  allotment: { select: { id: true } },
} satisfies Prisma.BidSelect;

export type MyBidRow = Prisma.BidGetPayload<{ select: typeof myBidSelect }>;

export function findMyBids(
  artisanId: string,
  status: BidStatus | undefined,
  paging: { skip: number; take: number },
) {
  return prisma.bid.findMany({
    where: { artisanId, versions: { some: {} }, ...(status ? { status } : {}) },
    select: myBidSelect,
    orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
    ...paging,
  });
}

export function countMyBids(artisanId: string, status: BidStatus | undefined) {
  return prisma.bid.count({
    where: { artisanId, versions: { some: {} }, ...(status ? { status } : {}) },
  });
}
