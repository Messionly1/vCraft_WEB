// Pure maths of FanRange (kept apart so the component file only exports components).

/** Share of the way from min to max, 0…1. */
export function rangeShare(value: number, min: number, max: number): number {
  if (!(max > min) || !Number.isFinite(value)) return 0;
  return Math.min(1, Math.max(0, (value - min) / (max - min)));
}

/** Opening of the fan in degrees for a share 0…1: from 16° (folded) to 160°. */
export function fanOpening(share: number): number {
  return Math.round(16 + 144 * Math.min(1, Math.max(0, share)));
}
