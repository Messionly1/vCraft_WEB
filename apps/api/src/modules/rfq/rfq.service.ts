import type { QuoteRequest, QuoteRequestStatus } from '@prisma/client';
import type { Schema } from '../../contract';
import type { AuthUser } from '../../shared/auth/types';
import * as batch from '../batch';
import * as media from '../media';
import * as ntf from '../ntf';
import * as prod from '../prod';
import * as show from '../show';
import * as bidModule from '../bid';
import * as adm from '../adm';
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
  toDispatchItem,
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
  HandOverInput,
  ListMyAllotmentsQuery,
  ProgressInput,
} from './rfq.schemas';
import { transition } from './rfq.state';
import { rfqNotificationSummaries } from './rfq.notifications';
import { toAllotment, toAllotmentListItem } from './rfq.allotment.mapper';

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
        throw rfqErrors.create('ERR-RFQ-06', {
          params: { status: REQUEST_STATUS_LABELS[current.status] },
          details: { currentStatus: current.status },
        });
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
          summary: rfqNotificationSummaries.requestCancelledByBuyer(current.title),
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

  const result = await withRequestAndUserLock(
    requestId,
    getAcceptanceUserIds,
    async (tx) => {
      const current = await repo.findForWrite(tx, requestId);
      if (!current || current.buyerId !== buyerId) throw rfqErrors.create('ERR-RFQ-15');
      if (
        current.status === 'ACCEPTED' ||
        current.status === 'IN_PRODUCTION' ||
        current.status === 'DELIVERED'
      ) {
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
      const latestBidRows = () =>
        bids.map((item) => bidModule.toCompareRow(item, current.deliveryDeadline));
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
          params: { n: (requestedQuantity - selectedQuantity).toLocaleString('vi-VN') },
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
        await tx.bid.update({
          where: { id: bid.id },
          data: { acceptedVersion: version.versionNo },
        });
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
        await ntf.notify(
          tx,
          {
            recipientId: bid.artisanId,
            type: 'NTF_06',
            summary: rfqNotificationSummaries.bidAccepted(current.title, version.quantity),
            targetType: 'ALLOTMENT',
            targetId: allotment.id,
            quoteRequestId: requestId,
          },
          { actorId: buyerId },
        );
      }
      for (const bid of bids) {
        if (bid.status === 'SUBMITTED' && !selectedIds.has(bid.id)) {
          await transition(tx, {
            code: 'ST-17',
            entityType: 'BID',
            entityId: bid.id,
            quoteRequestId: requestId,
          });
          await ntf.notify(
            tx,
            {
              recipientId: bid.artisanId,
              type: 'NTF_07',
              summary: rfqNotificationSummaries.bidRejected(current.title),
              targetType: 'BID',
              targetId: bid.id,
              quoteRequestId: requestId,
            },
            { actorId: buyerId },
          );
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
          isOverdue: vnDate(now) > dateOnly(allotment.committedDate),
          progressUpdates: [],
          batches: [],
        })),
      };
    },
    { conflictCode: 'ERR-RFQ-13', expiryErrorCode: 'ERR-RFQ-08' },
  );
  if (!result.found) throw rfqErrors.create('ERR-RFQ-15');
  await invalidateGuestReads(requestId);
  return result.value;
}

const ADMIN_CLOSED_STATUSES = [
  'ACCEPTED',
  'IN_PRODUCTION',
  'DELIVERED',
  'CANCELLED',
  'EXPIRED',
] as const;

export async function listDispatchBoard(query: DispatchBoardQuery) {
  const pageSize = PAGE_SIZE.admin;
  const [rows, total] = await repo.findDispatchBoard(query);
  return toPage(rows.map(toDispatchItem), total, query.page, pageSize);
}

