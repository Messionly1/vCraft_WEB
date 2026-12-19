// Pure helpers for "Bàn trà" (SCR-29 bàn bạc báo giá): the conversation and the bid's versions laid
// on one timeline. No DOM, testable in node.

export type TableMessage = { id: string; createdAt: string };
export type TableVersion = {
  versionNo: number;
  unitPrice: number;
  quantity: number;
  totalAmount: number;
  completionDate: string;
  note?: string;
  createdAt: string;
};

export type VersionChange =
  | { field: 'unitPrice' | 'quantity' | 'totalAmount'; from: number; to: number }
  | { field: 'completionDate'; from: string; to: string };

export type TimelineItem<M, V> =
  | { kind: 'day'; key: string; label: string }
  | { kind: 'message'; key: string; message: M }
  | { kind: 'version'; key: string; version: V; changes: VersionChange[]; first: boolean };

export function shouldAutoScroll({
  wasAtBottom,
  newestIsMine,
}: {
  wasAtBottom: boolean;
  newestIsMine: boolean;
}) {
  return wasAtBottom || newestIsMine;
}

const TZ = 'Asia/Ho_Chi_Minh';

/** "2026-12-13" for an instant, in Vietnam time. */
export function vnDay(iso: string) {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: TZ,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(new Date(iso));
}

/** "Hôm nay", "Hôm qua" or dd/mm/yyyy for a Vietnam calendar day. */
export function dayLabel(day: string, now: Date) {
  const today = vnDay(now.toISOString());
  const yesterday = vnDay(new Date(now.getTime() - 86_400_000).toISOString());
  if (day === today) return 'Hôm nay';
  if (day === yesterday) return 'Hôm qua';
  const [y, m, d] = day.split('-');
  return `${d}/${m}/${y}`;
}

/** What changed from one bid version to the next, in the order a buyer reads a quote. */
export function versionChanges(prev: TableVersion, next: TableVersion): VersionChange[] {
  const changes: VersionChange[] = [];
  for (const field of ['unitPrice', 'quantity', 'totalAmount'] as const) {
    if (prev[field] !== next[field]) changes.push({ field, from: prev[field], to: next[field] });
  }
  if (prev.completionDate !== next.completionDate) {
    changes.push({ field: 'completionDate', from: prev.completionDate, to: next.completionDate });
  }
  return changes;
}

/**
 * Messages and versions in time order, with a day mark whenever the Vietnam day changes.
 * `versions` may come newest first (as the API sends them); versions are placed by `createdAt`,
 * and when a message and a version share an instant the version comes first.
 */
export function buildTimeline<M extends TableMessage, V extends TableVersion>(
  messages: readonly M[],
  versions: readonly V[],
  now: Date,
): TimelineItem<M, V>[] {
  const ordered = [...versions].sort((a, b) => a.versionNo - b.versionNo);
  const events: { at: string; rank: number; item: TimelineItem<M, V> }[] = [];
  ordered.forEach((version, index) => {
    const prev = ordered[index - 1];
    events.push({
      at: version.createdAt,
      rank: 0,
      item: {
        kind: 'version',
        key: `v${version.versionNo}`,
        version,
        changes: prev ? versionChanges(prev, version) : [],
        first: !prev,
      },
    });
  });
  for (const message of messages) {
    events.push({
      at: message.createdAt,
      rank: 1,
      item: { kind: 'message', key: message.id, message },
    });
  }
  events.sort((a, b) => Date.parse(a.at) - Date.parse(b.at) || a.rank - b.rank);
  const items: TimelineItem<M, V>[] = [];
  let lastDay = '';
  for (const event of events) {
    const day = vnDay(event.at);
    if (day !== lastDay) {
      items.push({ kind: 'day', key: `d${day}`, label: dayLabel(day, now) });
      lastDay = day;
    }
    items.push(event.item);
  }
  return items;
}

/** A small steady tilt per note (−0.8° … 0.8°), so the papers do not sit in a ruled line. */
export function tiltFor(id: string) {
  let hash = 0;
  for (let i = 0; i < id.length; i += 1) hash = (hash * 31 + id.charCodeAt(i)) | 0;
  return Math.round(((Math.abs(hash) % 17) - 8) * 10) / 100 + 0;
}

const READ_ONLY: Record<string, string> = {
  BID_WITHDRAWN: 'xưởng đã rút báo giá',
  BID_REJECTED: 'báo giá không được chọn',
  BID_VOID: 'báo giá đã hủy',
  ALLOTMENT_DELIVERED: 'phần việc đã giao xong',
  REQUEST_CANCELLED: 'yêu cầu đã bị hủy',
  REQUEST_EXPIRED: 'yêu cầu đã hết hạn',
};

/** Why the channel is read-only, in words (the API sends an enum). */
export function readOnlyText(reason?: string) {
  return reason ? (READ_ONLY[reason] ?? '') : '';
}
