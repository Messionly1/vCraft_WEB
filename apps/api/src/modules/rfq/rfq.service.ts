import type { QuoteRequest, QuoteRequestStatus } from '@prisma/client';
import type { Schema } from '../../contract';
import type { AuthUser } from '../../shared/auth/types';
import * as media from '../media';
import * as ntf from '../ntf';
import * as prod from '../prod';
import * as show from '../show';
import * as bidModule from '../bid';
import * as adm from '../adm';
import * as batchModule from '../batch';
import { prisma } from '../../shared/db/prisma';
import type { Tx } from '../../shared/db/prisma';
import {
  REQUEST_STATUS_LABELS,
  lockRow,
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
  DispatchBoardQuery,
  AdminCancelBody,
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

export async function acceptBids(
  buyerId: string,
  requestId: string,
  input: import('./rfq.schemas').AcceptBidsBody,
  now: Date = new Date(),
): Promise<Schema<'AcceptBidsResult'>> {
  const getAcceptanceUserIds = async (tx: Tx): Promise<string[]> => {
    const request = await repo.findAcceptanceUserIds(tx, requestId);
    return [...new Set([buyerId, ...(request?.bids.map(({ artisanId }) => artisanId) ?? [])])];
  };

  const result = await withRequestAndUserLock(requestId, getAcceptanceUserIds, async (tx) => {
    const current = await repo.findForWrite(tx, requestId);
    if (!current || current.buyerId !== buyerId) throw rfqErrors.create('ERR-RFQ-15');
    if (current.status === 'ACCEPTED' || current.status === 'IN_PRODUCTION' || current.status === 'DELIVERED') {
      throw rfqErrors.create('ERR-RFQ-07');
    }
    if (current.status === 'CANCELLED') throw rfqErrors.create('ERR-RFQ-09');
    if (current.status === 'EXPIRED') throw rfqErrors.create('ERR-RFQ-08');
    if (current.status !== 'BIDDING') {
      throw rfqErrors.create('ERR-RFQ-06', {
        params: { status: REQUEST_STATUS_LABELS[current.status] },
        details: { status: current.status },
      });
    }
    if (input.selections.length === 0) throw rfqErrors.create('ERR-RFQ-16');

    const selectionIds = input.selections.map(({ bidId }) => bidId);
    if (new Set(selectionIds).size !== selectionIds.length) throw rfqErrors.create('ERR-RFQ-16');

    const allIds = await tx.bid.findMany({
      where: { quoteRequestId: requestId },
      orderBy: { id: 'asc' },
      select: { id: true },
    });
    for (const { id } of allIds) {
      await tx.$queryRaw`SELECT id FROM "Bid" WHERE id = ${id}::uuid FOR UPDATE`;
    }
    const bids = await repo.findBidsForAcceptance(tx, requestId);
    const byId = new Map(bids.map((bid) => [bid.id, bid]));
    const latestBidRows = () => bids.map((item) => bidModule.toCompareRow(item, current.deliveryDeadline));
    const selectedBids = input.selections.map((selection) => {
      const bid = byId.get(selection.bidId);
      if (!bid || bid.status !== 'SUBMITTED') {
        throw rfqErrors.create('ERR-RFQ-12', {
          params: { 'tên hộ': bid?.artisan.showroom?.name ?? 'hộ được chọn' },
          details: { bids: latestBidRows() },
        });
      }
      return { selection, bid };
    });
    const selected: Array<{
      bid: (typeof bids)[number];
      version: NonNullable<(typeof bids)[number]['versions'][number]>;
    }> = [];
    for (const { selection, bid } of selectedBids) {
      if (bid.currentVersion !== selection.seenVersion) {
        throw rfqErrors.create('ERR-RFQ-11', {
          params: { 'tên hộ': bid.artisan.showroom?.name ?? 'hộ được chọn' },
          details: { currentVersion: bid.currentVersion, bids: latestBidRows() },
        });
      }
      const version = bid.versions[0];
      if (!version || version.versionNo !== selection.seenVersion) {
        throw rfqErrors.create('ERR-RFQ-11', {
          params: { 'tên hộ': bid.artisan.showroom?.name ?? 'hộ được chọn' },
          details: { currentVersion: bid.currentVersion, bids: latestBidRows() },
        });
      }
      selected.push({ bid, version });
    }
    const requestedQuantity = current.quantity ?? 0;
    const selectedQuantity = selected.reduce((sum, item) => sum + item.version.quantity, 0);
    if (selectedQuantity < requestedQuantity) {
      throw rfqErrors.create('ERR-RFQ-10', {
        params: { n: String(requestedQuantity - selectedQuantity) },
        details: { bids: latestBidRows() },
      });
    }

    const selectedIds = new Set(selectionIds);
    const submittedCount = bids.filter((bid) => bid.status === 'SUBMITTED').length;
    await transition(tx, {
      code: 'ST-09',
      entityType: 'QUOTE_REQUEST',
      entityId: requestId,
      quoteRequestId: requestId,
      actorId: buyerId,
    });
    await repo.markAccepted(tx, requestId, now, submittedCount);

    const created: Array<{
      id: string;
      bidId: string;
      bidVersionNo: number;
      quantity: number;
      unitPrice: number;
      committedDate: Date;
      artisanId: string;
      showroom: { id: string; name: string; slug: string | null } | null;
    }> = [];
    for (const { bid, version } of selected) {
      await transition(tx, {
        code: 'ST-16',
        entityType: 'BID',
        entityId: bid.id,
        quoteRequestId: requestId,
      });
      await tx.bid.update({ where: { id: bid.id }, data: { acceptedVersion: version.versionNo } });
      const allotment = await tx.allotment.create({
        data: {
          quoteRequestId: requestId,
          bidId: bid.id,
          artisanId: bid.artisanId,
          bidVersionNo: version.versionNo,
          quantity: version.quantity,
          unitPrice: version.unitPrice,
          committedDate: version.completionDate,
        },
      });
      await transition(tx, {
        code: 'ST-19',
        entityType: 'ALLOTMENT',
        entityId: allotment.id,
        quoteRequestId: requestId,
      });
      created.push({
        id: allotment.id,
        bidId: bid.id,
        bidVersionNo: version.versionNo,
        quantity: version.quantity,
        unitPrice: version.unitPrice,
        committedDate: version.completionDate,
        artisanId: bid.artisanId,
        showroom: bid.artisan.showroom,
      });
      await ntf.notify(tx, {
        recipientId: bid.artisanId,
        type: 'NTF_06',
        summary: rfqNotificationSummaries.bidAccepted(current.title, version.quantity),
        targetType: 'ALLOTMENT',
        targetId: allotment.id,
        quoteRequestId: requestId,
      }, { actorId: buyerId });
    }
    for (const bid of bids) {
      if (bid.status === 'SUBMITTED' && !selectedIds.has(bid.id)) {
        await transition(tx, {
          code: 'ST-17',
          entityType: 'BID',
          entityId: bid.id,
          quoteRequestId: requestId,
        });
        await ntf.notify(tx, {
          recipientId: bid.artisanId,
          type: 'NTF_07',
          summary: rfqNotificationSummaries.bidRejected(current.title),
          targetType: 'BID',
          targetId: bid.id,
          quoteRequestId: requestId,
        }, { actorId: buyerId });
      }
    }
    await tx.quoteRequest.update({
      where: { id: requestId },
      data: { allotmentCount: created.length },
    });
    return {
      request: await ownerDetail(tx, requestId, now),
      allotments: created.map((allotment) => ({
        id: allotment.id,
        quoteRequest: { id: requestId, title: current.title, status: 'ACCEPTED' as const },
        bidId: allotment.bidId,
        bidVersionNo: allotment.bidVersionNo,
        ...(allotment.showroom
          ? {
              artisan: {
                id: allotment.showroom.id,
                name: allotment.showroom.name,
                ...(allotment.showroom.slug ? { slug: allotment.showroom.slug } : {}),
              },
            }
          : {}),
        quantity: allotment.quantity,
        unitPrice: allotment.unitPrice,
        totalAmount: allotment.quantity * allotment.unitPrice,
        committedDate: dateOnly(allotment.committedDate),
        status: 'AWARDED' as const,
        progressPercent: 0,
        isOverdue: dateOnly(now) > dateOnly(allotment.committedDate),
        progressUpdates: [],
        batches: [],
      })),
    };
  }, { conflictCode: 'ERR-RFQ-13', expiryErrorCode: 'ERR-RFQ-08' });
  if (!result.found) throw rfqErrors.create('ERR-RFQ-15');
  await invalidateGuestReads(requestId);
  return result.value;
}

const ADMIN_CLOSED_STATUSES = ['ACCEPTED', 'IN_PRODUCTION', 'DELIVERED', 'CANCELLED', 'EXPIRED'] as const;

export async function listDispatchBoard(query: DispatchBoardQuery) {
  const pageSize = PAGE_SIZE.admin;
  const where = {
    status: query.status && query.status !== 'DRAFT' ? query.status : { not: 'DRAFT' as const },
    ...(query.categoryId ? { categoryId: query.categoryId } : {}),
  };
  const [rows, total] = await Promise.all([
    prisma.quoteRequest.findMany({
      where,
      orderBy: [{ postedAt: 'desc' }, { id: 'desc' }],
      ...skipTake(query.page, pageSize),
      select: {
        id: true, title: true, quantity: true, status: true, cancelledBy: true, bidCount: true,
        bidDeadline: true, deliveryDeadline: true, postedAt: true, acceptedAt: true,
        buyer: { select: { displayName: true } }, category: { select: { id: true, name: true } },
        allotments: { select: {
          artisan: { select: { displayName: true } }, quantity: true, status: true, progressPercent: true,
          _count: { select: { batches: true } },
        } },
      },
    }),
    prisma.quoteRequest.count({ where }),
  ]);
  return toPage(rows.map((row) => ({
    id: row.id,
    title: row.title,
    buyerName: row.buyer.displayName,
    ...(row.category ? { category: row.category } : {}),
    quantity: row.quantity!,
    status: row.status,
    ...(row.cancelledBy ? { cancelledBy: row.cancelledBy } : {}),
    bidCount: row.bidCount,
    bidDeadline: dateOnly(row.bidDeadline!),
    deliveryDeadline: dateOnly(row.deliveryDeadline!),
    ...(row.postedAt ? { postedAt: row.postedAt.toISOString() } : {}),
    ...(row.acceptedAt ? { allotments: row.allotments.map((item) => ({
      artisanName: item.artisan.displayName,
      quantity: item.quantity,
      status: item.status,
      progressPercent: item.progressPercent,
      batchCount: item._count.batches,
    })) } : {}),
  })), total, query.page, pageSize);
}

export async function adminCancelQuoteRequest(adminId: string, requestId: string, input: AdminCancelBody) {
  const recipients = async (tx: Tx) => {
    const request = await tx.quoteRequest.findUnique({ where: { id: requestId }, select: { buyerId: true } });
    const bids = await tx.bid.findMany({ where: { quoteRequestId: requestId }, select: { artisanId: true } });
    return [...new Set([...(request ? [request.buyerId] : []), ...bids.map((bid) => bid.artisanId)])];
  };
  const result = await withRequestAndUserLock(requestId, recipients, async (tx) => {
    const current = await repo.findForWrite(tx, requestId);
    if (!current) throw rfqErrors.create('ERR-RFQ-15');
    if (current.status === 'ACCEPTED' || current.status === 'IN_PRODUCTION' || current.status === 'DELIVERED') {
      throw rfqErrors.create('ERR-RFQ-07');
    }
    if (current.status === 'CANCELLED') throw rfqErrors.create('ERR-RFQ-09');
    if (current.status === 'EXPIRED') throw rfqErrors.create('ERR-RFQ-08');
    if (current.status !== 'SENT' && current.status !== 'BIDDING') throw rfqErrors.create('ERR-RFQ-15');

    await transition(tx, {
      code: 'ST-06', entityType: 'QUOTE_REQUEST', entityId: requestId, quoteRequestId: requestId,
      actorId: adminId, reason: input.reason,
    });
    await tx.quoteRequest.update({ where: { id: requestId }, data: {
      cancelledBy: 'ADMIN', cancelReason: input.reason, cancelledAt: new Date(),
    } });
    const bids = await repo.findCancellationBids(tx, requestId);
    for (const bid of bids) await lockRow(tx, 'Bid', bid.id);
    for (const bid of bids) {
      if (bid.status === 'SUBMITTED') await transition(tx, {
        code: 'ST-18', entityType: 'BID', entityId: bid.id, quoteRequestId: requestId, reason: input.reason,
      });
    }
    await adm.audit(tx, {
      actorId: adminId, action: 'RFQ_CANCEL_VIOLATION', targetType: 'QUOTE_REQUEST',
      targetId: requestId, targetLabel: current.title, reason: input.reason,
    });
    const userIds = [...new Set([current.buyerId, ...bids.map((bid) => bid.artisanId)])];
    await ntf.notifyMany(tx, userIds.map((recipientId) => ({
      recipientId, type: 'NTF_09' as const,
      summary: `Yêu cầu ${current.title} đã bị Admin hủy: ${input.reason}`,
      targetType: 'QUOTE_REQUEST' as const, targetId: requestId, quoteRequestId: requestId,
    })), { actorId: adminId });
    return repo.findOwnerDetail(tx, requestId);
  }, { conflictCode: 'ERR-RFQ-13', expiryErrorCode: 'ERR-RFQ-08' });
  if (!result.found) throw rfqErrors.create('ERR-RFQ-15');
  await invalidateGuestReads(requestId);
  const item = await prisma.quoteRequest.findUnique({ where: { id: requestId }, select: {
    id: true, title: true, quantity: true, status: true, cancelledBy: true, bidCount: true,
    bidDeadline: true, deliveryDeadline: true, postedAt: true, acceptedAt: true,
    buyer: { select: { displayName: true } }, category: { select: { id: true, name: true } },
    allotments: { select: { artisan: { select: { displayName: true } }, quantity: true, status: true, progressPercent: true, _count: { select: { batches: true } } } },
  } });
  if (!item) throw rfqErrors.create('ERR-RFQ-15');
  return {
    id: item.id, title: item.title, buyerName: item.buyer.displayName,
    ...(item.category ? { category: item.category } : {}), quantity: item.quantity!, status: item.status,
    ...(item.cancelledBy ? { cancelledBy: item.cancelledBy } : {}), bidCount: item.bidCount,
    bidDeadline: dateOnly(item.bidDeadline!), deliveryDeadline: dateOnly(item.deliveryDeadline!),
    ...(item.postedAt ? { postedAt: item.postedAt.toISOString() } : {}),
    ...(item.acceptedAt ? { allotments: item.allotments.map((row) => ({ artisanName: row.artisan.displayName, quantity: row.quantity, status: row.status, progressPercent: row.progressPercent, batchCount: row._count.batches })) } : {}),
  };
}

export async function getQuoteRequestHistory(viewer: AuthUser, requestId: string) {
  const request = await prisma.quoteRequest.findUnique({
    where: { id: requestId },
    select: { buyerId: true, status: true, cancelledBy: true, bids: { select: { id: true, artisanId: true, allotment: { select: { id: true } } } } },
  });
  const isBuyerOwner = viewer.role === 'BUYER' && viewer.id === request?.buyerId;
  const isRelatedArtisan = viewer.role === 'ARTISAN' && request?.bids.some((bid) => bid.artisanId === viewer.id);
  if (!request || (request.status === 'DRAFT' && !isBuyerOwner) ||
      (viewer.role === 'BUYER' && !isBuyerOwner) ||
      (viewer.role === 'ARTISAN' && !isRelatedArtisan) ||
      (request.cancelledBy === 'ADMIN' && viewer.id !== request.buyerId && viewer.role !== 'ADMIN' && !request.bids.some((bid) => bid.artisanId === viewer.id))) {
    throw rfqErrors.create('ERR-RFQ-15');
  }
  const closed = ADMIN_CLOSED_STATUSES.includes(request.status as (typeof ADMIN_CLOSED_STATUSES)[number]);
  const allowedBidIds = viewer.role === 'BUYER' && viewer.id === request.buyerId
    ? undefined : new Set(request.bids.filter((bid) => bid.artisanId === viewer.id).map((bid) => bid.id));
  const allowedAllotmentIds = viewer.role === 'BUYER' && viewer.id === request.buyerId
    ? undefined : new Set(request.bids.filter((bid) => bid.artisanId === viewer.id && bid.allotment).map((bid) => bid.allotment!.id));
  const rows = await prisma.statusHistory.findMany({
    where: { quoteRequestId: requestId }, include: { actor: { select: { displayName: true } } },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  });
  const visible = rows.filter((row) => {
    if (row.entityType === 'QUOTE_REQUEST') return true;
    if (viewer.role === 'ADMIN') return closed;
    if (viewer.role === 'BUYER' && viewer.id === request.buyerId) return true;
    return row.entityType === 'BID' ? allowedBidIds?.has(row.entityId) : allowedAllotmentIds?.has(row.entityId);
  });
  const output = visible.map((row) => {
    const ownEntity = row.entityType === 'QUOTE_REQUEST' || viewer.role === 'BUYER' ||
      (row.entityType === 'BID' ? allowedBidIds?.has(row.entityId) : allowedAllotmentIds?.has(row.entityId));
    return {
      id: row.id, entityType: row.entityType, entityId: row.entityId,
      ...(row.fromStatus ? { fromStatus: row.fromStatus } : {}), toStatus: row.toStatus,
      transitionCode: row.transitionCode,
      actorName: row.actorId == null ? 'Hệ thống' : ownEntity || viewer.role !== 'ARTISAN' ? row.actor?.displayName ?? 'Hệ thống' : 'Hộ khác',
      ...(row.reason ? { reason: row.reason } : {}), ...(row.bidVersionNo != null ? { bidVersionNo: row.bidVersionNo } : {}),
      createdAt: row.createdAt.toISOString(),
    };
  });
  return { items: output };
}

export async function adminGetClosedRequestBids(adminId: string, requestId: string) {
  const request = await prisma.quoteRequest.findUnique({ where: { id: requestId }, select: { id: true, status: true, title: true } });
  if (!request) throw rfqErrors.create('ERR-RFQ-15');
  if (!ADMIN_CLOSED_STATUSES.includes(request.status as (typeof ADMIN_CLOSED_STATUSES)[number])) {
    throw rfqErrors.create('ERR-RFQ-24');
  }
  await withTx(async (tx) => adm.audit(tx, {
    actorId: adminId, action: 'RFQ_VIEW_CLOSED_BIDS', targetType: 'QUOTE_REQUEST',
    targetId: requestId, targetLabel: request.title,
  }));
  const admin: AuthUser = { id: adminId, sessionId: '', role: 'ADMIN', status: 'ACTIVE', mustChangePassword: false };
  const [requestDetail, bidRows, allotments] = await Promise.all([
    getQuoteRequest(admin, requestId),
    prisma.bid.findMany({ where: { quoteRequestId: requestId }, select: { id: true }, orderBy: [{ firstSubmittedAt: 'asc' }, { id: 'asc' }] }),
    prisma.allotment.findMany({ where: { quoteRequestId: requestId }, include: {
      quoteRequest: { select: { id: true, title: true, status: true } },
      artisan: { select: { status: true, showroom: { select: { id: true, name: true, slug: true, status: true } } } },
      progressUpdates: { orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] },
      batches: { include: { batch: { include: { product: { select: { name: true } } } } } },
    } }),
  ]);
  const bids = await Promise.all(bidRows.map(({ id }) => bidModule.getBid(admin, id)));
  return { request: requestDetail, bids, allotments: allotments.map((row) => ({
    id: row.id, quoteRequest: row.quoteRequest, bidId: row.bidId, bidVersionNo: row.bidVersionNo,
    ...(row.artisan.showroom ? { artisan: { id: row.artisan.showroom.id, name: row.artisan.showroom.name,
      ...(row.artisan.status === 'ACTIVE' && row.artisan.showroom.status === 'PUBLISHED' ? { slug: row.artisan.showroom.slug } : {}) } } : {}),
    quantity: row.quantity, unitPrice: row.unitPrice, totalAmount: row.quantity * row.unitPrice,
    committedDate: dateOnly(row.committedDate), status: row.status, progressPercent: row.progressPercent,
    isOverdue: row.committedDate < new Date() && row.status !== 'HANDED_OVER' && row.status !== 'DELIVERED',
    ...(row.startedAt ? { startedAt: row.startedAt.toISOString() } : {}),
    ...(row.handedOverAt ? { handedOverAt: row.handedOverAt.toISOString() } : {}),
    ...(row.handoverNote ? { handoverNote: row.handoverNote } : {}),
    ...(row.deliveredAt ? { deliveredAt: row.deliveredAt.toISOString() } : {}),
    progressUpdates: row.progressUpdates.map((item) => ({ id: item.id, percent: item.percent, ...(item.note ? { note: item.note } : {}), createdAt: item.createdAt.toISOString() })),
    batches: row.batches.map(({ batch }) => ({ id: batch.id, code: batch.code, productName: batch.product.name, status: batch.status, publicUrl: batchModule.batchPublicUrl(batch.code) })),
  })) };
}

