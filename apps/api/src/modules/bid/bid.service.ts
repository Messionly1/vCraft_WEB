import { Prisma } from '@prisma/client';
import type { Schema } from '../../contract';
import type { AuthUser } from '../../shared/auth/types';
import type { Tx } from '../../shared/db/prisma';
import { BID_STATUS_LABELS, lockRow, withRequestAndUserLock } from '../../shared/db/tx';
import { skipTake, toPage, type Page } from '../../shared/http/pagination';
import { invalidate, invalidatePrefix } from '../../shared/redis/cache';
import { vnDate } from '../../shared/time/vn';
import { authErrors } from '../auth';
import * as media from '../media';
import * as ntf from '../ntf';
import { rfqErrors } from '../rfq/rfq.errors';
import { transition } from '../rfq/rfq.state';
import { bidErrors } from './bid.errors';
import { toBidDetail, toCompareRow, toMyBidItem } from './bid.mapper';
import { bidNotificationSummaries } from './bid.notifications';
import * as repo from './bid.repository';
import type {
  BidInput,
  BidRevisionInput,
  MyBidListQuery,
  RequestBidListQuery,
} from './bid.schemas';

const BID_PAGE_SIZE = 20;

/** FR-BID-12: withdraw every still-Submitted bid inside ADM's account-lock transaction. */
export async function withdrawAllForLockedArtisan(tx: Tx, artisanId: string): Promise<number> {
  const initial = await tx.bid.findMany({
    where: { artisanId, status: 'SUBMITTED' },
    select: { id: true, quoteRequestId: true },
    orderBy: [{ quoteRequestId: 'asc' }, { id: 'asc' }],
  });
  const requestIds = [...new Set(initial.map(({ quoteRequestId }) => quoteRequestId))].sort();
  if (requestIds.length === 0) return 0;

  // lockUser already owns the User row. Preserve global order: User → QuoteRequest → Bid.
  for (const requestId of requestIds) await lockRow(tx, 'QuoteRequest', requestId);
  const candidates = await tx.bid.findMany({
    where: { artisanId, status: 'SUBMITTED', quoteRequestId: { in: requestIds } },
    select: {
      id: true,
      quoteRequestId: true,
      quoteRequest: { select: { buyerId: true, title: true } },
      artisan: { select: { showroom: { select: { name: true } } } },
    },
    orderBy: { id: 'asc' },
  });
  for (const bid of candidates) await lockRow(tx, 'Bid', bid.id);

  // Requests are locked, so their bid states cannot change while this final snapshot is applied.
  const submitted = candidates;
  for (const bid of submitted) {
    await transition(tx, {
      code: 'ST-14',
      entityType: 'BID',
      entityId: bid.id,
      quoteRequestId: bid.quoteRequestId,
      reason: 'Tài khoản hộ bị khóa',
    });
  }

  const byRequest = new Map<string, number>();
  for (const bid of submitted) byRequest.set(bid.quoteRequestId, (byRequest.get(bid.quoteRequestId) ?? 0) + 1);
  for (const [requestId, count] of byRequest) {
    for (let i = 0; i < count; i += 1) await repo.incrementBidCount(tx, requestId, -1);
  }

  const byBuyer = new Map<string, (typeof submitted)[number]>();
  for (const bid of submitted) if (!byBuyer.has(bid.quoteRequest.buyerId)) byBuyer.set(bid.quoteRequest.buyerId, bid);
  await ntf.notifyMany(tx, [...byBuyer].map(([recipientId, bid]) => ({
    recipientId,
    type: 'NTF_04' as const,
    summary: bidNotificationSummaries.withdrawn(
      bid.artisan.showroom?.name ?? 'Một hộ',
      bid.quoteRequest.title,
    ),
    targetType: 'BID' as const,
    targetId: bid.id,
    quoteRequestId: bid.quoteRequestId,
  })));
  return submitted.length;
}

function dbDate(value: string): Date {
  return new Date(`${value}T00:00:00.000Z`);
}

function assertBidValues(input: BidInput, requestQuantity: number, now = new Date()): void {
  if (input.unitPrice < 1 || input.unitPrice > 1_000_000_000) {
    throw bidErrors.create('ERR-BID-02');
  }
  if (input.quantity < 1 || input.quantity > requestQuantity) {
    throw bidErrors.create('ERR-BID-03', { params: { n: requestQuantity } });
  }
  if (input.completionDate < vnDate(now)) throw bidErrors.create('ERR-BID-04');
  if ((input.sampleImages?.length ?? 0) > 5) throw bidErrors.create('ERR-BID-13');
}

