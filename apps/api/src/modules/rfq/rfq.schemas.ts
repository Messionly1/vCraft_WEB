import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';

const requestId = z.uuid();
const nullableUuid = z.uuid().nullable().optional();
const nullableDate = z.iso.date().nullable().optional();

const editableFields = {
  title: z.string().trim().min(1).max(150),
  categoryId: nullableUuid,
  referenceProductId: nullableUuid,
  stageIds: z
    .array(z.uuid())
    .max(9)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'Danh sách công đoạn không được trùng lặp.',
    })
    .optional(),
  quantity: z.number().int().min(1).max(1_000_000).nullable().optional(),
  description: z.string().max(5_000).nullable().optional(),
  attachmentIds: z
    .array(z.uuid())
    .max(5)
    .refine((ids) => new Set(ids).size === ids.length, {
      message: 'Danh sách tệp đính kèm không được trùng lặp.',
    })
    .optional(),
  budget: z.number().int().min(1).max(999_999_999_999).nullable().optional(),
  bidDeadline: nullableDate,
  deliveryDeadline: nullableDate,
} as const;

export const createQuoteRequestBody = z.object(editableFields).required({ title: true }).strict();

export const updateQuoteRequestBody = z
  .object({
    ...Object.fromEntries(
      Object.entries(editableFields).map(([key, schema]) => [key, schema.optional()]),
    ),
    version: z.number().int().min(1),
  })
  .strict() as z.ZodType<Partial<z.infer<typeof createQuoteRequestBody>> & { version: number }>;

export const quoteRequestParams = z.object({ requestId }).strict();
export const allotmentParams = z.object({ allotmentId: requestId }).strict();
export const allotmentBatchParams = z
  .object({ allotmentId: requestId, batchId: requestId })
  .strict();

export const listQuoteRequestsQuery = z
  .object({
    state: z.enum(['OPEN', 'IN_PROGRESS', 'CLOSED', 'ALL']).default('OPEN'),
    categoryId: z.uuid().optional(),
    page: pageQuery,
  })
  .strict();

export const listMyQuoteRequestsQuery = z.object({
  status: z
    .enum([
      'DRAFT',
      'SENT',
      'BIDDING',
      'ACCEPTED',
      'IN_PRODUCTION',
      'DELIVERED',
      'CANCELLED',
      'EXPIRED',
    ])
    .optional()
    .catch(undefined),
  page: pageQuery.catch(1),
});

export const dispatchBoardQuery = z.object({
  status: z
    .enum([
      'DRAFT',
      'SENT',
      'BIDDING',
      'ACCEPTED',
      'IN_PRODUCTION',
      'DELIVERED',
      'CANCELLED',
      'EXPIRED',
    ])
    .optional()
    .catch(undefined),
  categoryId: z.uuid().optional().catch(undefined),
  page: pageQuery.catch(1),
});

export const adminCancelBody = z.object({ reason: z.string().trim().min(10).max(500) }).strict();
export const bidMessageParams = z.object({ bidId: z.uuid() }).strict();
export const adminMessagesQuery = z.object({ before: z.uuid().optional().catch(undefined) });

export const cancelQuoteRequestBody = z
  .object({
    reason: z
      .string()
      .trim()
      .max(500)
      .transform((value) => value || undefined)
      .optional(),
  })
  .strict();

export const acceptBidsBody = z
  .object({
    selections: z.array(
      z.object({ bidId: z.uuid(), seenVersion: z.number().int().min(1) }).strict(),
    ),
  })
  .strict();

export const listMyAllotmentsQuery = z.object({
  status: z
    .enum(['AWARDED', 'IN_PRODUCTION', 'HANDED_OVER', 'DELIVERED'])
    .optional()
    .catch(undefined),
  page: pageQuery.catch(1),
});

export const progressInput = z
  .object({
    percent: z.number().int().min(0).max(100),
    note: z.string().max(500).optional(),
  })
  .strict();

export const handOverInput = z.object({ handoverNote: z.string().max(500).optional() }).strict();

export type CreateQuoteRequestBody = z.infer<typeof createQuoteRequestBody>;
export type UpdateQuoteRequestBody = z.infer<typeof updateQuoteRequestBody>;
export type QuoteRequestParams = z.infer<typeof quoteRequestParams>;
export type ListQuoteRequestsQuery = z.infer<typeof listQuoteRequestsQuery>;
export type ListMyQuoteRequestsQuery = z.infer<typeof listMyQuoteRequestsQuery>;
export type CancelQuoteRequestBody = z.infer<typeof cancelQuoteRequestBody>;
export type DispatchBoardQuery = z.infer<typeof dispatchBoardQuery>;
export type AdminCancelBody = z.infer<typeof adminCancelBody>;
export type BidMessageParams = z.infer<typeof bidMessageParams>;
export type AdminMessagesQuery = z.infer<typeof adminMessagesQuery>;
export type AcceptBidsBody = z.infer<typeof acceptBidsBody>;
export type ListMyAllotmentsQuery = z.infer<typeof listMyAllotmentsQuery>;
export type ProgressInput = z.infer<typeof progressInput>;
export type HandOverInput = z.infer<typeof handOverInput>;
export type AllotmentParams = z.infer<typeof allotmentParams>;
export type AllotmentBatchParams = z.infer<typeof allotmentBatchParams>;
