import { Prisma, type AllotmentStatus, type QuoteRequestStatus } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';
import { PAGE_SIZE, skipTake } from '../../shared/http/pagination';
import type { DispatchBoardQuery } from './rfq.schemas';

export const ownerDetailInclude = {
  buyer: { select: { displayName: true, email: true, phone: true } },
  category: { select: { id: true, name: true } },
  stages: { select: { id: true, name: true, sortOrder: true }, orderBy: { sortOrder: 'asc' } },
} satisfies Prisma.QuoteRequestInclude;

export type OwnerDetailRow = Prisma.QuoteRequestGetPayload<{
  include: typeof ownerDetailInclude;
}>;

export interface DraftValues {
  title: string;
  categoryId?: string | null;
  referenceProductId?: string | null;
  referenceProductName?: string | null;
  stageIds?: string[];
  quantity?: number | null;
  description?: string | null;
  budget?: bigint | null;
  bidDeadline?: Date | null;
  deliveryDeadline?: Date | null;
}

export interface ContentPatch extends Partial<Omit<DraftValues, 'stageIds'>> {
  bidClosesAt?: Date | null;
  stageIds?: string[];
}

export function createDraft(tx: Tx, buyerId: string, values: DraftValues) {
  return tx.quoteRequest.create({
    data: {
      buyer: { connect: { id: buyerId } },
      title: values.title,
      ...(values.categoryId ? { category: { connect: { id: values.categoryId } } } : {}),
      ...(values.referenceProductId
        ? { referenceProduct: { connect: { id: values.referenceProductId } } }
        : {}),
      referenceProductName: values.referenceProductName,
      quantity: values.quantity,
      description: values.description,
      budget: values.budget,
      bidDeadline: values.bidDeadline,
      deliveryDeadline: values.deliveryDeadline,
      ...(values.stageIds?.length
        ? { stages: { connect: values.stageIds.map((id) => ({ id })) } }
        : {}),
    },
  });
}

export function findOwnerId(requestId: string) {
  return prisma.quoteRequest.findUnique({ where: { id: requestId }, select: { buyerId: true } });
}

export function findForWrite(tx: Tx, requestId: string) {
  return tx.quoteRequest.findUnique({
    where: { id: requestId },
    include: ownerDetailInclude,
  });
}

export function findBidsForAcceptance(tx: Tx, requestId: string) {
  return tx.bid.findMany({
    where: { quoteRequestId: requestId },
    orderBy: { id: 'asc' },
    include: {
      versions: { orderBy: { versionNo: 'desc' }, take: 1 },
      artisan: {
        select: {
          status: true,
          showroom: { select: { id: true, name: true, slug: true, status: true } },
        },
      },
    },
  });
}

export function findAcceptanceUserIds(tx: Tx, requestId: string) {
  return tx.quoteRequest.findUnique({
    where: { id: requestId },
    select: {
      buyerId: true,
      bids: {
        where: { status: 'SUBMITTED' },
        select: { artisanId: true },
      },
    },
  });
}

export function markAccepted(tx: Tx, requestId: string, acceptedAt: Date, bidCount: number) {
  return tx.quoteRequest.update({
    where: { id: requestId },
    data: { acceptedAt, bidCount },
  });
}

export const allotmentInclude = {
  quoteRequest: {
    select: {
      id: true,
      title: true,
      status: true,
      buyer: { select: { id: true, email: true, phone: true } },
    },
  },
  artisan: {
    select: {
      status: true,
      showroom: { select: { id: true, name: true, slug: true, status: true } },
    },
  },
  progressUpdates: { orderBy: [{ createdAt: 'desc' as const }, { id: 'desc' as const }] },
  batches: {
    orderBy: [{ linkedAt: 'asc' as const }, { batchId: 'asc' as const }],
    select: { batchId: true },
  },
} satisfies Prisma.AllotmentInclude;

export type AllotmentRow = Prisma.AllotmentGetPayload<{ include: typeof allotmentInclude }>;

export function findAllotmentRequestId(allotmentId: string) {
  return prisma.allotment.findUnique({
    where: { id: allotmentId },
    select: { quoteRequestId: true },
  });
}

export function findAllotmentLockUserIds(tx: Tx, allotmentId: string) {
  return tx.allotment.findUnique({
    where: { id: allotmentId },
    select: { artisanId: true, quoteRequest: { select: { buyerId: true } } },
  });
}

export function findAllotmentForWrite(tx: Tx, allotmentId: string) {
  return tx.allotment.findUnique({ where: { id: allotmentId }, include: allotmentInclude });
}

export function findAllotment(allotmentId: string) {
  return prisma.allotment.findUnique({ where: { id: allotmentId }, include: allotmentInclude });
}

