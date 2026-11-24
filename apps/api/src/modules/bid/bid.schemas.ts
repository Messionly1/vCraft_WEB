import { BidStatus } from '@prisma/client';
import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';

const mediaInput = z
  .object({
    mediaId: z.uuid(),
    alt: z.string().max(150).optional(),
  })
  .strict();

const bidFields = {
  unitPrice: z.number().int(),
  quantity: z.number().int(),
  completionDate: z.iso.date(),
  note: z
    .string()
    .trim()
    .max(1_000)
    .transform((value) => value || undefined)
    .optional(),
  sampleImages: z.array(mediaInput).optional(),
} as const;

export const bidInput = z.object(bidFields).strict();
export const bidRevisionInput = z
  .object({ ...bidFields, baseVersion: z.number().int().min(1) })
  .strict();

export const requestBidParams = z.object({ requestId: z.uuid() }).strict();
export const bidParams = z.object({ bidId: z.uuid() }).strict();

export const requestBidListQuery = z.object({
  sort: z
    .enum(['first_submitted', 'unit_price', 'completion_date', 'total_amount'])
    .optional()
    .catch(undefined)
    .transform((value) => value ?? 'first_submitted'),
});

export const myBidListQuery = z.object({
  status: z.enum(BidStatus).optional().catch(undefined),
  page: pageQuery.catch(1),
});

export const messageInput = z
  .object({
    content: z.string().trim().max(2_000).optional(),
    images: z.array(mediaInput).max(3).optional(),
  })
  .strict()
  .refine((value) => Boolean(value.content) || (value.images?.length ?? 0) > 0);

export const messageListQuery = z.object({
  before: z.uuid().optional().catch(undefined),
});

export type BidInput = z.infer<typeof bidInput>;
export type BidRevisionInput = z.infer<typeof bidRevisionInput>;
export type RequestBidParams = z.infer<typeof requestBidParams>;
export type BidParams = z.infer<typeof bidParams>;
export type RequestBidListQuery = z.infer<typeof requestBidListQuery>;
export type MessageInput = z.infer<typeof messageInput>;
export type MessageListQuery = z.infer<typeof messageListQuery>;
export type MyBidListQuery = z.infer<typeof myBidListQuery>;
