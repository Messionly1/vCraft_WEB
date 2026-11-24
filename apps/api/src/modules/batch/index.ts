// API công khai của module BATCH cho module khác (design §3.3). Phụ trách: Trí.
import type { BatchStatus } from '@prisma/client';
import { z } from 'zod';
import type { Tx } from '../../shared/db/prisma';
import { lockRow } from '../../shared/db/tx';
import { batchErrors } from './batch.errors';
import { toBatchRef } from './batch.mapper';
import { findBatchRefs } from './batch.repository';
export { batchPublicUrl } from './batch.code';

export interface BatchRef {
  id: string;
  code: string;
  productName: string;
  status: BatchStatus;
  publicUrl: string;
}

const idSchema = z.guid();

export type BatchLockResult =
  | { kind: 'owned'; batch: BatchRef }
  | { kind: 'notFound' }
  | { kind: 'notOwned' };

/**
 * Khóa dòng Batch (FOR UPDATE, design §5.1: sau Allotment) rồi kiểm tra lô thuộc showroom của hộ
 * (FR-RFQ-17, BRULE-29). Phân biệt 2 trường hợp từ chối để rfq trả đúng mã (design §5, bảng phần việc):
 * `notFound` → ERR-BATCH-09 (dùng `batchNotFoundError()`), `notOwned` → ERR-RFQ-19.
 */
export async function lockBatchForShowroom(
  tx: Tx,
  batchId: string,
  showroomId: string,
): Promise<BatchLockResult> {
  if (!(await lockRow(tx, 'Batch', batchId))) return { kind: 'notFound' };
  if (!idSchema.safeParse(showroomId).success) return { kind: 'notOwned' };
  const [batch] = await findBatchRefs([batchId], tx, showroomId);
  return batch ? { kind: 'owned', batch: toBatchRef(batch) } : { kind: 'notOwned' };
}

/** Như `lockBatchForShowroom` nhưng gộp 2 trường hợp từ chối thành null. */
export async function lockOwnedBatch(
  tx: Tx,
  batchId: string,
  showroomId: string,
): Promise<BatchRef | null> {
  const result = await lockBatchForShowroom(tx, batchId, showroomId);
  return result.kind === 'owned' ? result.batch : null;
}

/** ERR-BATCH-09 "Không tìm thấy lô." cho module khác (thông điệp sinh từ SRS §10). */
export function batchNotFoundError() {
  return batchErrors.create('ERR-BATCH-09');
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