function assertRequestReceivesNewBid(
  request: {
    status: string;
    bidClosesAt: Date | null;
  },
  now: Date,
): void {
  if (['ACCEPTED', 'IN_PRODUCTION', 'DELIVERED'].includes(request.status)) {
    throw bidErrors.create('ERR-BID-07');
  }
  if (!['SENT', 'BIDDING'].includes(request.status)) throw bidErrors.create('ERR-BID-08');
  if (!request.bidClosesAt || now >= request.bidClosesAt) throw bidErrors.create('ERR-BID-06');
}

function assertRequestAllowsExistingBid(requestStatus: string): void {
  if (['ACCEPTED', 'IN_PRODUCTION', 'DELIVERED'].includes(requestStatus)) {
    throw bidErrors.create('ERR-BID-07');
  }
  if (requestStatus !== 'BIDDING') throw bidErrors.create('ERR-BID-08');
}

function assertActiveApprovedArtisan(user: Awaited<ReturnType<typeof repo.findUserState>>): void {
  if (!user || user.status === 'LOCKED') {
    const reason = user?.lockReason ?? '';
    throw authErrors.create('ERR-AUTH-08', { params: { reason } });
  }
  if (user.role !== 'ARTISAN' || user.artisanProfile?.status !== 'APPROVED') {
    throw authErrors.create('ERR-AUTH-03');
  }
}

async function invalidateRequestReads(requestId: string): Promise<void> {
  await Promise.all([
    invalidate(`cache:rfq:guest:${requestId}`),
    invalidatePrefix('cache:rfq:guest:list:'),
  ]);
}

async function visibleDetail(viewer: AuthUser, bidId: string): Promise<Schema<'BidDetail'>> {
  const row = await repo.findBidDetail(bidId);
  if (!row) throw bidErrors.create('ERR-BID-10');
  const allowed =
    (viewer.role === 'ARTISAN' && row.artisanId === viewer.id) ||
    (viewer.role === 'BUYER' && row.quoteRequest.buyerId === viewer.id);
  if (!allowed) throw bidErrors.create('ERR-BID-10');
  return toBidDetail(row, viewer.id);
}

function isUniqueConflict(error: unknown): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002';
}

export async function submitBid(
  artisanId: string,
  requestId: string,
  input: BidInput,
  now: Date = new Date(),
): Promise<Schema<'BidDetail'>> {
  let bidId: string;
  try {
    const result = await withRequestAndUserLock(
      requestId,
      async (tx) => {
        const request = await repo.findRequestForWrite(tx, requestId);
        return request ? [artisanId, request.buyerId] : [artisanId];
      },
      async (tx) => {
        const [request, user] = await Promise.all([
          repo.findRequestForWrite(tx, requestId),
          repo.findUserState(tx, artisanId),
        ]);
        if (!request) throw rfqErrors.create('ERR-RFQ-15');
        assertActiveApprovedArtisan(user);
        assertRequestReceivesNewBid(request, now);
        assertBidValues(input, request.quantity!, now);
        if (await repo.findExistingBid(tx, requestId, artisanId)) {
          throw bidErrors.create('ERR-BID-05');
        }

        const bid = await repo.createBid(tx, requestId, artisanId, {
          unitPrice: input.unitPrice,
          quantity: input.quantity,
          completionDate: dbDate(input.completionDate),
          note: input.note,
        });
        const version = bid.versions[0]!;
        await media.attach(tx, 'BID_VERSION', version.id, input.sampleImages ?? [], {
          context: 'BID_SAMPLE',
          uploaderId: artisanId,
          max: 5,
        });
        await transition(tx, {
          code: 'ST-12',
          entityType: 'BID',
          entityId: bid.id,
          quoteRequestId: requestId,
          actorId: artisanId,
        });
        await repo.incrementBidCount(tx, requestId, 1);
        if (request.status === 'SENT') {
          await transition(tx, {
            code: 'ST-03',
            entityType: 'QUOTE_REQUEST',
            entityId: requestId,
            quoteRequestId: requestId,
          });
        }
        await ntf.notify(
          tx,
          {
            recipientId: request.buyerId,
            type: 'NTF_02',
            summary: bidNotificationSummaries.submitted(
              user!.showroom?.name ?? 'Một hộ',
              request.title,
            ),
            targetType: 'BID',
            targetId: bid.id,
            quoteRequestId: requestId,
          },
          { actorId: artisanId },
        );
        return bid.id;
      },
      { conflictCode: 'ERR-BID-15', expiryErrorCode: 'ERR-BID-06' },
    );
    if (!result.found) throw rfqErrors.create('ERR-RFQ-15');
    bidId = result.value;
  } catch (error) {
    if (isUniqueConflict(error)) throw bidErrors.create('ERR-BID-05');
    throw error;
  }
  await invalidateRequestReads(requestId);
  return visibleDetail(
    { id: artisanId, sessionId: '', role: 'ARTISAN', status: 'ACTIVE', mustChangePassword: false },
    bidId,
  );
}