export async function adminCancelQuoteRequest(
  adminId: string,
  requestId: string,
  input: AdminCancelBody,
) {
  const recipients = async (tx: Tx) => {
    const request = await repo.findCancellationRecipients(tx, requestId);
    return [
      ...new Set([
        ...(request ? [request.buyerId] : []),
        ...(request?.bids.map((bid) => bid.artisanId) ?? []),
      ]),
    ];
  };
  const result = await withRequestAndUserLock(
    requestId,
    recipients,
    async (tx) => {
      const current = await repo.findForWrite(tx, requestId);
      if (!current) throw rfqErrors.create('ERR-RFQ-15');
      if (
        current.status === 'ACCEPTED' ||
        current.status === 'IN_PRODUCTION' ||
        current.status === 'DELIVERED'
      ) {
        throw rfqErrors.create('ERR-RFQ-07');
      }
      if (current.status === 'CANCELLED') throw rfqErrors.create('ERR-RFQ-09');
      if (current.status === 'EXPIRED') throw rfqErrors.create('ERR-RFQ-08');
      if (current.status !== 'SENT' && current.status !== 'BIDDING')
        throw rfqErrors.create('ERR-RFQ-15');

      await transition(tx, {
        code: 'ST-06',
        entityType: 'QUOTE_REQUEST',
        entityId: requestId,
        quoteRequestId: requestId,
        actorId: adminId,
        reason: input.reason,
      });
      await repo.setAdminCancellation(tx, requestId, input.reason, new Date());
      const bids = await repo.findCancellationBids(tx, requestId);
      for (const bid of bids) await lockRow(tx, 'Bid', bid.id);
      for (const bid of bids) {
        if (bid.status === 'SUBMITTED')
          await transition(tx, {
            code: 'ST-18',
            entityType: 'BID',
            entityId: bid.id,
            quoteRequestId: requestId,
            reason: input.reason,
          });
      }
      await adm.audit(tx, {
        actorId: adminId,
        action: 'RFQ_CANCEL_VIOLATION',
        targetType: 'QUOTE_REQUEST',
        targetId: requestId,
        targetLabel: current.title,
        reason: input.reason,
      });
      const userIds = [...new Set([current.buyerId, ...bids.map((bid) => bid.artisanId)])];
      await ntf.notifyMany(
        tx,
        userIds.map((recipientId) => ({
          recipientId,
          type: 'NTF_09' as const,
          summary: rfqNotificationSummaries.requestCancelledByAdmin(current.title, input.reason),
          targetType: 'QUOTE_REQUEST' as const,
          targetId: requestId,
          quoteRequestId: requestId,
        })),
        { actorId: adminId },
      );
      return repo.findOwnerDetail(tx, requestId);
    },
    { conflictCode: 'ERR-RFQ-13', expiryErrorCode: 'ERR-RFQ-08' },
  );
  if (!result.found) throw rfqErrors.create('ERR-RFQ-15');
  await invalidateGuestReads(requestId);
  const item = await repo.findDispatchItem(requestId);
  if (!item) throw rfqErrors.create('ERR-RFQ-15');
  return toDispatchItem(item);
}

export async function getQuoteRequestHistory(viewer: AuthUser, requestId: string) {
  const request = await repo.findHistoryContext(requestId);
  const isBuyerOwner = viewer.role === 'BUYER' && viewer.id === request?.buyerId;
  const isRelatedArtisan =
    viewer.role === 'ARTISAN' && request?.bids.some((bid) => bid.artisanId === viewer.id);
  if (
    !request ||
    (request.status === 'DRAFT' && !isBuyerOwner) ||
    (viewer.role === 'BUYER' && !isBuyerOwner) ||
    (viewer.role === 'ARTISAN' && !isRelatedArtisan)
  ) {
    throw rfqErrors.create('ERR-RFQ-15');
  }
  const closed = ADMIN_CLOSED_STATUSES.includes(
    request.status as (typeof ADMIN_CLOSED_STATUSES)[number],
  );
  const allowedBidIds =
    viewer.role === 'BUYER' && viewer.id === request.buyerId
      ? undefined
      : new Set(request.bids.filter((bid) => bid.artisanId === viewer.id).map((bid) => bid.id));
  const allowedAllotmentIds =
    viewer.role === 'BUYER' && viewer.id === request.buyerId
      ? undefined
      : new Set(
          request.bids
            .filter((bid) => bid.artisanId === viewer.id && bid.allotment)
            .map((bid) => bid.allotment!.id),
        );
  const rows = await repo.findRequestStatusHistory(requestId);
  const visible = rows.filter((row) => {
    if (row.entityType === 'QUOTE_REQUEST') return true;
    if (viewer.role === 'ADMIN') return closed;
    if (viewer.role === 'BUYER' && viewer.id === request.buyerId) return true;
    return row.entityType === 'BID'
      ? allowedBidIds?.has(row.entityId)
      : allowedAllotmentIds?.has(row.entityId);
  });
  const output = visible.map((row) => {
    const ownEntity =
      row.entityType === 'QUOTE_REQUEST' ||
      viewer.role === 'BUYER' ||
      (row.entityType === 'BID'
        ? allowedBidIds?.has(row.entityId)
        : allowedAllotmentIds?.has(row.entityId));
    return {
      id: row.id,
      entityType: row.entityType,
      entityId: row.entityId,
      ...(row.fromStatus ? { fromStatus: row.fromStatus } : {}),
      toStatus: row.toStatus,
      transitionCode: row.transitionCode,
      actorName:
        row.actorId == null
          ? 'Hệ thống'
          : ownEntity || viewer.role !== 'ARTISAN'
            ? (row.actor?.displayName ?? 'Hệ thống')
            : 'Hộ khác',
      ...(row.reason ? { reason: row.reason } : {}),
      ...(row.bidVersionNo != null ? { bidVersionNo: row.bidVersionNo } : {}),
      createdAt: row.createdAt.toISOString(),
    };
  });
  return { items: output };
}

