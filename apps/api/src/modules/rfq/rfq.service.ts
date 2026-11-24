import type { QuoteRequest, QuoteRequestStatus } from '@prisma/client';
import type { Schema } from '../../contract';
import type { AuthUser } from '../../shared/auth/types';
import * as media from '../media';
import * as ntf from '../ntf';
import * as prod from '../prod';
import * as show from '../show';
import type { Tx } from '../../shared/db/prisma';
import {
  REQUEST_STATUS_LABELS,
  withRequestAndUserLock,
  withRequestLock,
  withTx,
} from '../../shared/db/tx';
import { AppError } from '../../shared/http/errors';
import { PAGE_SIZE, skipTake, toPage, type Page } from '../../shared/http/pagination';
import { cached, hashQuery, invalidate, invalidatePrefix } from '../../shared/redis/cache';
import { bidClosesAt, diffDays, vnDate } from '../../shared/time/vn';
import { rfqErrors } from './rfq.errors';
import {
  toOwnerDetail,
  toFileRefs,
  toQuoteRequestDetail,
  toQuoteRequestSummary,
  toMyQuoteRequestItem,
  type ViewerClass,
} from './rfq.mapper';
import * as repo from './rfq.repository';
import type {
  CreateQuoteRequestBody,
  ListQuoteRequestsQuery,
  ListMyQuoteRequestsQuery,
  UpdateQuoteRequestBody,
  CancelQuoteRequestBody,
} from './rfq.schemas';
import { transition } from './rfq.state';
import { rfqNotificationSummaries } from './rfq.notifications';

type Publishable = Pick<
  QuoteRequest,
  | 'title'
  | 'categoryId'
  | 'quantity'
  | 'description'
  | 'bidDeadline'
  | 'deliveryDeadline'
  | 'postedAt'
>;

/** Expire an eligible request under its row lock and clear Guest read caches after commit. */
export async function expireIfDue(requestId: string): Promise<void> {
  const result = await withRequestLock(
    requestId,
    async (tx) => {
      const request = await repo.findForWrite(tx, requestId);
      return request?.status === 'EXPIRED';
    },
    { skipLocked: true, continueAfterExpiry: true },
  );
  if (result.found && result.value) await invalidateGuestReads(requestId);
}

const hasOwn = <K extends PropertyKey>(value: object, key: K): value is Record<K, unknown> =>
  Object.prototype.hasOwnProperty.call(value, key);

