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
  NTF_11: 3,
  NTF_14: 3,
  NTF_12: 4,
  NTF_13: 4,
  NTF_15: 4,
};

type Ending = 'cancelled' | 'expired' | 'rejected';

// NTF-07: this workshop's bid was not chosen, so for its recipient the request has ended.
const ENDING: Partial<Record<Item['type'], Ending>> = {
  NTF_07: 'rejected',
  NTF_08: 'cancelled',
  NTF_09: 'cancelled',
  NTF_10: 'expired',
};

const ENDING_TEXT: Record<Ending, string> = {
  cancelled: 'Yêu cầu đã hủy',
  expired: 'Yêu cầu đã hết hạn',
  rejected: 'Báo giá không được chọn',
};

export interface Thread {
  /** Quote request id, or 'other' for account and profile notifications. */
  key: string;
  items: Item[];
  unread: number;
  /** Furthest journey stage seen in this thread (index into JOURNEY), or -1. */
  stage: number;
  ending?: Ending;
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

// Stage 0 only reaches artisans (NTF-01: a new request matches the workshop), who did not send it.
function stageText(stage: number) {
  return stage === 0 ? 'Yêu cầu mới' : `chặng ${JOURNEY[stage]}`;
}

/**
 * Short status line for a thread header. `partial`: the list holds only some of the user's
 * notifications (unread filter, or one page of several), so the furthest stage seen may not be
 * the request's current one: describe the newest notification instead of claiming a status.
 */
export function threadStatus(thread: Thread, partial = false) {
  if (thread.key === 'other') return 'Hồ sơ và tài khoản';
  if (partial) {
    const latest = thread.items[0];
    // NTF-05 is a message, sent at any stage (even in production): it says nothing about progress.
    if (latest?.type === 'NTF_05') return 'Thông báo mới nhất: tin nhắn mới';
    const ending = latest && ENDING[latest.type];
    const stage = latest ? (STAGE[latest.type] ?? -1) : -1;
    if (ending) return `Thông báo mới nhất: ${ENDING_TEXT[ending].toLowerCase()}`;
    return stage >= 0 ? `Thông báo mới nhất: ${stageText(stage).toLowerCase()}` : 'Yêu cầu báo giá';
  }
  if (thread.ending) return ENDING_TEXT[thread.ending];
  if (thread.stage === 0) return stageText(0);
  return thread.stage >= 0 ? `Đã tới ${stageText(thread.stage)}` : 'Yêu cầu báo giá';
}
