// Pure logic of the RFQ board visuals (SCR-10): notice ageing, the deadline river, the village
// loudspeaker. Only fields of QuoteRequestSummary are used: no buyer, price or workshop (D1 + D3).
import type { Schemas } from '../../../shared/api/client';
import { formatThousands } from '../../../shared/lib/format';
import { bidClosesAt, incenseLeft, remainingLabel } from '../visual/rfqVisual';

type Summary = Schemas['QuoteRequestSummary'];

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/** Big orders take a double-width notice. */
export const BIG_ORDER = 2000;

/** How old a notice looks, 0 (fresh) … 1 (about to close); closed requests are fully aged. */
export function noticeAge(item: Summary, now: number) {
  if (!item.isAcceptingBids) return 1;
  return 1 - incenseLeft(bidClosesAt(item.bidDeadline), now, item.postedAt);
}

export type NoticeMark = 'new' | 'closing' | 'closed' | null;

/** Stamp on a notice: just posted (< 24 h), closing (< 2 days left), or no longer taking bids. */
export function noticeMark(item: Summary, now: number): NoticeMark {
  if (!item.isAcceptingBids) return 'closed';
  const left = bidClosesAt(item.bidDeadline) - now;
  if (left < 2 * DAY) return 'closing';
  if (item.postedAt && now - Date.parse(item.postedAt) < DAY) return 'new';
  return null;
}

/** Small stable tilt from the id (deg), so the board looks hand-pinned but does not jump. */
export function tilt(id: string, range = 2.4) {
  let h = 0;
  for (let i = 0; i < id.length; i += 1) h = (h * 31 + id.charCodeAt(i)) | 0;
  return (((h >>> 0) % 1000) / 1000 - 0.5) * range;
}

// ── Deadline river ──────────────────────────────────────────────────────────────────────────

/** Tick marks offered on the bank (days left); only those inside the river's span are drawn. */
const TICK_CHOICES = [30, 21, 14, 7, 3, 1] as const;

/** Days the river covers: up to the furthest deadline on show plus 2, at least 10. */
export function riverSpan(daysLeft: number[]) {
  return Math.max(10, Math.ceil(Math.max(0, ...daysLeft)) + 2);
}

export function riverTicks(span: number) {
  return TICK_CHOICES.filter((d) => d < span);
}

/** 0 (upstream, `span` days or more left) … 1 (at the dock, deadline now). Linear in days. */
export function riverX(msLeft: number, span: number) {
  const days = Math.min(span, Math.max(0, msLeft / DAY));
  return 1 - days / span;
}

/** Short time left for a boat label: "Còn 14 ngày", "Còn 5 giờ", "Sắp hết hạn". */
export function shortLeft(msLeft: number) {
  if (msLeft < HOUR) return 'Sắp hết hạn';
  if (msLeft < DAY) return `Còn ${Math.floor(msLeft / HOUR)} giờ`;
  return `Còn ${Math.floor(msLeft / DAY)} ngày`;
}

/** Boat size class from the quantity: 1 (≤ 300), 2 (≤ 2.000), 3 (more). */
export function boatSize(quantity: number): 1 | 2 | 3 {
  if (quantity <= 300) return 1;
  if (quantity <= BIG_ORDER) return 2;
  return 3;
}

/** Share of the river width a boat takes, by size class. */
const BOAT_WIDTH = { 1: 0.09, 2: 0.11, 3: 0.14 } as const;
const BOAT_GAP = 0.025;
/** Right edge kept for the dock. */
const DOCK = 0.045;

export interface Boat {
  item: Summary;
  x: number;
  lane: number;
  size: 1 | 2 | 3;
  msLeft: number;
}

/**
 * Place boats, closest to the dock first. A boat sits at the x of its time left in the first free
 * lane; when every lane is taken there, it moves to the nearest free spot (upstream first, then
 * downstream), so boats with the same deadline gather as a small fleet around their mark.
 */
export function placeBoats(items: Summary[], now: number, lanes = 4) {
  const open = items
    .filter((item) => item.isAcceptingBids)
    .map((item) => ({
      item,
      msLeft: bidClosesAt(item.bidDeadline) - now,
      size: boatSize(item.quantity),
    }))
    .sort((a, b) => a.msLeft - b.msLeft);
  const span = riverSpan(open.map((b) => b.msLeft / DAY));
  const taken: Array<Array<{ x: number; half: number }>> = Array.from({ length: lanes }, () => []);
  const fits = (lane: number, x: number, half: number) =>
    taken[lane]!.every((o) => Math.abs(o.x - x) >= o.half + half + BOAT_GAP);
  const boats: Boat[] = open.map((boat) => {
    const half = BOAT_WIDTH[boat.size] / 2;
    const clamp = (x: number) => Math.min(1 - DOCK - half, Math.max(half, x));
    const home = clamp(riverX(boat.msLeft, span));
    const step = 2 * half + BOAT_GAP;
    for (let k = 0; k <= 12; k += 1) {
      const offset = (k % 2 ? -1 : 1) * Math.ceil(k / 2) * step;
      const x = clamp(home + (k === 0 ? 0 : offset));
      const lane = Array.from({ length: lanes }, (_, i) => i).find((i) => fits(i, x, half));
      if (lane !== undefined) {
        taken[lane]!.push({ x, half });
        return { ...boat, x, lane };
      }
    }
    taken[0]!.push({ x: home, half });
    return { ...boat, x: home, lane: 0 };
  });
  return { boats, span };
}

