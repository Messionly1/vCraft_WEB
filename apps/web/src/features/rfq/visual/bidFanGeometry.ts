// Geometry of the bid fan (SCR-34): each sealed bid becomes one rib of a fan that opens for the Buyer.
// Rib length = unit price, picked bids are papered, and the gold edge fills with the picked quantity.

/** Half of the fan's spread, in degrees from vertical. */
export const SPREAD = 72;
/** Rib length of the most expensive bid (view-box units). */
export const RIB_MAX = 100;
/** Shortest rib drawn, so a very cheap bid can still be seen and tapped. */
export const RIB_MIN = 30;
/** Radius where the paper starts (the bare handle below it). */
export const PAPER_START = 22;

export interface BidRibInput {
  id: string;
  unitPrice: number;
  quantity: number;
  selectable: boolean;
}

export interface BidRib {
  id: string;
  /** Angle from vertical, degrees: negative to the left. */
  angle: number;
  length: number;
  selectable: boolean;
}

/** One rib per bid, spread evenly over ±SPREAD in the given order; length proportional to price. */
export function bidRibs(bids: BidRibInput[]): BidRib[] {
  const maxPrice = Math.max(0, ...bids.map(({ unitPrice }) => unitPrice));
  const step = bids.length > 1 ? (2 * SPREAD) / (bids.length - 1) : 0;
  return bids.map((bid, index) => ({
    id: bid.id,
    angle: bids.length > 1 ? -SPREAD + index * step : 0,
    length:
      maxPrice > 0 ? Math.max(RIB_MIN, Math.round((bid.unitPrice / maxPrice) * RIB_MAX)) : RIB_MIN,
    selectable: bid.selectable,
  }));
}

/** Angular width of the paper on one rib: the gap to its neighbours, at most 36°. */
export function paperWidth(count: number): number {
  return count > 1 ? Math.min(36, (2 * SPREAD) / (count - 1)) : 36;
}

/** Point at `radius` along a rib at `angle` (degrees from vertical; y grows downwards). */
export function polar(angle: number, radius: number): [number, number] {
  const rad = (angle * Math.PI) / 180;
  return [round(radius * Math.sin(rad)), round(-radius * Math.cos(rad))];
}

/** Annular wedge centred on angle 0, `width` degrees wide, from `inner` to `outer`. */
export function wedgePath(width: number, inner: number, outer: number): string {
  const [x1, y1] = polar(-width / 2, inner);
  const [x2, y2] = polar(-width / 2, outer);
  const [x3, y3] = polar(width / 2, outer);
  const [x4, y4] = polar(width / 2, inner);
  return `M${x1} ${y1}L${x2} ${y2}A${outer} ${outer} 0 0 1 ${x3} ${y3}L${x4} ${y4}A${inner} ${inner} 0 0 0 ${x1} ${y1}Z`;
}

/** Arc along the fan's edge from the left end, covering `share` (0…1) of the spread. */
export function edgeArc(share: number, radius: number): string | null {
  const clamped = Math.min(1, Math.max(0, share));
  if (clamped === 0) return null;
  const from = -SPREAD - 6;
  const to = from + clamped * (2 * SPREAD + 12);
  const [x1, y1] = polar(from, radius);
  const [x2, y2] = polar(to, radius);
  const large = to - from > 180 ? 1 : 0;
  return `M${x1} ${y1}A${radius} ${radius} 0 ${large} 1 ${x2} ${y2}`;
}

/** Outer radius of the paper for a progress percentage (progress fan on the artisan dashboard). */
export function paperReach(percent: number): number {
  const share = Math.min(100, Math.max(0, percent)) / 100;
  return PAPER_START + share * (RIB_MAX - PAPER_START);
}

function round(value: number) {
  return Math.round(value * 100) / 100 + 0; // + 0 turns -0 into 0
}