export async function adminGetClosedRequestBids(adminId: string, requestId: string) {
  const request = await repo.findAdminClosedRequest(requestId);
  if (!request) throw rfqErrors.create('ERR-RFQ-15');
  if (!ADMIN_CLOSED_STATUSES.includes(request.status as (typeof ADMIN_CLOSED_STATUSES)[number])) {
    throw rfqErrors.create('ERR-RFQ-24');
  }
  await withTx(async (tx) =>
    adm.audit(tx, {
      actorId: adminId,
      action: 'RFQ_VIEW_CLOSED_BIDS',
      targetType: 'QUOTE_REQUEST',
      targetId: requestId,
      targetLabel: request.title,
    }),
  );
  const [requestDetail, bidIds, allotments] = await Promise.all([
    loadAdminClosedRequestDetail(requestId),
    bidModule.listBidIdsForRequest(requestId),
    repo.findRequestAllotments(requestId),
  ]);
  const [bids, batchRefs] = await Promise.all([
    Promise.all(bidIds.map((bidId) => bidModule.getBidForAdmin(bidId))),
    batch.getBatchRefs(allotments.flatMap((row) => row.batches.map(({ batchId }) => batchId))),
  ]);
  return {
    request: requestDetail,
    bids,
    allotments: allotments.map((row) =>
      toAllotment(row, batchRefs, { id: adminId, role: 'ADMIN' }),
    ),
  };
}

export async function adminListBidMessages(adminId: string, bidId: string, before?: string) {
  const bid = await bidModule.getAdminMessageContext(bidId);
  if (
    !ADMIN_CLOSED_STATUSES.includes(
      bid.quoteRequest.status as (typeof ADMIN_CLOSED_STATUSES)[number],
    )
  ) {
    throw rfqErrors.create('ERR-RFQ-24');
  }
  await withTx(async (tx) =>
    adm.audit(tx, {
      actorId: adminId,
      action: 'RFQ_VIEW_CONVERSATION',
      targetType: 'BID',
      targetId: bidId,
      targetLabel: bid.quoteRequest.title,
    }),
  );
  return bidModule.listMessagesForAdmin(bidId, before);
}

const notFoundAllotment = () => rfqErrors.create('ERR-RFQ-15');

function invalidAllotmentState(status: string) {
  return rfqErrors.create('ERR-RFQ-17', { params: { status }, details: { status } });
}

function lockedAllotment<T>(
  allotmentId: string,
  operation: (tx: Tx, row: repo.AllotmentRow) => Promise<T>,
) {
  return (async () => {
    const identity = await repo.findAllotmentRequestId(allotmentId);
    if (!identity) throw notFoundAllotment();
    const getUserIds = async (tx: Tx): Promise<string[]> => {
      const row = await repo.findAllotmentLockUserIds(tx, allotmentId);
      return row ? [row.quoteRequest.buyerId, row.artisanId] : [];
    };
    const result = await withRequestAndUserLock(
      identity.quoteRequestId,
      getUserIds,
      async (tx) => {
        if (!(await lockRow(tx, 'Allotment', allotmentId))) throw notFoundAllotment();
        const row = await repo.findAllotmentForWrite(tx, allotmentId);
        if (!row || row.quoteRequestId !== identity.quoteRequestId) throw notFoundAllotment();
        return operation(tx, row);
      },
      { conflictCode: 'ERR-RFQ-13' },
    );
    if (!result.found) throw notFoundAllotment();
    return result.value;
  })();
}

