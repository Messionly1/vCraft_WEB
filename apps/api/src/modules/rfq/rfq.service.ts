import type { QuoteRequest } from '@prisma/client';
import type { Schema } from '../../contract';
import * as media from '../media';
import * as ntf from '../ntf';
import * as prod from '../prod';
import * as show from '../show';
import type { Tx } from '../../shared/db/prisma';
import { REQUEST_STATUS_LABELS, withRequestLock, withTx } from '../../shared/db/tx';
import { bidClosesAt, diffDays, vnDate } from '../../shared/time/vn';
import { rfqErrors } from './rfq.errors';
import { toOwnerDetail } from './rfq.mapper';
import * as repo from './rfq.repository';
import type { CreateQuoteRequestBody, UpdateQuoteRequestBody } from './rfq.schemas';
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
  return result.value;
}
