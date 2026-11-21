import { BatchStatus } from '@prisma/client';
import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';

const quantity = z.number().int().min(1).max(1_000_000);
const startDate = z.iso.date();
const note = z.string().max(500);

export const batchPageSize = 20;

export const batchInput = z.object({
  productId: z.guid(),
  quantity,
  startDate,
  note: note.optional(),
});

export const batchUpdateInput = z.object({
  quantity: quantity.optional(),
  startDate: startDate.optional(),
  note: note.nullish(),
  version: z.number().int(),
});

export const milestoneInput = z.object({
  stageId: z.string().optional(),
  // trim trước khi service kiểm độ dài: chuỗi toàn dấu cách không qua được, và lưu bản đã trim
  stageName: z.string().trim().optional(),
  performedDate: z.iso.date(),
  description: z.string().trim(),
  // Kiểm tra số ảnh trong service để phân biệt ERR-BATCH-03 và ERR-BATCH-05.
  images: z.array(z.object({ mediaId: z.guid(), alt: z.string().max(150).optional() })),
});

export const batchParams = z.object({ batchId: z.guid() });
export const milestoneParams = batchParams.extend({ milestoneId: z.guid() });

export const batchListQuery = z.object({
  page: pageQuery.refine((page) => Number.isSafeInteger((page - 1) * batchPageSize)).catch(1),
  productId: z.guid().optional().catch(undefined),
  status: z.enum(BatchStatus).optional().catch(undefined),
});

export type BatchInput = z.infer<typeof batchInput>;
export type BatchUpdateInput = z.infer<typeof batchUpdateInput>;
export type MilestoneInput = z.infer<typeof milestoneInput>;
export type BatchListQuery = z.infer<typeof batchListQuery>;