async function allotmentResponse(
  allotmentId: string,
  viewer: { id: string; role: string },
  now: Date = new Date(),
): Promise<Schema<'Allotment'>> {
  const row = await repo.findAllotment(allotmentId);
  if (!row) throw notFoundAllotment();
  const refs = await batch.getBatchRefs(row.batches.map(({ batchId }) => batchId));
  return toAllotment(row, refs, viewer, now);
}

export async function listRequestAllotments(
  buyerId: string,
  requestId: string,
  now: Date = new Date(),
): Promise<Schema<'Allotment'>[]> {
  const owner = await repo.findOwnerId(requestId);
  if (!owner || owner.buyerId !== buyerId) throw notFoundAllotment();
  const rows = await repo.findRequestAllotments(requestId);
  const refs = await batch.getBatchRefs(
    rows.flatMap((row) => row.batches.map(({ batchId }) => batchId)),
  );
  return rows.map((row) => toAllotment(row, refs, { id: buyerId, role: 'BUYER' }, now));
}

export async function listMyAllotments(
  artisanId: string,
  query: ListMyAllotmentsQuery,
  now: Date = new Date(),
): Promise<Page<Schema<'AllotmentListItem'>>> {
  const pageSize = PAGE_SIZE.quoteRequests;
  const [rows, total] = await Promise.all([
    repo.findMyAllotments(artisanId, query.status, query.page),
    repo.countMyAllotments(artisanId, query.status),
  ]);
  return toPage(
    rows.map((row) => toAllotmentListItem(row, now)),
    total,
    query.page,
    pageSize,
  );
}

export async function getAllotment(
  viewer: AuthUser,
  allotmentId: string,
  now: Date = new Date(),
): Promise<Schema<'Allotment'>> {
  const row = await repo.findAllotment(allotmentId);
  if (!row) throw notFoundAllotment();
  if (viewer.role === 'BUYER' && row.quoteRequest.buyer.id !== viewer.id) throw notFoundAllotment();
  if (viewer.role === 'ARTISAN' && row.artisanId !== viewer.id) throw notFoundAllotment();
  return allotmentResponse(allotmentId, viewer, now);
}

export async function startAllotment(
  artisanId: string,
  allotmentId: string,
  now: Date = new Date(),
): Promise<Schema<'Allotment'>> {
  const requestId = await lockedAllotment(allotmentId, async (tx, row) => {
    if (row.artisanId !== artisanId) throw notFoundAllotment();
    if (row.status !== 'AWARDED') throw invalidAllotmentState(row.status);
    const firstStart = row.quoteRequest.status === 'ACCEPTED';
    if (!firstStart && row.quoteRequest.status !== 'IN_PRODUCTION') {
      throw invalidAllotmentState(row.quoteRequest.status);
    }
    await transition(tx, {
      code: 'ST-20',
      entityType: 'ALLOTMENT',
      entityId: row.id,
      quoteRequestId: row.quoteRequestId,
      actorId: artisanId,
    });
    await repo.startAllotment(tx, row.id, now);
    if (firstStart) {
      await transition(tx, {
        code: 'ST-10',
        entityType: 'QUOTE_REQUEST',
        entityId: row.quoteRequestId,
        quoteRequestId: row.quoteRequestId,
      });
    }
    await ntf.notify(
      tx,
      {
        recipientId: row.quoteRequest.buyer.id,
        type: 'NTF_11',
        summary: rfqNotificationSummaries.allotmentStarted(
          row.artisan.showroom?.name ?? '',
          row.quoteRequest.title,
          firstStart,
        ),
        targetType: 'ALLOTMENT',
        targetId: row.id,
        quoteRequestId: row.quoteRequestId,
      },
      { actorId: artisanId },
    );
    if (firstStart) {
      const artisanIds = await repo.findAcceptedArtisanIds(tx, row.quoteRequestId);
      await ntf.notifyMany(
        tx,
        [...new Set(artisanIds.map(({ artisanId: id }) => id))]
          .filter((id) => id !== artisanId)
          .map((recipientId) => ({
            recipientId,
            type: 'NTF_14' as const,
            summary: rfqNotificationSummaries.requestInProduction(row.quoteRequest.title),
            targetType: 'QUOTE_REQUEST' as const,
            targetId: row.quoteRequestId,
            quoteRequestId: row.quoteRequestId,
          })),
        { actorId: artisanId },
      );
    }
    return firstStart ? row.quoteRequestId : undefined;
  });
  if (requestId) await invalidateGuestReads(requestId);
  return allotmentResponse(allotmentId, { id: artisanId, role: 'ARTISAN' }, now);
}

