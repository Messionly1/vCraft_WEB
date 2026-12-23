// Transaction và khóa bản ghi (ADR-03, design §5.1).
// Người phụ trách: Huy (TASK-RFQ-01): hoàn thiện retry deadlock, đổi mã lỗi khi hết thời gian chờ khóa,
// harness test đồng thời. Chữ ký dưới đây là HỢP ĐỒNG NỘI BỘ (design §3.3), không đổi.
import { Prisma, type BidStatus, type QuoteRequestStatus } from '@prisma/client';
// Import the leaf files, not the module barrels: modules/bid and modules/rfq re-export their services,
// which import this file, so a barrel import here would close an import cycle.
import { bidErrors } from '../../modules/bid/bid.errors';
import { rfqErrors } from '../../modules/rfq/rfq.errors';
import { applyExpiryIfDue } from '../../modules/rfq/rfq.expiry';
import type { AppError } from '../http/errors';
import { sysErrors } from '../http/sys.errors';
import { prisma, type Tx } from './prisma';

const TX_OPTIONS = {
  isolationLevel: Prisma.TransactionIsolationLevel.ReadCommitted,
  maxWait: 5000,
  timeout: 10000,
} as const;

const MAX_DEADLOCK_RETRIES = 2;
const PRISMA_TRANSACTION_CONFLICT = 'P2034';
const POSTGRES_DEADLOCK = '40P01';
const POSTGRES_LOCK_TIMEOUT = '55P03';

type DatabaseError = {
  code?: unknown;
  meta?: unknown;
  cause?: unknown;
};

/**
 * Prisma bọc SQLSTATE trong `meta.code` (P2010). Chỉ UnknownRequestError được fallback sang
 * message vì lỗi này không có code/meta; ValidationError có thể chứa input người dùng nên bị loại.
 */
function hasDatabaseCode(error: unknown, expected: string, seen = new Set<unknown>()): boolean {
  if (!error || typeof error !== 'object' || seen.has(error)) return false;
  seen.add(error);
  const candidate = error as DatabaseError;
  if (candidate.code === expected) return true;
  if (error instanceof Prisma.PrismaClientUnknownRequestError && error.message.includes(expected)) {
    return true;
  }
  return (
    hasDatabaseCode(candidate.meta, expected, seen) ||
    hasDatabaseCode(candidate.cause, expected, seen)
  );
}

export interface WithTxOptions {
  /** Mã trả về khi quá 3 giây chờ khóa; `null` để caller ánh xạ lỗi theo domain. */
  conflictCode?: 'ERR-SYS-04' | null;
}

/**
 * Mở transaction READ COMMITTED với lock_timeout 3s, statement_timeout 5s (design §5.1).
 * Deadlock có thể chạy lại `fn` tối đa hai lần: callback phải idempotent, chỉ tạo side effect
 * qua `tx`; Redis, file, HTTP và biến trạng thái ngoài DB chỉ được xử lý sau khi hàm commit.
 */