/** Sail colour by category: a small palette of natural dyes, stable per category id. */
const SAILS = ['#b3261e', '#d98a1f', '#2e5a88', '#5b8a3a', '#8b5a2b', '#6b4a8a'] as const;
export function sailColour(categoryId: string | undefined) {
  if (!categoryId) return '#9c8e7d';
  let h = 0;
  for (let i = 0; i < categoryId.length; i += 1) h = (h + categoryId.charCodeAt(i) * (i + 1)) | 0;
  return SAILS[Math.abs(h) % SAILS.length]!;
}

// ── Village loudspeaker ─────────────────────────────────────────────────────────────────────

export interface Announcement {
  id: string;
  requestId: string;
  text: string;
  /** Came from a change seen while the page was open (gets a flash and is read out). */
  fresh: boolean;
}

const quoted = (title: string) => `“${title.length > 60 ? `${title.slice(0, 57)}…` : title}”`;
const what = (item: Summary) =>
  `${formatThousands(item.quantity)} chiếc${item.category ? ` ${item.category.name.toLowerCase()}` : ''}`;

/** Messages for the open requests on first load: new notices, closing soon, sealed bids so far. */
export function initialAnnouncements(items: Summary[], now: number): Announcement[] {
  const out: Announcement[] = [];
  const open = items.filter((item) => item.isAcceptingBids);
  for (const item of open) {
    const left = bidClosesAt(item.bidDeadline) - now;
    if (item.postedAt && now - Date.parse(item.postedAt) < 3 * DAY) {
      out.push({
        id: `new-${item.id}`,
        requestId: item.id,
        text: `Vừa dán cáo thị ${quoted(item.title)}: cần ${what(item)}.`,
        fresh: false,
      });
    } else if (left < 3 * DAY) {
      out.push({
        id: `closing-${item.id}`,
        requestId: item.id,
        text: `${remainingLabel(left) ?? 'Sắp hết hạn'} nhận báo giá cho ${quoted(item.title)}.`,
        fresh: false,
      });
    } else if (item.bidCount > 0) {
      out.push({
        id: `bids-${item.id}-${item.bidCount}`,
        requestId: item.id,
        text: `${quoted(item.title)} đã có ${item.bidCount} báo giá kín.`,
        fresh: false,
      });
    }
  }
  if (out.length === 0 && open.length > 0) {
    const total = open.reduce((sum, item) => sum + item.quantity, 0);
    out.push({
      id: `total-${open.length}-${total}`,
      requestId: open[0]!.id,
      text: `Sàn đang có ${open.length} cáo thị nhận báo giá, cần tổng ${formatThousands(total)} chiếc quạt.`,
      fresh: false,
    });
  }
  return out;
}

/** Messages for what changed between two polls: new notices and new sealed bids. */
export function changeAnnouncements(before: Summary[], after: Summary[]): Announcement[] {
  const known = new Map(before.map((item) => [item.id, item]));
  const out: Announcement[] = [];
  for (const item of after) {
    const old = known.get(item.id);
    if (!old) {
      if (item.isAcceptingBids) {
        out.push({
          id: `new-${item.id}`,
          requestId: item.id,
          text: `Cáo thị mới: ${quoted(item.title)} cần ${what(item)}.`,
          fresh: true,
        });
      }
    } else if (item.bidCount > old.bidCount) {
      const added = item.bidCount - old.bidCount;
      out.push({
        id: `bids-${item.id}-${item.bidCount}`,
        requestId: item.id,
        text: `${quoted(item.title)} vừa nhận thêm ${added} báo giá kín (tổng ${item.bidCount}).`,
        fresh: true,
      });
    }
  }
  return out;
}

/** Newest first, no duplicate ids, at most `cap` messages. */
export function mergeAnnouncements(current: Announcement[], incoming: Announcement[], cap = 12) {
  const seen = new Set<string>();
  return [...incoming, ...current].filter((a) => !seen.has(a.id) && !!seen.add(a.id)).slice(0, cap);
}