export async function addAllotmentProgress(
  artisanId: string,
  allotmentId: string,
  input: ProgressInput,
  now: Date = new Date(),
): Promise<Schema<'Allotment'>> {
  await lockedAllotment(allotmentId, async (tx, row) => {
    if (row.artisanId !== artisanId) throw notFoundAllotment();
    if (row.status === 'HANDED_OVER' || row.status === 'DELIVERED') {
      throw rfqErrors.create('ERR-RFQ-21');
    }
    if (row.status !== 'IN_PRODUCTION') throw invalidAllotmentState(row.status);
    await repo.createProgress(tx, row.id, input.percent, input.note);
    await repo.setProgress(tx, row.id, input.percent);
  });
  return allotmentResponse(allotmentId, { id: artisanId, role: 'ARTISAN' }, now);
}

async function lockOwnedBatchForAllotment(tx: Tx, batchId: string, showroomId: string | undefined) {
  if (!showroomId) throw rfqErrors.create('ERR-RFQ-19');
  const result = await batch.lockBatchForShowroom(tx, batchId, showroomId);
  if (result.kind === 'owned') return;
  if (result.kind === 'notFound') throw batch.batchNotFoundError();
  throw rfqErrors.create('ERR-RFQ-19');
}

export async function linkAllotmentBatch(
  artisanId: string,
  showroomId: string | undefined,
  allotmentId: string,
  batchId: string,
  now: Date = new Date(),
): Promise<Schema<'Allotment'>> {
  await lockedAllotment(allotmentId, async (tx, row) => {
    if (row.artisanId !== artisanId) throw notFoundAllotment();
    if (row.status === 'HANDED_OVER' || row.status === 'DELIVERED') {
      throw rfqErrors.create('ERR-RFQ-21');
    }
    if (row.status !== 'IN_PRODUCTION') throw invalidAllotmentState(row.status);
    await lockOwnedBatchForAllotment(tx, batchId, showroomId);
    if (!(await repo.findAllotmentBatch(tx, allotmentId, batchId))) {
      await repo.linkBatch(tx, allotmentId, batchId);
    }
  });
  return allotmentResponse(allotmentId, { id: artisanId, role: 'ARTISAN' }, now);
}

export async function unlinkAllotmentBatch(
  artisanId: string,
  allotmentId: string,
  batchId: string,
  now: Date = new Date(),
): Promise<Schema<'Allotment'>> {
  await lockedAllotment(allotmentId, async (tx, row) => {
    if (row.artisanId !== artisanId) throw notFoundAllotment();
    if (row.status === 'HANDED_OVER' || row.status === 'DELIVERED') {
      throw rfqErrors.create('ERR-RFQ-21');
    }
    if (row.status !== 'IN_PRODUCTION') throw invalidAllotmentState(row.status);
    await lockOwnedBatchForAllotment(tx, batchId, row.artisan.showroom?.id);
    if (await repo.findAllotmentBatch(tx, allotmentId, batchId)) {
      await repo.unlinkBatch(tx, allotmentId, batchId);
    }
  });
  return allotmentResponse(allotmentId, { id: artisanId, role: 'ARTISAN' }, now);
}