async function ownedBidIdentity(artisanId: string, bidId: string) {
  const identity = await repo.findBidIdentity(bidId);
  if (!identity || identity.artisanId !== artisanId) throw bidErrors.create('ERR-BID-10');
  return identity;
}

function sameImages(
  current: { mediaId: string; alt: string | null }[],
  incoming: NonNullable<BidInput['sampleImages']>,
): boolean {
  return (
    current.length === incoming.length &&
    current.every(
      (item, index) =>
        item.mediaId.toLowerCase() === incoming[index]!.mediaId.toLowerCase() &&
        (item.alt ?? '') === (incoming[index]!.alt?.trim() ?? ''),
    )
  );
}

export async function reviseBid(
  artisanId: string,
  bidId: string,
  input: BidRevisionInput,
  now: Date = new Date(),
): Promise<Schema<'BidDetail'>> {
  const identity = await ownedBidIdentity(artisanId, bidId);
  const result = await withRequestAndUserLock(
    identity.quoteRequestId,
    async (tx) => {
      const request = await repo.findRequestForWrite(tx, identity.quoteRequestId);
      return request ? [artisanId, request.buyerId] : [artisanId];
    },
    async (tx) => {
      if (!(await lockRow(tx, 'Bid', bidId, { conflictCode: 'ERR-BID-15' }))) {
        throw bidErrors.create('ERR-BID-10');
      }
      const bid = await repo.findBidForWrite(tx, bidId);
      if (!bid || bid.artisanId !== artisanId) throw bidErrors.create('ERR-BID-10');
      assertActiveApprovedArtisan(await repo.findUserState(tx, artisanId));
      assertRequestAllowsExistingBid(bid.quoteRequest.status);
      if (bid.status !== 'SUBMITTED') {
        throw bidErrors.create('ERR-BID-09', {
          params: { status: BID_STATUS_LABELS[bid.status] },
          details: { status: bid.status },
        });
      }
      if (input.baseVersion !== bid.currentVersion) {
        throw bidErrors.create('ERR-BID-15', {
          details: { currentVersion: bid.currentVersion, status: bid.status },
        });
      }
      assertBidValues(input, bid.quoteRequest.quantity!, now);
      const current = bid.versions.find((version) => version.versionNo === bid.currentVersion)!;
      const currentImages = await repo.findVersionAttachments(tx, current.id);
      const unchanged =
        current.unitPrice === input.unitPrice &&
        current.quantity === input.quantity &&
        current.completionDate.toISOString().slice(0, 10) === input.completionDate &&
        (current.note ?? '') === (input.note ?? '') &&
        sameImages(currentImages, input.sampleImages ?? []);
      if (unchanged) throw bidErrors.create('ERR-BID-14');

      const versionNo = bid.currentVersion + 1;
      const version = await repo.createVersion(tx, bidId, versionNo, {
        unitPrice: input.unitPrice,
        quantity: input.quantity,
        completionDate: dbDate(input.completionDate),
        note: input.note,
      });
      await media.attach(tx, 'BID_VERSION', version.id, input.sampleImages ?? [], {
        context: 'BID_SAMPLE',
        uploaderId: artisanId,
        max: 5,
      });
      await repo.setCurrentVersion(tx, bidId, versionNo);
      await transition(tx, {
        code: 'ST-13',
        entityType: 'BID',
        entityId: bidId,
        quoteRequestId: identity.quoteRequestId,
        actorId: artisanId,
        bidVersionNo: versionNo,
      });
      await ntf.notify(
        tx,
        {
          recipientId: bid.quoteRequest.buyerId,
          type: 'NTF_03',
          summary: bidNotificationSummaries.revised(
            bid.artisan.showroom?.name ?? 'Một hộ',
            versionNo,
            bid.quoteRequest.title,
          ),
          targetType: 'BID',
          targetId: bidId,
          quoteRequestId: identity.quoteRequestId,
        },
        { actorId: artisanId },
      );
    },
    { conflictCode: 'ERR-BID-15', expiryErrorCode: 'ERR-BID-08' },
  );
  if (!result.found) throw bidErrors.create('ERR-BID-10');
  await invalidateRequestReads(identity.quoteRequestId);
  return visibleDetail(
    { id: artisanId, sessionId: '', role: 'ARTISAN', status: 'ACTIVE', mustChangePassword: false },
    bidId,
  );
}

