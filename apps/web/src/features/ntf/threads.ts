import type { Schemas } from '../../shared/api/client';

// "Sợi chỉ yêu cầu" (SCR-17): notifications of one quote request read as one thread, with how far
// that request has come, inferred from the notification types (SRS §8). Pure for tests.

type Item = Schemas['Notification'];

export const JOURNEY = ['Gửi đi', 'Báo giá', 'Chọn hộ', 'Sản xuất', 'Bàn giao'] as const;

const STAGE: Partial<Record<Item['type'], number>> = {
  NTF_01: 0,
  NTF_02: 1,
  NTF_03: 1,
  NTF_04: 1,
  NTF_05: 1,
  NTF_06: 2,
  NTF_07: 2,
  NTF_11: 3,
  NTF_14: 3,
  NTF_12: 4,
  NTF_13: 4,
  NTF_15: 4,
};

const ENDING: Partial<Record<Item['type'], 'cancelled' | 'expired'>> = {
  NTF_08: 'cancelled',
  NTF_09: 'cancelled',
  NTF_10: 'expired',
};

export interface Thread {
  /** Quote request id, or 'other' for account and profile notifications. */
  key: string;
  items: Item[];
  unread: number;
  /** Furthest journey stage seen in this thread (index into JOURNEY), or -1. */
  stage: number;
  ending?: 'cancelled' | 'expired';
}

export function threadKey(item: Item) {
  const target = item.target;
  if (target?.quoteRequestId) return target.quoteRequestId;
  if (target?.type === 'QUOTE_REQUEST') return target.id;
  return 'other';
}

/** Groups a page of notifications (newest first) into threads, newest thread first. */
export function groupThreads(items: Item[]): Thread[] {
  const threads = new Map<string, Thread>();
  for (const item of items) {
    const key = threadKey(item);
    const thread = threads.get(key) ?? { key, items: [], unread: 0, stage: -1 };
    thread.items.push(item);
    if (!item.readAt) thread.unread += 1;
    thread.stage = Math.max(thread.stage, STAGE[item.type] ?? -1);
    thread.ending ??= ENDING[item.type];
    threads.set(key, thread);
  }
  return [...threads.values()];
}

/** Short status line for a thread header. */
export function threadStatus(thread: Thread) {
  if (thread.key === 'other') return 'Hồ sơ và tài khoản';
  if (thread.ending === 'cancelled') return 'Yêu cầu đã hủy';
  if (thread.ending === 'expired') return 'Yêu cầu đã hết hạn';
  return thread.stage >= 0 ? `Đã tới chặng ${JOURNEY[thread.stage]}` : 'Yêu cầu báo giá';
}
