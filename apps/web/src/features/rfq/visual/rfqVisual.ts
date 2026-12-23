// Pure helpers behind the RFQ visuals (status fan, incense countdown, sealed envelopes).
import type { Schemas } from '../../../shared/api/client';

type Status = Schemas['QuoteRequestStatus'];

/** The six steps of a request that ends well, in order (state machine, design §5). */
export const FAN_STEPS = [
  'DRAFT',
  'SENT',
  'BIDDING',
  'ACCEPTED',
  'IN_PRODUCTION',
  'DELIVERED',
] as const satisfies readonly Status[];

export type FanShape = 'open' | 'torn' | 'folded';

/** How many ribs are papered for a status, and the overall shape of the fan. */
export function fanProgress(status: Status): { papered: number; shape: FanShape } {
  if (status === 'CANCELLED') return { papered: 0, shape: 'torn' };
  if (status === 'EXPIRED') return { papered: 0, shape: 'folded' };
  return { papered: FAN_STEPS.indexOf(status) + 1, shape: 'open' };
}

const DAY = 86_400_000;
const HOUR = 3_600_000;
const MINUTE = 60_000;

/**
 * Bids close at 00:00 Vietnam time of the day after `bidDeadline` (= 17:00 UTC of that date),
 * the same rule as `bidClosesAt` in apps/api/src/shared/time/vn.ts.
 */
export function bidClosesAt(bidDeadline: string): number {
  return Date.parse(`${bidDeadline.slice(0, 10)}T17:00:00.000Z`);
}

/** Share of the bidding window still left, 0…1. Without `postedAt` the window is 14 days. */
export function incenseLeft(closesAt: number, now: number, postedAt?: string): number {
  const opened = postedAt ? Date.parse(postedAt) : closesAt - 14 * DAY;
  const span = Math.max(closesAt - opened, HOUR);
  return Math.min(1, Math.max(0, (closesAt - now) / span));
}

/** "Còn 3 ngày 4 giờ" · "Còn 2 giờ 15 phút" · "Sắp hết hạn" (< 1 h) · null when closed. */
export function remainingLabel(ms: number): string | null {
  if (ms <= 0) return null;
  if (ms < HOUR) return 'Sắp hết hạn';
  if (ms < DAY) {
    const hours = Math.floor(ms / HOUR);
    const minutes = Math.floor((ms % HOUR) / MINUTE);
    return `Còn ${hours} giờ${minutes ? ` ${minutes} phút` : ''}`;
  }
  const days = Math.floor(ms / DAY);
  const hours = Math.floor((ms % DAY) / HOUR);
  return `Còn ${days} ngày${hours ? ` ${hours} giờ` : ''}`;
}

const OPENED_KEY = 'vcraft.bids.opened';
const OPENED_CAP = 500;

function readOpened(storage: Pick<Storage, 'getItem'>): string[] {
  try {
    const parsed: unknown = JSON.parse(storage.getItem(OPENED_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((key): key is string => typeof key === 'string')
      : [];
  } catch {
    return [];
  }
}

/**
 * This device's localStorage, or undefined when there is none or the browser blocks it: merely reading
 * `localStorage` throws a SecurityError when storage is disabled, so it is never read outside a try.
 */
export function deviceStorage(): Storage | undefined {
  try {
    return globalThis.localStorage ?? undefined;
  } catch {
    return undefined;
  }
}

/** Bid versions the Buyer has not opened yet on this device. Storage errors mean "nothing new". */
export function unopened(
  keys: string[],
  storage: Pick<Storage, 'getItem'> | undefined = deviceStorage(),
): Set<string> {
  if (!storage) return new Set();
  try {
    const known = new Set(readOpened(storage));
    return new Set(keys.filter((key) => !known.has(key)));
  } catch {
    return new Set();
  }
}

/** Remember bid versions as opened (idempotent, keeps the newest 500). */
export function markOpened(
  keys: string[],
  storage: Pick<Storage, 'getItem' | 'setItem'> | undefined = deviceStorage(),
): void {
  if (!storage || keys.length === 0) return;
  try {
    const seen = readOpened(storage);
    const known = new Set(seen);
    const fresh = keys.filter((key) => !known.has(key));
    if (fresh.length) {
      storage.setItem(OPENED_KEY, JSON.stringify([...seen, ...fresh].slice(-OPENED_CAP)));
    }
  } catch {
    // Private mode / quota: the reveal simply plays again next time.
  }
}