export async function withdrawBid(artisanId: string, bidId: string): Promise<Schema<'BidDetail'>> {
  const identity = await ownedBidIdentity(artisanId, bidId);
  const result = await withRequestAndUserLock(
    identity.quoteRequestId,
    async (tx) => {
      const request = await repo.findRequestForWrite(tx, identity.quoteRequestId);
      return request ? [artisanId, request.buyerId] : [artisanId];
    },
    async (tx) => {
      if (!(await lockRow(tx, 'Bid', bidId, { conflictCode: 'ERR-BID-15' }))) {
        throw bidErrors.create('ERR-BID-10');
      }
      const bid = await repo.findBidForWrite(tx, bidId);
      if (!bid || bid.artisanId !== artisanId) throw bidErrors.create('ERR-BID-10');
      assertActiveApprovedArtisan(await repo.findUserState(tx, artisanId));
      assertRequestAllowsExistingBid(bid.quoteRequest.status);
      if (bid.status !== 'SUBMITTED') {
        throw bidErrors.create('ERR-BID-09', {
          params: { status: BID_STATUS_LABELS[bid.status] },
          details: { status: bid.status },
        });
      }
      await transition(tx, {
        code: 'ST-14',
        entityType: 'BID',
        entityId: bidId,
        quoteRequestId: identity.quoteRequestId,
        actorId: artisanId,
      });
      await repo.incrementBidCount(tx, identity.quoteRequestId, -1);
      await ntf.notify(
        tx,
        {
          recipientId: bid.quoteRequest.buyerId,
          type: 'NTF_04',
          summary: bidNotificationSummaries.withdrawn(
            bid.artisan.showroom?.name ?? 'Một hộ',
            bid.quoteRequest.title,
          ),
          targetType: 'BID',
          targetId: bidId,
          quoteRequestId: identity.quoteRequestId,
        },
        { actorId: artisanId },
      );
    },
    { conflictCode: 'ERR-BID-15', expiryErrorCode: 'ERR-BID-08' },
  );
  if (!result.found) throw bidErrors.create('ERR-BID-10');
  await invalidateRequestReads(identity.quoteRequestId);
  return visibleDetail(
    { id: artisanId, sessionId: '', role: 'ARTISAN', status: 'ACTIVE', mustChangePassword: false },
    bidId,
  );
}

export async function listRequestBids(
  buyerId: string,
  requestId: string,
  query: RequestBidListQuery,
): Promise<{ items: Schema<'BidCompareRow'>[] }> {
  const request = await repo.findRequestComparison(requestId);
  if (!request || request.buyerId !== buyerId) {
    throw rfqErrors.create('ERR-RFQ-15');
  }
  const items = (await repo.findRequestBids(requestId)).map((row) =>
    toCompareRow(row, request.deliveryDeadline),
  );
  const byFirst = (a: Schema<'BidCompareRow'>, b: Schema<'BidCompareRow'>) =>
    a.firstSubmittedAt.localeCompare(b.firstSubmittedAt) || a.id.localeCompare(b.id);
  items.sort((a, b) => {
    const primary =
      query.sort === 'unit_price'
        ? a.unitPrice - b.unitPrice
        : query.sort === 'completion_date'
          ? a.completionDate.localeCompare(b.completionDate)
          : query.sort === 'total_amount'
            ? a.totalAmount - b.totalAmount
            : 0;
    return primary || byFirst(a, b);
  });
  return { items };
}

export function getBid(viewer: AuthUser, bidId: string): Promise<Schema<'BidDetail'>> {
  return visibleDetail(viewer, bidId);
}

export async function listMyBids(
  artisanId: string,
  query: MyBidListQuery,
): Promise<Page<Schema<'MyBidItem'>>> {
  const size = BID_PAGE_SIZE;
  const [rows, total] = await Promise.all([
    repo.findMyBids(artisanId, query.status, skipTake(query.page, size)),
    repo.countMyBids(artisanId, query.status),
  ]);
  return toPage(rows.map(toMyBidItem), total, query.page, size);
}

export async function canAccessAttachments(
  viewer: { id: string; role: string } | undefined,
  versionId: string,
): Promise<boolean> {
  if (!viewer || !['BUYER', 'ARTISAN', 'ADMIN'].includes(viewer.role)) return false;
  const row = await repo.findVersionAccess(versionId);
  if (!row) return false;
  if (viewer.role === 'ADMIN') {
    return ['ACCEPTED', 'IN_PRODUCTION', 'DELIVERED', 'CANCELLED', 'EXPIRED'].includes(
      row.bid.quoteRequest.status,
    );
  }
  return Boolean(
    (viewer.role === 'ARTISAN' && row.bid.artisanId === viewer.id) ||
      (viewer.role === 'BUYER' && row.bid.quoteRequest.buyerId === viewer.id),
  );
}
