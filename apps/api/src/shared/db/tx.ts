// Transaction và khóa bản ghi (ADR-03, design §5.1).
// Người phụ trách: Huy (TASK-RFQ-01): hoàn thiện retry deadlock, đổi mã lỗi khi hết thời gian chờ khóa,
// harness test đồng thời. Chữ ký dưới đây là HỢP ĐỒNG NỘI BỘ (design §3.3), không đổi.
import { Prisma } from '@prisma/client';
import { prisma, type Tx } from './prisma';

const TX_OPTIONS = {
  isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  maxWait: 5000,
  timeout: 10000,
} as const;

/** Mở transaction READ COMMITTED với lock_timeout 3s, statement_timeout 5s (design §5.1) */
export async function withTx<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  return prisma.$transaction(async (tx) => {
    await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '3s'`);
    await tx.$executeRawUnsafe(`SET LOCAL statement_timeout = '5s'`);
    return fn(tx);
  }, TX_OPTIONS);
}

/**
 * Bảng được phép khóa dòng. Thứ tự lấy khóa cố định để tránh deadlock:
 * User → ArtisanProfile → QuoteRequest (theo id tăng dần) → Bid (theo id) → Allotment → Batch.
 */
export type LockableTable =
  'User' | 'ArtisanProfile' | 'QuoteRequest' | 'Bid' | 'Allotment' | 'Batch' | 'Showroom' | 'News';

const UUID_RE = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export interface LockOptions {
  /** Thêm SKIP LOCKED: dòng đang bị khóa thì coi như không lấy được, không chờ (chỉ job hết hạn dùng, design §6) */
  skipLocked?: boolean;
}

/**
 * SELECT … FOR UPDATE trên một dòng. Trả false nếu không có dòng, id không phải UUID (→ 404, không 500),
 * hoặc dòng đang bị khóa khi `skipLocked`.
 */
export async function lockRow(
  tx: Tx,
  table: LockableTable,
  id: string,
  opts: LockOptions = {},
): Promise<boolean> {
  if (!UUID_RE.test(id)) return false;
  const rows = await tx.$queryRawUnsafe<{ id: string }[]>(
    `SELECT id FROM "${table}" WHERE id = $1::uuid FOR UPDATE${opts.skipLocked ? ' SKIP LOCKED' : ''}`,
    id,
  );
  return rows.length > 0;
}

/**
 * Tuần tự hóa mọi thao tác ghi của một yêu cầu báo giá (FR-RFQ-14 Q1): khóa dòng QuoteRequest rồi chạy fn.
 * `{ skipLocked: true }` chỉ dành cho job expireQuoteRequests (design §5.1, §6): dòng đang bị khóa
 * (hoặc không tồn tại) thì trả `found: false` ngay, lượt chạy sau xử lý.
 * TODO(TASK-RFQ-01, Huy): gọi applyExpiryIfDue ngay sau khi khóa (design §5.1, "Hết hạn trong withRequestLock");
 * đổi lỗi 55P03 → ERR-RFQ-13 / ERR-BID-15; thử lại tối đa 2 lần khi deadlock 40P01.
 */
export async function withRequestLock<T>(
  requestId: string,
  fn: (tx: Tx) => Promise<T>,
  opts: LockOptions = {},
): Promise<{ found: false } | { found: true; value: T }> {
  return withTx(async (tx) => {
    const found = await lockRow(tx, 'QuoteRequest', requestId, opts);
    if (!found) return { found: false } as const;
    return { found: true, value: await fn(tx) } as const;
  });
}