export async function handOverAllotment(
  artisanId: string,
  allotmentId: string,
  input: HandOverInput = {},
  now: Date = new Date(),
): Promise<Schema<'Allotment'>> {
  await lockedAllotment(allotmentId, async (tx, row) => {
    if (row.artisanId !== artisanId) throw notFoundAllotment();
    if (row.status !== 'IN_PRODUCTION') throw invalidAllotmentState(row.status);
    if ((await repo.countAllotmentBatches(tx, row.id)) < 1) throw rfqErrors.create('ERR-RFQ-18');
    await transition(tx, {
      code: 'ST-21',
      entityType: 'ALLOTMENT',
      entityId: row.id,
      quoteRequestId: row.quoteRequestId,
      actorId: artisanId,
    });
    await repo.handOverAllotment(tx, row.id, now, input.handoverNote);
    await repo.createProgress(tx, row.id, 100, input.handoverNote);
    await ntf.notify(
      tx,
      {
        recipientId: row.quoteRequest.buyer.id,
        type: 'NTF_12',
        summary: rfqNotificationSummaries.allotmentHandedOver(
          row.artisan.showroom?.name ?? '',
          row.quantity,
          row.quoteRequest.title,
        ),
        targetType: 'ALLOTMENT',
        targetId: row.id,
        quoteRequestId: row.quoteRequestId,
      },
      { actorId: artisanId },
    );
  });
  return allotmentResponse(allotmentId, { id: artisanId, role: 'ARTISAN' }, now);
}

export async function confirmAllotmentDelivery(
  buyerId: string,
  allotmentId: string,
  now: Date = new Date(),
): Promise<Schema<'Allotment'>> {
  const requestId = await lockedAllotment(allotmentId, async (tx, row) => {
    if (row.quoteRequest.buyer.id !== buyerId) throw notFoundAllotment();
    if (row.status === 'DELIVERED') throw invalidAllotmentState(row.status);
    if (row.status !== 'HANDED_OVER') throw rfqErrors.create('ERR-RFQ-22');
    await transition(tx, {
      code: 'ST-22',
      entityType: 'ALLOTMENT',
      entityId: row.id,
      quoteRequestId: row.quoteRequestId,
      actorId: buyerId,
    });
    await repo.confirmAllotment(tx, row.id, now);
    const lastRemaining =
      (await repo.countAllotmentsNotDelivered(tx, row.quoteRequestId, row.id)) === 0;
    if (lastRemaining) {
      await transition(tx, {
        code: 'ST-11',
        entityType: 'QUOTE_REQUEST',
        entityId: row.quoteRequestId,
        quoteRequestId: row.quoteRequestId,
      });
    }
    await ntf.notify(
      tx,
      {
        recipientId: row.artisanId,
        type: 'NTF_13',
        summary: rfqNotificationSummaries.deliveryConfirmed(row.quoteRequest.title, lastRemaining),
        targetType: 'ALLOTMENT',
        targetId: row.id,
        quoteRequestId: row.quoteRequestId,
      },
      { actorId: buyerId },
    );
    if (lastRemaining) {
      const artisanIds = await repo.findAcceptedArtisanIds(tx, row.quoteRequestId);
      await ntf.notifyMany(
        tx,
        [...new Set(artisanIds.map(({ artisanId: id }) => id))]
          .filter((id) => id !== row.artisanId)
          .map((recipientId) => ({
            recipientId,
            type: 'NTF_15' as const,
            summary: rfqNotificationSummaries.requestDelivered(row.quoteRequest.title),
            targetType: 'QUOTE_REQUEST' as const,
            targetId: row.quoteRequestId,
            quoteRequestId: row.quoteRequestId,
          })),
        { actorId: buyerId },
      );
    }
    return lastRemaining ? row.quoteRequestId : undefined;
  });
  if (requestId) await invalidateGuestReads(requestId);
  return allotmentResponse(allotmentId, { id: buyerId, role: 'BUYER' }, now);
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

async function loadAdminClosedRequestDetail(
  requestId: string,
  now: Date = new Date(),
): Promise<Schema<'QuoteRequestDetail'>> {
  const request = await repo.findDetail(requestId);
  if (!request) throw rfqErrors.create('ERR-RFQ-15');
  const referenceProductIsPublic = request.referenceProductId
    ? (await prod.getPublicProductRef(request.referenceProductId)) != null
    : false;
  const attachments = toFileRefs(await repo.findDetailAttachments(requestId));
  return toQuoteRequestDetail(request, 'V6', { referenceProductIsPublic, attachments }, now);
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
