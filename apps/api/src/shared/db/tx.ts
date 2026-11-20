// Transaction và khóa bản ghi (ADR-03, design §5.1).
// Người phụ trách: Huy (TASK-RFQ-01): hoàn thiện retry deadlock, đổi mã lỗi khi hết thời gian chờ khóa,
// harness test đồng thời. Chữ ký dưới đây là HỢP ĐỒNG NỘI BỘ (design §3.3), không đổi.
import { Prisma } from '@prisma/client';
import { AppError } from '../http/errors';
import { applyExpiryIfDue } from '../../modules/rfq/rfq.expiry';
import { prisma, type Tx } from './prisma';

const TX_OPTIONS = {
  isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  maxWait: 5000,
  timeout: 10000,
} as const;

const MAX_DEADLOCK_RETRIES = 2;
const POSTGRES_DEADLOCK = '40P01';
const POSTGRES_LOCK_TIMEOUT = '55P03';

type DatabaseError = {
  code?: unknown;
  message?: unknown;
  meta?: unknown;
  cause?: unknown;
};

/** Prisma bọc SQLSTATE trong `meta.code` (P2010), nhưng giữ fallback cho driver / phiên bản khác. */
function hasDatabaseCode(error: unknown, expected: string, seen = new Set<unknown>()): boolean {
  if (!error || typeof error !== 'object' || seen.has(error)) return false;
  seen.add(error);
  const candidate = error as DatabaseError;
  if (candidate.code === expected) return true;
  if (typeof candidate.message === 'string' && candidate.message.includes(expected)) return true;
  return (
    hasDatabaseCode(candidate.meta, expected, seen) ||
    hasDatabaseCode(candidate.cause, expected, seen)
  );
}

/** Mở transaction READ COMMITTED với lock_timeout 3s, statement_timeout 5s (design §5.1) */
export async function withTx<T>(fn: (tx: Tx) => Promise<T>): Promise<T> {
  for (let retry = 0; ; retry++) {
    try {
      return await prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '3s'`);
        await tx.$executeRawUnsafe(`SET LOCAL statement_timeout = '5s'`);
        return fn(tx);
      }, TX_OPTIONS);
    } catch (error) {
      if (!hasDatabaseCode(error, POSTGRES_DEADLOCK) || retry >= MAX_DEADLOCK_RETRIES) {
        throw error;
      }
    }
  }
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
  /** Mã trả về khi quá 3 giây chờ khóa; mặc định là thao tác RFQ. */
  conflictCode?: 'ERR-RFQ-13' | 'ERR-BID-15' | 'ERR-SYS-04';
  /** Domain error returned after an expiry transition has committed. */
  expiryErrorCode?: 'ERR-RFQ-08' | 'ERR-BID-08';
}

async function lockConflictError(
  requestId: string,
  code: NonNullable<LockOptions['conflictCode']>,
): Promise<AppError> {
  if (code === 'ERR-BID-15') {
    return new AppError(
      code,
      'Báo giá vừa được cập nhật ở nơi khác. Vui lòng tải lại để xem trạng thái mới nhất.',
    );
  }
  if (code === 'ERR-SYS-04') {
    return new AppError(code, 'Dữ liệu vừa được thay đổi ở nơi khác. Vui lòng tải lại trang.');
  }
  const request = await prisma.quoteRequest
    .findUnique({ where: { id: requestId }, select: { status: true } })
    .catch(() => null);
  const status = request?.status ?? 'không xác định';
  return new AppError(
    code,
    `Yêu cầu vừa được cập nhật bởi một thao tác khác. Trạng thái hiện tại: ${status}.`,
    { status },
  );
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
 * Expiry is checked immediately after locking. Its transition commits before the caller receives
 * `expiryErrorCode`, so an expired request cannot be revived by a rolled-back operation.
 */
export async function withRequestLock<T>(
  requestId: string,
  fn: (tx: Tx) => Promise<T>,
  opts: LockOptions = {},
): Promise<{ found: false } | { found: true; value: T }> {
  try {
    const result = await withTx(async (tx) => {
      const found = await lockRow(tx, 'QuoteRequest', requestId, opts);
      if (!found) return { found: false } as const;
      const request = await tx.quoteRequest.findUniqueOrThrow({ where: { id: requestId } });
      if (request.status === 'EXPIRED' || (await applyExpiryIfDue(tx, request))) {
        return { found: true, expired: true } as const;
      }
      return { found: true, value: await fn(tx) } as const;
    });
    if (result.found && 'expired' in result) {
      const expiryCode =
        opts.expiryErrorCode ?? (opts.conflictCode === 'ERR-BID-15' ? 'ERR-BID-08' : 'ERR-RFQ-08');
      throw new AppError(
        expiryCode,
        expiryCode === 'ERR-BID-08' ? 'Yêu cầu không còn nhận báo giá.' : 'Yêu cầu đã hết hạn.',
      );
    }
    return result;
  } catch (error) {
    if (!hasDatabaseCode(error, POSTGRES_LOCK_TIMEOUT)) throw error;
    throw await lockConflictError(requestId, opts.conflictCode ?? 'ERR-RFQ-13');
  }
}
