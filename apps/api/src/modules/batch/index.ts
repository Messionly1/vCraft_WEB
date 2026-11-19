// API công khai của module BATCH cho module khác (design §3.3). Phụ trách: Trí.
// STUB chạy được (TASK-SYS-02). Bản thật: TASK-BATCH-02, hạn 30/11. Không đổi chữ ký.
import type { BatchStatus } from '@prisma/client';
import type { Tx } from '../../shared/db/prisma';

export interface BatchRef {
  id: string;
  code: string;
  productName: string;
  status: BatchStatus;
  publicUrl: string;
}

/**
 * Khóa dòng Batch và kiểm tra lô thuộc showroom của hộ (FR-RFQ-17, BRULE-29).
 * Trả null nếu không có hoặc không thuộc hộ ⇒ rfq trả ERR-RFQ-19.
 */
export async function lockOwnedBatch(
  _tx: Tx,
  _batchId: string,
  _showroomId: string,
): Promise<BatchRef | null> {
  return null;
}

export async function getBatchRefs(_batchIds: string[]): Promise<Map<string, BatchRef>> {
  return new Map();
}