function dateOnly(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function dbDate(value: string | null | undefined): Date | null | undefined {
  return value == null ? value : new Date(`${value}T00:00:00.000Z`);
}

function invalidFields(fields: string[]) {
  return rfqErrors.create('ERR-RFQ-01', {
    details: {
      fields: fields.map((field) => ({
        field,
        code: 'invalid',
        message: 'Trường này chưa hợp lệ.',
      })),
    },
  });
}

/** Pure BRULE-19 validation; database-backed category/product checks run beside it under the lock. */
export function assertPublishRules(request: Publishable, now: Date = new Date()): void {
  const invalid: string[] = [];
  if (request.title.trim().length < 10 || request.title.trim().length > 150) invalid.push('title');
  if (!request.categoryId) invalid.push('categoryId');
  if (!request.quantity || request.quantity < 1 || request.quantity > 1_000_000)
    invalid.push('quantity');
  if (
    !request.description ||
    request.description.trim().length < 30 ||
    request.description.length > 5_000
  )
    invalid.push('description');
  if (!request.bidDeadline) invalid.push('bidDeadline');
  if (!request.deliveryDeadline) invalid.push('deliveryDeadline');
  if (invalid.length) throw invalidFields(invalid);

  const bidDeadline = dateOnly(request.bidDeadline!);
  const deliveryDeadline = dateOnly(request.deliveryDeadline!);
  const postedDate = request.postedAt ? vnDate(request.postedAt) : vnDate(now);
  const daysFromPost = diffDays(postedDate, bidDeadline);
  const stillFuture = diffDays(vnDate(now), bidDeadline) >= 1;
  if (daysFromPost < 1 || daysFromPost > 30 || !stillFuture) {
    throw rfqErrors.create('ERR-RFQ-02');
  }
  if (diffDays(bidDeadline, deliveryDeadline) < 1) {
    throw rfqErrors.create('ERR-RFQ-03');
  }
}

async function assertOwner(requestId: string, buyerId: string): Promise<void> {
  const request = await repo.findOwnerId(requestId);
  if (!request || request.buyerId !== buyerId) throw rfqErrors.create('ERR-RFQ-15');
}

async function validateProvidedReferences(
  tx: Tx,
  input: Partial<CreateQuoteRequestBody>,
): Promise<string | null | undefined> {
  if (
    hasOwn(input, 'categoryId') &&
    input.categoryId != null &&
    !(await repo.isActiveCategory(tx, input.categoryId))
  ) {
    throw invalidFields(['categoryId']);
  }
  if (input.stageIds) {
    const unique = [...new Set(input.stageIds)];
    if ((await repo.countStages(tx, unique)) !== unique.length) throw invalidFields(['stageIds']);
  }
  if (!hasOwn(input, 'referenceProductId')) return undefined;
  if (input.referenceProductId == null) return null;
  const product = await prod.getPublicProductRef(input.referenceProductId);
  if (!product) throw rfqErrors.create('ERR-RFQ-23');
  return product.name;
}

function createValues(
  input: CreateQuoteRequestBody,
  referenceProductName: string | null | undefined,
): repo.DraftValues {
  return {
    title: input.title,
    categoryId: input.categoryId,
    referenceProductId: input.referenceProductId,
    referenceProductName,
    stageIds: input.stageIds,
    quantity: input.quantity,
    description: input.description,
    budget: input.budget == null ? input.budget : BigInt(input.budget),
    bidDeadline: dbDate(input.bidDeadline),
    deliveryDeadline: dbDate(input.deliveryDeadline),
  };
}

function patchValues(
  input: UpdateQuoteRequestBody,
  referenceProductName: string | null | undefined,
): repo.ContentPatch {
  const patch: repo.ContentPatch = {};
  if (hasOwn(input, 'title') && input.title !== undefined) patch.title = input.title;
  if (hasOwn(input, 'categoryId')) patch.categoryId = input.categoryId;
  if (hasOwn(input, 'referenceProductId')) {
    patch.referenceProductId = input.referenceProductId;
    patch.referenceProductName = referenceProductName;
  }
  if (hasOwn(input, 'stageIds')) patch.stageIds = input.stageIds;
  if (hasOwn(input, 'quantity')) patch.quantity = input.quantity;
  if (hasOwn(input, 'description')) patch.description = input.description;
  if (hasOwn(input, 'budget'))
    patch.budget = input.budget == null ? input.budget : BigInt(input.budget);
  if (hasOwn(input, 'bidDeadline')) patch.bidDeadline = dbDate(input.bidDeadline);
  if (hasOwn(input, 'deliveryDeadline')) patch.deliveryDeadline = dbDate(input.deliveryDeadline);
  return patch;
}

async function ownerDetail(
  tx: Tx,
  requestId: string,
  now: Date = new Date(),
): Promise<Schema<'QuoteRequestDetail'>> {
  const row = await repo.findOwnerDetail(tx, requestId);
  const attachments = await repo.findOwnerAttachments(tx, requestId);
  return toOwnerDetail(row, attachments, now);
}

async function assertDatabasePublishRules(tx: Tx, request: QuoteRequest): Promise<void> {
  if (!request.categoryId || !(await repo.isActiveCategory(tx, request.categoryId))) {
    throw invalidFields(['categoryId']);
  }
  if (request.referenceProductId && !(await prod.getPublicProductRef(request.referenceProductId))) {
    throw rfqErrors.create('ERR-RFQ-23');
  }
}

export async function createQuoteRequest(
  buyerId: string,
  input: CreateQuoteRequestBody,
): Promise<Schema<'QuoteRequestDetail'>> {
  return withTx(async (tx) => {
    const referenceProductName = await validateProvidedReferences(tx, input);
    const request = await repo.createDraft(tx, buyerId, createValues(input, referenceProductName));
    await transition(tx, {
      code: 'ST-01',
      entityType: 'QUOTE_REQUEST',
      entityId: request.id,
      quoteRequestId: request.id,
      actorId: buyerId,
    });
    if (input.attachmentIds) {
      await media.attach(
        tx,
        'QUOTE_REQUEST',
        request.id,
        input.attachmentIds.map((mediaId) => ({ mediaId })),
        { context: 'RFQ_ATTACHMENT', uploaderId: buyerId, max: 5 },
      );
    }
    return ownerDetail(tx, request.id);
  });
}

export async function updateQuoteRequest(
  buyerId: string,
  requestId: string,
  input: UpdateQuoteRequestBody,
): Promise<Schema<'QuoteRequestDetail'>> {
  await assertOwner(requestId, buyerId);
  const result = await withRequestLock(
    requestId,
    async (tx) => {
      const current = await repo.findForWrite(tx, requestId);
      if (!current || current.buyerId !== buyerId) throw rfqErrors.create('ERR-RFQ-15');
      if (current.status === 'BIDDING') throw rfqErrors.create('ERR-RFQ-05');
      if (current.status !== 'DRAFT' && current.status !== 'SENT') {
        throw rfqErrors.create('ERR-RFQ-06', {
          params: { status: REQUEST_STATUS_LABELS[current.status] },
          details: { currentStatus: current.status },
        });
      }
      if (current.version !== input.version) {
        throw rfqErrors.create('ERR-RFQ-13', {
          params: { status: REQUEST_STATUS_LABELS[current.status] },
          details: repo.statusDetails(current.status, current.version),
        });
      }

      const referenceProductName = await validateProvidedReferences(tx, input);
      const patch = patchValues(input, referenceProductName);
      if (current.status === 'SENT') {
        const merged = { ...current, ...patch } as QuoteRequest;
        assertPublishRules(merged);
        await assertDatabasePublishRules(tx, merged);
        if (hasOwn(input, 'bidDeadline')) {
          patch.bidClosesAt = bidClosesAt(dateOnly(merged.bidDeadline!));
        }
      }
      if (!(await repo.updateContentWithVersion(tx, requestId, input.version, patch))) {
        throw rfqErrors.create('ERR-RFQ-13', {
          params: { status: REQUEST_STATUS_LABELS[current.status] },
          details: repo.statusDetails(current.status, current.version),
        });
      }
      if (input.attachmentIds) {
        await media.attach(
          tx,
          'QUOTE_REQUEST',
          requestId,
          input.attachmentIds.map((mediaId) => ({ mediaId })),
          { context: 'RFQ_ATTACHMENT', uploaderId: buyerId, max: 5 },
        );
      }
      return ownerDetail(tx, requestId);
    },
    { conflictCode: 'ERR-RFQ-13', expiryErrorCode: 'ERR-RFQ-08' },
  );
  if (!result.found) throw rfqErrors.create('ERR-RFQ-15');
  await invalidateGuestReads(requestId);
  return result.value;
}

export async function deleteQuoteRequest(buyerId: string, requestId: string): Promise<void> {
  await assertOwner(requestId, buyerId);
  const result = await withRequestLock(requestId, async (tx) => {
    const current = await repo.findForWrite(tx, requestId);
    if (!current || current.buyerId !== buyerId) throw rfqErrors.create('ERR-RFQ-15');
    if (current.status !== 'DRAFT') throw rfqErrors.create('ERR-RFQ-25');
    await media.detachAll(tx, 'QUOTE_REQUEST', requestId);
    await repo.deleteDraft(tx, requestId);
  });
  if (!result.found) throw rfqErrors.create('ERR-RFQ-15');
  await invalidateGuestReads(requestId);
}

export async function publishQuoteRequest(
  buyerId: string,
  requestId: string,
  now: Date = new Date(),
): Promise<Schema<'QuoteRequestDetail'>> {
  await assertOwner(requestId, buyerId);
  const result = await withRequestLock(requestId, async (tx) => {
    const current = await repo.findForWrite(tx, requestId);
    if (!current || current.buyerId !== buyerId) throw rfqErrors.create('ERR-RFQ-15');
    await transition(tx, {
      code: 'ST-02',
      entityType: 'QUOTE_REQUEST',
      entityId: requestId,
      quoteRequestId: requestId,
      actorId: buyerId,
      guard: async () => {
        assertPublishRules(current, now);
        await assertDatabasePublishRules(tx, current);
      },
    });
    await repo.markPublished(tx, requestId, now, bidClosesAt(dateOnly(current.bidDeadline!)));

    const recipientIds = await show.findMatchingArtisanIds(tx, {
      categoryId: current.categoryId!,
      stageIds: current.stages.map(({ id }) => id),
      referenceProductId: current.referenceProductId,
    });
    await ntf.notifyMany(
      tx,
      [...new Set(recipientIds)].map((recipientId) => ({
        recipientId,
        type: 'NTF_01' as const,
        summary: rfqNotificationSummaries.newMatchingRequest(current.title, current.quantity!),
        targetType: 'QUOTE_REQUEST' as const,
        targetId: requestId,
        quoteRequestId: requestId,
      })),
      { actorId: buyerId },
    );
    return ownerDetail(tx, requestId, now);
  });
  if (!result.found) throw rfqErrors.create('ERR-RFQ-15');
  await invalidateGuestReads(requestId);
  return result.value;
}

export async function cancelQuoteRequest(
  buyerId: string,
  requestId: string,
  input: CancelQuoteRequestBody = {},
  now: Date = new Date(),
): Promise<Schema<'QuoteRequestDetail'>> {
  const getCancellationUserIds = async (tx: Tx): Promise<string[]> => {
    const request = await repo.findForWrite(tx, requestId);
    if (!request) return [buyerId];
    const bids = await repo.findCancellationBids(tx, requestId);
    return [...new Set([request.buyerId, ...bids.map((bid) => bid.artisanId)])];
  };

  const result = await withRequestAndUserLock(
    requestId,
    getCancellationUserIds,
    async (tx) => {
      const current = await repo.findForWrite(tx, requestId);
      if (!current || current.buyerId !== buyerId) throw rfqErrors.create('ERR-RFQ-15');
      if (current.status === 'CANCELLED') throw rfqErrors.create('ERR-RFQ-09');
      if (current.status === 'EXPIRED') throw rfqErrors.create('ERR-RFQ-08');
      if (
        current.status === 'ACCEPTED' ||
        current.status === 'IN_PRODUCTION' ||
        current.status === 'DELIVERED'
      ) {
        throw rfqErrors.create('ERR-RFQ-07');
      }
      if (current.status !== 'SENT' && current.status !== 'BIDDING') {
        throw rfqErrors.create('ERR-RFQ-15');
      }

      await transition(tx, {
        code: current.status === 'SENT' ? 'ST-04' : 'ST-05',
        entityType: 'QUOTE_REQUEST',
        entityId: requestId,
        quoteRequestId: requestId,
        actorId: buyerId,
        reason: input.reason,
      });
      await repo.cancelRequest(tx, requestId, input.reason, now);

      const bids = await repo.findCancellationBids(tx, requestId);
      for (const bid of bids) {
        if (bid.status === 'SUBMITTED') {
          await transition(tx, {
            code: 'ST-18',
            entityType: 'BID',
            entityId: bid.id,
            quoteRequestId: requestId,
            reason: input.reason,
          });
        }
      }

      await ntf.notifyMany(
        tx,
        [...new Set(bids.map((bid) => bid.artisanId))].map((artisanId) => ({
          recipientId: artisanId,
          type: 'NTF_08' as const,
          summary: `Yêu cầu ${current.title} đã bị người mua hủy`,
          targetType: 'QUOTE_REQUEST' as const,
          targetId: requestId,
          quoteRequestId: requestId,
        })),
        { actorId: buyerId },
      );

      return ownerDetail(tx, requestId, now);
    },
    { conflictCode: 'ERR-RFQ-13', expiryErrorCode: 'ERR-RFQ-08' },
  );
  if (!result.found) throw rfqErrors.create('ERR-RFQ-15');
  await invalidateGuestReads(requestId);
  return result.value;
}

export async function listMyQuoteRequests(
  buyerId: string,
  query: ListMyQuoteRequestsQuery,
): Promise<Page<Schema<'MyQuoteRequestItem'>>> {
  const size = PAGE_SIZE.quoteRequests;
  const [rows, total] = await Promise.all([
    repo.findMyQuoteRequests(buyerId, query.status, skipTake(query.page, size)),
    repo.countMyQuoteRequests(buyerId, query.status),
  ]);
  return toPage(
    rows.map((row) => toMyQuoteRequestItem(row)),
    total,
    query.page,
    size,
  );
}

const guestDetailKey = (requestId: string) => `cache:rfq:guest:${requestId}`;

async function invalidateGuestReads(requestId: string): Promise<void> {
  await Promise.all([
    invalidate(guestDetailKey(requestId)),
    invalidatePrefix('cache:rfq:guest:list:'),
  ]);
}

type ViewerRequest = Pick<repo.DetailRow, 'buyerId' | 'status'>;
type ViewerBid = repo.DetailRow['bids'][number] | undefined;

/** SRS 6.2 priority order. Exactly one class is returned for every viewer. */
export function resolveViewerClass(
  user: AuthUser | undefined,
  request: ViewerRequest,
  viewerBid?: ViewerBid,
): ViewerClass {
  if (user?.id === request.buyerId) return 'V1';
  if (user?.role === 'ARTISAN' && user.status === 'ACTIVE' && user.profileStatus === 'APPROVED') {
    if (viewerBid?.status === 'ACCEPTED') return 'V2';
    if (viewerBid) return 'V3';
    return 'V4';
  }
  if (user?.role === 'ADMIN') {
    return request.status === 'SENT' || request.status === 'BIDDING' ? 'V5' : 'V6';
  }
  return user ? 'V7' : 'V8';
}

function assertDetailVisible(request: repo.DetailRow, viewerClass: ViewerClass): void {
  if (request.status === 'DRAFT' && viewerClass !== 'V1') {
    throw rfqErrors.create('ERR-RFQ-15');
  }
  if (
    request.status === 'CANCELLED' &&
    request.cancelledBy === 'ADMIN' &&
    !['V1', 'V3', 'V6'].includes(viewerClass)
  ) {
    throw rfqErrors.create('ERR-RFQ-15');
  }
}

function approvedArtisan(user: AuthUser | undefined): user is AuthUser {
  return user?.role === 'ARTISAN' && user.status === 'ACTIVE' && user.profileStatus === 'APPROVED';
}

async function matchRequest(artisanId: string, request: repo.BoardRow): Promise<boolean> {
  if (!request.categoryId) return false;
  return show.isMatch(artisanId, {
    categoryId: request.categoryId,
    stageIds: request.stages.map(({ id }) => id),
    referenceProductId: request.referenceProductId,
  });
}

async function loadBoardPage(
  user: AuthUser | undefined,
  query: ListQuoteRequestsQuery,
  now: Date,
): Promise<Page<Schema<'QuoteRequestSummary'>>> {
  const size = PAGE_SIZE.quoteRequests;
  if (!approvedArtisan(user)) {
    const [rows, total] = await Promise.all([
      repo.findBoardRows(query.state, query.categoryId, now, skipTake(query.page, size)),
      repo.countBoardRows(query.state, query.categoryId, now),
    ]);
    return toPage(
      rows.map((row) => toQuoteRequestSummary(row, now)),
      total,
      query.page,
      size,
    );
  }

  let rows: repo.BoardRow[];
  let total: number;
  if (query.state === 'OPEN') {
    // OPEN results need a global match-first sort before pagination.
    rows = await repo.findBoardRows(query.state, query.categoryId, now);
    total = rows.length;
  } else {
    [rows, total] = await Promise.all([
      repo.findBoardRows(query.state, query.categoryId, now, skipTake(query.page, size)),
      repo.countBoardRows(query.state, query.categoryId, now),
    ]);
  }
  const bidIds = await repo.findBidRequestIds(
    user.id,
    rows.map(({ id }) => id),
  );
  const matchIds = await show.findMatchingRequestIds(
    user.id,
    rows.flatMap((row) =>
      row.categoryId
        ? [
            {
              id: row.id,
              categoryId: row.categoryId,
              stageIds: row.stages.map(({ id }) => id),
              referenceProductId: row.referenceProductId,
            },
          ]
        : [],
    ),
  );
  const enriched = rows.map((row) => ({
    row,
    isMatch: matchIds.has(row.id),
    hasMyBid: bidIds.has(row.id),
  }));
  if (query.state === 'OPEN') {
    enriched.sort(
      (a, b) =>
        Number(b.isMatch) - Number(a.isMatch) ||
        (b.row.postedAt?.getTime() ?? 0) - (a.row.postedAt?.getTime() ?? 0) ||
        b.row.id.localeCompare(a.row.id),
    );
  }
  const start = (query.page - 1) * size;
  const pageItems = query.state === 'OPEN' ? enriched.slice(start, start + size) : enriched;
  return toPage(
    pageItems.map(({ row, isMatch, hasMyBid }) =>
      toQuoteRequestSummary(row, now, { isMatch, hasMyBid }),
    ),
    total,
    query.page,
    size,
  );
}

export async function listQuoteRequests(
  user: AuthUser | undefined,
  query: ListQuoteRequestsQuery,
  now: Date = new Date(),
): Promise<Page<Schema<'QuoteRequestSummary'>>> {
  if (user) return loadBoardPage(user, query, now);
  return cached(
    `cache:rfq:guest:list:${hashQuery(query)}`,
    () => loadBoardPage(undefined, query, now),
    60,
  );
}

async function applyReadExpiry(requestId: string, now: Date): Promise<void> {
  const snapshot = await repo.findExpirySnapshot(requestId);
  if (
    !snapshot?.bidClosesAt ||
    !['SENT', 'BIDDING'].includes(snapshot.status) ||
    snapshot.bidClosesAt > now
  ) {
    return;
  }
  try {
    await withRequestLock(requestId, async () => undefined, {
      skipLocked: true,
      expiryErrorCode: 'ERR-RFQ-08',
    });
  } catch (error) {
    if (!(error instanceof AppError) || error.code !== 'ERR-RFQ-08') throw error;
    await invalidateGuestReads(requestId);
  }
}

async function loadDetail(
  user: AuthUser | undefined,
  requestId: string,
  now: Date,
): Promise<Schema<'QuoteRequestDetail'>> {
  const artisanId = approvedArtisan(user) ? user.id : undefined;
  const request = await repo.findDetail(requestId, artisanId);
  if (!request) throw rfqErrors.create('ERR-RFQ-15');
  const viewerClass = resolveViewerClass(user, request, request.bids[0]);
  assertDetailVisible(request, viewerClass);
  const isMatch =
    artisanId && ['V2', 'V3', 'V4'].includes(viewerClass)
      ? await matchRequest(artisanId, request)
      : undefined;
  const referenceProductIsPublic = request.referenceProductId
    ? (await prod.getPublicProductRef(request.referenceProductId)) != null
    : false;
  const attachments = ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'].includes(viewerClass)
    ? toFileRefs(await repo.findDetailAttachments(requestId))
    : undefined;
  return toQuoteRequestDetail(
    request,
    viewerClass,
    { isMatch, referenceProductIsPublic, attachments },
    now,
  );
}

export async function getQuoteRequest(
  user: AuthUser | undefined,
  requestId: string,
  now: Date = new Date(),
): Promise<Schema<'QuoteRequestDetail'>> {
  await applyReadExpiry(requestId, now);
  if (user) return loadDetail(user, requestId, now);
  return cached(guestDetailKey(requestId), () => loadDetail(undefined, requestId, now), 60);
}

export async function canAccessAttachments(
  viewer: { id: string; role: string } | undefined,
  requestId: string,
): Promise<boolean> {
  if (!viewer) return false;
  const account = await repo.findAuthViewer(viewer.id);
  if (!account || account.role !== viewer.role || account.status !== 'ACTIVE') return false;
  const user: AuthUser = {
    id: account.id,
    sessionId: '',
    role: account.role,
    status: account.status,
    mustChangePassword: account.mustChangePassword,
    profileStatus: account.artisanProfile?.status,
    showroomId: account.showroom?.id,
  };
  const request = await repo.findDetail(requestId, approvedArtisan(user) ? user.id : undefined);
  if (!request) return false;
  const viewerClass = resolveViewerClass(user, request, request.bids[0]);
  try {
    assertDetailVisible(request, viewerClass);
  } catch {
    return false;
  }
  return ['V1', 'V2', 'V3', 'V4', 'V5', 'V6'].includes(viewerClass);
}

export async function listOpenSummaries(
  n: number,
  now: Date = new Date(),
): Promise<Schema<'QuoteRequestSummary'>[]> {
  const take = Math.max(0, Math.floor(n));
  if (take === 0) return [];
  return (await repo.listOpenRows(take, now)).map((row) => toQuoteRequestSummary(row, now));
}

export async function countByStatus(): Promise<Record<QuoteRequestStatus, number>> {
  const result: Record<QuoteRequestStatus, number> = {
    DRAFT: 0,
    SENT: 0,
    BIDDING: 0,
    ACCEPTED: 0,
    IN_PRODUCTION: 0,
    DELIVERED: 0,
    CANCELLED: 0,
    EXPIRED: 0,
  };
  for (const row of await repo.groupRequestStatusCounts()) result[row.status] = row._count._all;
  return result;
}