export function findRequestAllotments(requestId: string) {
  return prisma.allotment.findMany({
    where: { quoteRequestId: requestId },
    include: allotmentInclude,
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
}

export function findMyAllotments(
  artisanId: string,
  status: AllotmentStatus | undefined,
  page: number,
) {
  return prisma.allotment.findMany({
    where: { artisanId, ...(status ? { status } : {}) },
    include: { quoteRequest: { select: { id: true, title: true, status: true } } },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    ...skipTake(page, PAGE_SIZE.quoteRequests),
  });
}

export function countMyAllotments(artisanId: string, status: AllotmentStatus | undefined) {
  return prisma.allotment.count({ where: { artisanId, ...(status ? { status } : {}) } });
}

export function findAcceptedArtisanIds(tx: Tx, requestId: string) {
  return tx.bid.findMany({
    where: { quoteRequestId: requestId, status: 'ACCEPTED' },
    select: { artisanId: true },
  });
}

export function countAllotmentsNotDelivered(tx: Tx, requestId: string, excludingId: string) {
  return tx.allotment.count({
    where: { quoteRequestId: requestId, id: { not: excludingId }, status: { not: 'DELIVERED' } },
  });
}

export function countAllotmentBatches(tx: Tx, allotmentId: string) {
  return tx.allotmentBatch.count({ where: { allotmentId } });
}

export function findAllotmentBatch(tx: Tx, allotmentId: string, batchId: string) {
  return tx.allotmentBatch.findUnique({ where: { allotmentId_batchId: { allotmentId, batchId } } });
}

export function linkBatch(tx: Tx, allotmentId: string, batchId: string) {
  return tx.allotmentBatch.create({ data: { allotmentId, batchId } });
}

export function unlinkBatch(tx: Tx, allotmentId: string, batchId: string) {
  return tx.allotmentBatch.delete({ where: { allotmentId_batchId: { allotmentId, batchId } } });
}

export function createProgress(tx: Tx, allotmentId: string, percent: number, note?: string) {
  return tx.allotmentProgress.create({ data: { allotmentId, percent, note } });
}

export function setProgress(tx: Tx, allotmentId: string, progressPercent: number) {
  return tx.allotment.update({ where: { id: allotmentId }, data: { progressPercent } });
}

export function startAllotment(tx: Tx, allotmentId: string, startedAt: Date) {
  return tx.allotment.update({ where: { id: allotmentId }, data: { startedAt } });
}

export function handOverAllotment(
  tx: Tx,
  allotmentId: string,
  handedOverAt: Date,
  handoverNote?: string,
) {
  return tx.allotment.update({
    where: { id: allotmentId },
    data: { handedOverAt, handoverNote, progressPercent: 100 },
  });
}

export function confirmAllotment(tx: Tx, allotmentId: string, deliveredAt: Date) {
  return tx.allotment.update({ where: { id: allotmentId }, data: { deliveredAt } });
}

export function findOwnerDetail(tx: Tx, requestId: string) {
  return tx.quoteRequest.findUniqueOrThrow({
    where: { id: requestId },
    include: ownerDetailInclude,
  });
}

export async function findOwnerAttachments(tx: Tx, requestId: string) {
  const rows = await tx.mediaAttachment.findMany({
    where: { ownerType: 'QUOTE_REQUEST', ownerId: requestId },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
    select: { media: true },
  });
  return rows.map(({ media }) => media);
}

export function isActiveCategory(tx: Tx, categoryId: string) {
  return tx.category.count({ where: { id: categoryId, status: 'ACTIVE' } }).then((n) => n === 1);
}

export function countStages(tx: Tx, stageIds: string[]) {
  return tx.processStage.count({ where: { id: { in: stageIds } } });
}

export async function updateContentWithVersion(
  tx: Tx,
  requestId: string,
  version: number,
  patch: ContentPatch,
): Promise<boolean> {
  const { stageIds, ...scalars } = patch;
  const updated = await tx.quoteRequest.updateMany({
    where: { id: requestId, version },
    data: { ...scalars, version: { increment: 1 } },
  });
  if (updated.count !== 1) return false;
  if (stageIds) {
    await tx.quoteRequest.update({
      where: { id: requestId },
      data: { stages: { set: stageIds.map((id) => ({ id })) } },
    });
  }
  return true;
}

export function markPublished(tx: Tx, requestId: string, postedAt: Date, bidClosesAt: Date) {
  return tx.quoteRequest.update({
    where: { id: requestId },
    data: { postedAt, bidClosesAt },
  });
}

export function deleteDraft(tx: Tx, requestId: string) {
  return tx.quoteRequest.delete({ where: { id: requestId } });
}

export function cancelRequest(tx: Tx, requestId: string, reason: string | undefined, now: Date) {
  return tx.quoteRequest.update({
    where: { id: requestId },
    data: {
      cancelledBy: 'BUYER',
      cancelReason: reason,
      cancelledAt: now,
    },
  });
}

export function findCancellationBids(tx: Tx, requestId: string) {
  return tx.bid.findMany({
    where: {
      quoteRequestId: requestId,
      status: { in: ['SUBMITTED', 'WITHDRAWN'] },
    },
    orderBy: { id: 'asc' },
    select: { id: true, artisanId: true, status: true },
  });
}

export const myQuoteRequestSelect = {
  id: true,
  title: true,
  category: { select: { id: true, name: true } },
  quantity: true,
  bidDeadline: true,
  status: true,
  bidCount: true,
  cancelledBy: true,
  cancelReason: true,
  updatedAt: true,
} satisfies Prisma.QuoteRequestSelect;

export type MyQuoteRequestRow = Prisma.QuoteRequestGetPayload<{
  select: typeof myQuoteRequestSelect;
}>;

export function findMyQuoteRequests(
  buyerId: string,
  status: QuoteRequestStatus | undefined,
  paging: { skip: number; take: number },
) {
  return prisma.quoteRequest.findMany({
    where: {
      buyerId,
      ...(status ? { status } : {}),
    },
    select: myQuoteRequestSelect,
    orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
    ...paging,
  });
}

export function countMyQuoteRequests(buyerId: string, status: QuoteRequestStatus | undefined) {
  return prisma.quoteRequest.count({
    where: {
      buyerId,
      ...(status ? { status } : {}),
    },
  });
}

export function statusDetails(status: QuoteRequestStatus, version: number) {
  return { currentStatus: status, currentVersion: version };
}

export type BoardState = 'OPEN' | 'IN_PROGRESS' | 'CLOSED' | 'ALL';

export const boardSelect = {
  id: true,
  title: true,
  categoryId: true,
  referenceProductId: true,
  category: { select: { id: true, name: true } },
  stages: { select: { id: true } },
  quantity: true,
  bidDeadline: true,
  bidClosesAt: true,
  status: true,
  bidCount: true,
  postedAt: true,
} satisfies Prisma.QuoteRequestSelect;

export type BoardRow = Prisma.QuoteRequestGetPayload<{ select: typeof boardSelect }>;

const dispatchBoardSelect = {
  id: true,
  title: true,
  quantity: true,
  status: true,
  cancelledBy: true,
  bidCount: true,
  bidDeadline: true,
  deliveryDeadline: true,
  postedAt: true,
  acceptedAt: true,
  buyer: { select: { displayName: true } },
  category: { select: { id: true, name: true } },
  allotments: {
    select: {
      artisan: { select: { showroom: { select: { name: true } } } },
      quantity: true,
      status: true,
      progressPercent: true,
      _count: { select: { batches: true } },
    },
  },
} satisfies Prisma.QuoteRequestSelect;

export type DispatchBoardRow = Prisma.QuoteRequestGetPayload<{
  select: typeof dispatchBoardSelect;
}>;

export function findDispatchBoard(query: DispatchBoardQuery) {
  const where: Prisma.QuoteRequestWhereInput = {
    status: query.status && query.status !== 'DRAFT' ? query.status : { not: 'DRAFT' },
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
  };
  return Promise.all([
    prisma.quoteRequest.findMany({
      where,
      select: dispatchBoardSelect,
      orderBy: [{ postedAt: 'desc' }, { id: 'desc' }],
      ...skipTake(query.page, PAGE_SIZE.admin),
    }),
    prisma.quoteRequest.count({ where }),
  ]);
}

export function findDispatchItem(requestId: string) {
  return prisma.quoteRequest.findUnique({
    where: { id: requestId },
    select: dispatchBoardSelect,
  });
}

export function findCancellationRecipients(tx: Tx, requestId: string) {
  return tx.quoteRequest.findUnique({
    where: { id: requestId },
    select: {
      buyerId: true,
      bids: { select: { artisanId: true } },
    },
  });
}

export function setAdminCancellation(tx: Tx, requestId: string, reason: string, now: Date) {
  return tx.quoteRequest.update({
    where: { id: requestId },
    data: { cancelledBy: 'ADMIN', cancelReason: reason, cancelledAt: now },
  });
}

export function findAdminClosedRequest(requestId: string) {
  return prisma.quoteRequest.findUnique({
    where: { id: requestId },
    select: { id: true, status: true, title: true },
  });
}

export function findHistoryContext(requestId: string) {
  return prisma.quoteRequest.findUnique({
    where: { id: requestId },
    select: {
      buyerId: true,
      status: true,
      bids: { select: { id: true, artisanId: true, allotment: { select: { id: true } } } },
    },
  });
}

export function findRequestStatusHistory(requestId: string) {
  return prisma.statusHistory.findMany({
    where: { quoteRequestId: requestId },
    include: { actor: { select: { displayName: true } } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
}

const publiclyListed = {
  // BRULE-19 makes these fields mandatory before publish. Keep legacy/corrupt rows off the
  // public board instead of failing the whole response when the non-null API contract is mapped.
  quantity: { not: null },
  bidDeadline: { not: null },
  OR: [
    { status: { in: ['SENT', 'BIDDING', 'ACCEPTED', 'IN_PRODUCTION', 'DELIVERED', 'EXPIRED'] } },
    { status: 'CANCELLED', cancelledBy: 'BUYER' },
  ],
} satisfies Prisma.QuoteRequestWhereInput;

export function boardWhere(
  state: BoardState,
  categoryId: string | undefined,
  now: Date,
): Prisma.QuoteRequestWhereInput {
  const stateWhere: Prisma.QuoteRequestWhereInput =
    state === 'OPEN'
      ? { status: { in: ['SENT', 'BIDDING'] }, bidClosesAt: { gt: now } }
      : state === 'IN_PROGRESS'
        ? { status: { in: ['ACCEPTED', 'IN_PRODUCTION'] } }
        : state === 'CLOSED'
          ? {
              OR: [
                { status: { in: ['DELIVERED', 'EXPIRED'] } },
                { status: 'CANCELLED', cancelledBy: 'BUYER' },
              ],
            }
          : {};
  return { AND: [publiclyListed, stateWhere, ...(categoryId ? [{ categoryId }] : [])] };
}

export function findBoardRows(
  state: BoardState,
  categoryId: string | undefined,
  now: Date,
  paging?: { skip: number; take: number },
) {
  return prisma.quoteRequest.findMany({
    where: boardWhere(state, categoryId, now),
    select: boardSelect,
    orderBy: [{ postedAt: 'desc' }, { id: 'desc' }],
    ...paging,
  });
}

export function countBoardRows(state: BoardState, categoryId: string | undefined, now: Date) {
  return prisma.quoteRequest.count({ where: boardWhere(state, categoryId, now) });
}

export async function findBidRequestIds(artisanId: string, requestIds: string[]) {
  if (requestIds.length === 0) return new Set<string>();
  const rows = await prisma.bid.findMany({
    where: { artisanId, quoteRequestId: { in: requestIds } },
    select: { quoteRequestId: true },
  });
  return new Set(rows.map(({ quoteRequestId }) => quoteRequestId));
}

export const detailInclude = {
  buyer: { select: { displayName: true, email: true, phone: true } },
  category: { select: { id: true, name: true } },
  stages: { select: { id: true, name: true, sortOrder: true }, orderBy: { sortOrder: 'asc' } },
  bids: {
    select: {
      id: true,
      status: true,
      currentVersion: true,
      acceptedVersion: true,
      versions: {
        select: { versionNo: true, unitPrice: true, quantity: true, completionDate: true },
        orderBy: { versionNo: 'desc' },
        take: 1,
      },
      allotment: { select: { id: true } },
    },
    take: 1,
  },
} satisfies Prisma.QuoteRequestInclude;

export type DetailRow = Prisma.QuoteRequestGetPayload<{ include: typeof detailInclude }>;

export function findDetail(requestId: string, viewerArtisanId?: string) {
  return prisma.quoteRequest.findUnique({
    where: { id: requestId },
    include: {
      ...detailInclude,
      bids: {
        ...detailInclude.bids,
        where: viewerArtisanId ? { artisanId: viewerArtisanId } : { id: { in: [] } },
      },
    },
  });
}

export async function findDetailAttachments(requestId: string) {
  const rows = await prisma.mediaAttachment.findMany({
    where: { ownerType: 'QUOTE_REQUEST', ownerId: requestId },
    orderBy: [{ position: 'asc' }, { id: 'asc' }],
    select: { media: true },
  });
  return rows.map(({ media }) => media);
}

export function findExpirySnapshot(requestId: string) {
  return prisma.quoteRequest.findUnique({
    where: { id: requestId },
    select: { status: true, bidClosesAt: true },
  });
}

export function findAuthViewer(userId: string) {
  return prisma.user.findUnique({
    where: { id: userId },
    select: {
      id: true,
      role: true,
      status: true,
      mustChangePassword: true,
      artisanProfile: { select: { status: true } },
      showroom: { select: { id: true } },
    },
  });
}

export function listOpenRows(n: number, now: Date) {
  return findBoardRows('OPEN', undefined, now, { skip: 0, take: n });
}

export function groupRequestStatusCounts() {
  return prisma.quoteRequest.groupBy({ by: ['status'], _count: { _all: true } });
}
