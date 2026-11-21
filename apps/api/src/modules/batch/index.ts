// API công khai của module BATCH cho module khác (design §3.3). Phụ trách: Trí.
import type { BatchStatus } from '@prisma/client';
import { z } from 'zod';
import type { Tx } from '../../shared/db/prisma';
import { lockRow } from '../../shared/db/tx';
import { toBatchRef } from './batch.mapper';
import { findBatchRefs } from './batch.repository';

export interface BatchRef {
  id: string;
  code: string;
  productName: string;
  status: BatchStatus;
  publicUrl: string;
}

const idSchema = z.guid();

/**
 * Khóa dòng Batch và kiểm tra lô thuộc showroom của hộ (FR-RFQ-17, BRULE-29).
 * Trả null nếu không có hoặc không thuộc hộ ⇒ rfq trả ERR-RFQ-19.
 */
export async function lockOwnedBatch(
  tx: Tx,
  batchId: string,
  showroomId: string,
): Promise<BatchRef | null> {
  if (!(await lockRow(tx, 'Batch', batchId))) return null;
  if (!idSchema.safeParse(showroomId).success) return null;
  const [batch] = await findBatchRefs([batchId], tx, showroomId);
  return batch ? toBatchRef(batch) : null;
}

export async function getBatchRefs(batchIds: string[]): Promise<Map<string, BatchRef>> {
  const ids = batchIds.filter((id) => idSchema.safeParse(id).success);
  if (ids.length === 0) return new Map();
  const rows = await findBatchRefs([...new Set(ids.map((id) => id.toLowerCase()))]);
  const refs = new Map(rows.map((row) => [row.id, toBatchRef(row)]));
  const result = new Map<string, BatchRef>();
  for (const id of ids) {
    const ref = refs.get(id.toLowerCase());
    if (ref) result.set(id, ref);
  }
  return result;
}