export async function withTx<T>(fn: (tx: Tx) => Promise<T>, opts: WithTxOptions = {}): Promise<T> {
  for (let retry = 0; ; retry++) {
    try {
      return await prisma.$transaction(async (tx) => {
        await tx.$executeRawUnsafe(`SET LOCAL lock_timeout = '3s'`);
        await tx.$executeRawUnsafe(`SET LOCAL statement_timeout = '5s'`);
        return fn(tx);
      }, TX_OPTIONS);
    } catch (error) {
      const retryable =
        hasDatabaseCode(error, PRISMA_TRANSACTION_CONFLICT) ||
        hasDatabaseCode(error, POSTGRES_DEADLOCK);
      if (retryable && retry < MAX_DEADLOCK_RETRIES) continue;
      if (hasDatabaseCode(error, POSTGRES_LOCK_TIMEOUT) && opts.conflictCode !== null) {
        throw sysErrors.create(opts.conflictCode ?? 'ERR-SYS-04');
      }
      throw error;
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
  /** Skip a locked row without waiting for expiry jobs and read-side expiry checks (design §6). */
  skipLocked?: boolean;
  /** Mã trả về khi quá 3 giây chờ khóa; mặc định là thao tác RFQ. */
  conflictCode?: 'ERR-RFQ-13' | 'ERR-BID-15';
  /** Domain error returned after an expiry transition has committed. */
  expiryErrorCode?: 'ERR-RFQ-08' | 'ERR-BID-06' | 'ERR-BID-08';
  /** Job hết hạn dùng để tiếp tục callback sau khi vừa chuyển request sang EXPIRED. */
  continueAfterExpiry?: boolean;
}

export const REQUEST_STATUS_LABELS: Record<QuoteRequestStatus, string> = {
  DRAFT: 'Nháp',
  SENT: 'Đã gửi',
  BIDDING: 'Đang nhận báo giá',
  ACCEPTED: 'Đã chốt',
  IN_PRODUCTION: 'Đang sản xuất',
  DELIVERED: 'Đã giao',
  CANCELLED: 'Đã hủy',
  EXPIRED: 'Đã hết hạn',
};

export const BID_STATUS_LABELS: Record<BidStatus, string> = {
  SUBMITTED: 'Đang hiệu lực',
  WITHDRAWN: 'Đã rút',
  ACCEPTED: 'Được chọn',
  REJECTED: 'Không được chọn',
  VOID: 'Vô hiệu',
};

async function lockConflictError(
  requestId: string,
  code: NonNullable<LockOptions['conflictCode']>,
): Promise<AppError> {
  const request = await prisma.quoteRequest
    .findUnique({ where: { id: requestId }, select: { status: true } })
    .catch(() => null);
  const status = request?.status ?? null;
  if (code === 'ERR-BID-15') {
    return bidErrors.create(code, { details: { status } });
  }
  const statusLabel = status ? REQUEST_STATUS_LABELS[status] : 'không xác định';
  return rfqErrors.create(code, {
    params: { status: statusLabel },
    details: { status },
  });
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

/** Lock existing User rows in ascending UUID order so bid/cancel flows share one global order. */
export async function lockUserRowsShare(tx: Tx, userIds: readonly string[]): Promise<void> {
  const uniqueIds = [...new Set(userIds)].filter((id) => UUID_RE.test(id)).sort();
  for (const id of uniqueIds) {
    await tx.$queryRawUnsafe<{ id: string }[]>(
      `SELECT id FROM "User" WHERE id = $1::uuid FOR SHARE`,
      id,
    );
  }
}

class RecipientSetChangedError extends Error {}

const MAX_RECIPIENT_SET_RETRIES = 2;

export async function withRequestAndUserLock<T>(
  requestId: string,
  getUserIds: (tx: Tx) => Promise<readonly string[]>,
  fn: (tx: Tx) => Promise<T>,
  opts: LockOptions = {},
): Promise<{ found: false } | { found: true; value: T }> {
  for (let recipientRetry = 0; ; recipientRetry++) {
    try {
      const result = await withTx(
        async (tx) => {
          const initialUserIds = await getUserIds(tx);
          await lockUserRowsShare(tx, initialUserIds);

          const found = await lockRow(tx, 'QuoteRequest', requestId, opts);
          if (!found) return { found: false } as const;

          const request = await tx.quoteRequest.findUniqueOrThrow({ where: { id: requestId } });
          const revalidatedUserIds = await getUserIds(tx);
          const initialSet = [...new Set(initialUserIds)].sort();
          const revalidatedSet = [...new Set(revalidatedUserIds)].sort();
          if (
            initialSet.length !== revalidatedSet.length ||
            initialSet.some((id, index) => id !== revalidatedSet[index])
          ) {
            throw new RecipientSetChangedError();
          }

          const expiredNow = await applyExpiryIfDue(tx, request);
          if (expiredNow && !opts.continueAfterExpiry) {
            return { found: true, expired: true } as const;
          }
          return { found: true, value: await fn(tx) } as const;
        },
        { conflictCode: null },
      );

      if (result.found && 'expired' in result) {
        const expiryCode =
          opts.expiryErrorCode ??
          (opts.conflictCode === 'ERR-BID-15' ? 'ERR-BID-08' : 'ERR-RFQ-08');
        if (expiryCode === 'ERR-BID-06' || expiryCode === 'ERR-BID-08') {
          throw bidErrors.create(expiryCode);
        }
        throw rfqErrors.create(expiryCode);
      }
      return result;
    } catch (error) {
      if (error instanceof RecipientSetChangedError) {
        if (recipientRetry < MAX_RECIPIENT_SET_RETRIES) continue;
        throw await lockConflictError(requestId, 'ERR-RFQ-13');
      }
      if (hasDatabaseCode(error, POSTGRES_LOCK_TIMEOUT)) {
        if (opts.conflictCode === 'ERR-BID-15') {
          throw await lockConflictError(requestId, opts.conflictCode);
        }
        throw await lockConflictError(requestId, opts.conflictCode ?? 'ERR-RFQ-13');
      }
      throw error;
    }
  }
}

/**
 * Tuần tự hóa mọi thao tác ghi của một yêu cầu báo giá (FR-RFQ-14 Q1): khóa dòng QuoteRequest rồi chạy fn.
 * `{ skipLocked: true }` lets expiry jobs defer a locked row and lets read-side expiry checks continue
 * without turning lock contention into a request conflict. A locked or missing row returns `found: false`.
 * Expiry is checked immediately after locking. A newly expired request commits before the caller
 * receives `expiryErrorCode`; `{ continueAfterExpiry: true }` lets the expiry job continue `fn`.
 * A request that was already EXPIRED is left to `fn` so each operation returns its specific error.
 * `fn` tuân theo cùng ràng buộc retry-safe của `withTx`: chỉ tạo side effect qua `tx`.
 */
export async function withRequestLock<T>(
  requestId: string,
  fn: (tx: Tx) => Promise<T>,
  opts: LockOptions = {},
): Promise<{ found: false } | { found: true; value: T }> {
  try {
    const result = await withTx(
      async (tx) => {
        const found = await lockRow(tx, 'QuoteRequest', requestId, opts);
        if (!found) return { found: false } as const;
        const request = await tx.quoteRequest.findUniqueOrThrow({ where: { id: requestId } });
        const expiredNow = await applyExpiryIfDue(tx, request);
        if (expiredNow && !opts.continueAfterExpiry) {
          return { found: true, expired: true } as const;
        }
        return { found: true, value: await fn(tx) } as const;
      },
      { conflictCode: null },
    );
    if (result.found && 'expired' in result) {
      const expiryCode =
        opts.expiryErrorCode ?? (opts.conflictCode === 'ERR-BID-15' ? 'ERR-BID-08' : 'ERR-RFQ-08');
      if (expiryCode === 'ERR-BID-06' || expiryCode === 'ERR-BID-08') {
        throw bidErrors.create(expiryCode);
      }
      throw rfqErrors.create(expiryCode);
    }
    return result;
  } catch (error) {
    if (!hasDatabaseCode(error, POSTGRES_LOCK_TIMEOUT)) throw error;
    throw await lockConflictError(requestId, opts.conflictCode ?? 'ERR-RFQ-13');
  }
}