export async function adminListBidMessages(adminId: string, bidId: string, before?: string) {
  const bid = await prisma.bid.findUnique({ where: { id: bidId }, select: { quoteRequestId: true, quoteRequest: { select: { status: true, title: true } } } });
  if (!bid) throw bidModule.bidErrors.create('ERR-BID-10');
  if (!ADMIN_CLOSED_STATUSES.includes(bid.quoteRequest.status as (typeof ADMIN_CLOSED_STATUSES)[number])) throw rfqErrors.create('ERR-RFQ-24');
  await withTx(async (tx) => adm.audit(tx, {
    actorId: adminId, action: 'RFQ_VIEW_CONVERSATION', targetType: 'BID', targetId: bidId,
    targetLabel: bid.quoteRequest.title,
  }));
  const rows = await prisma.message.findMany({
    where: { bidId, ...(before ? { createdAt: { lt: new Date(before) } } : {}) },
    include: { sender: { select: { id: true, displayName: true, role: true } } },
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }], take: PAGE_SIZE.messages + 1,
  });
  const hasMore = rows.length > PAGE_SIZE.messages;
  const page = rows.slice(0, PAGE_SIZE.messages).reverse();
  const images = await media.listFor('MESSAGE', page.map(({ id }) => id));
  return {
    items: page.map((row) => ({ id: row.id, sender: row.sender, ...(row.content ? { content: row.content } : {}), images: images.get(row.id) ?? [], createdAt: row.createdAt.toISOString() })),
    hasMore, channel: { isOpen: false },
  };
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
