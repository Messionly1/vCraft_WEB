// Pure helpers of the product detail page (SCR-05): seal text and wholesale estimator.
import { RFQ_QTY_MAX } from '../../../shared/lib/quoteQuantity';
export { RFQ_QTY_MAX } from '../../../shared/lib/quoteQuantity';

/**
 * Words of a workshop name laid out for a square seal: lines of up to 2 words, at most 3 lines,
 * read left to right, top to bottom.
 * Generic leading words ("Xưởng", "Cơ sở", "Quạt"…) are dropped first when the name is too long.
 */
export function sealLines(name: string): string[][] {
  let words = name
    .replace(/[–—-]/g, ' ')
    .split(/\s+/)
    .map((w) => w.trim())
    .filter(Boolean);
  const generic = new Set(['xưởng', 'cơ', 'sở', 'quạt', 'hộ', 'làng', 'nghề', 'thuật']);
  while (words.length > 6 && generic.has(words[0]!.toLowerCase())) words = words.slice(1);
  words = words.slice(-6);
  const lines: string[][] = [];
  for (let i = 0; i < words.length; i += 2) lines.push(words.slice(i, i + 2));
  return lines;
}

export const QTY_MIN = 100;
export const QTY_MAX = 10_000;
/** Fans per bundle drawn by the estimator (one icon). */
export const BUNDLE = 100;
const SLIDER = 1000;

/** Quantities are rounded to a step that grows with the size of the order. */
export function niceQuantity(raw: number) {
  const step = raw < 1000 ? 50 : raw < 5000 ? 100 : 500;
  return Math.min(QTY_MAX, Math.max(QTY_MIN, Math.round(raw / step) * step));
}

/** Slider position 0..1000 → quantity on a log scale (fine at 100–1.000, coarse near 10.000). */
export function sliderToQuantity(position: number) {
  const t = Math.min(1, Math.max(0, position / SLIDER));
  return niceQuantity(QTY_MIN * (QTY_MAX / QTY_MIN) ** t);
}

export function quantityToSlider(quantity: number) {
  const q = Math.min(QTY_MAX, Math.max(QTY_MIN, quantity));
  return Math.round((Math.log(q / QTY_MIN) / Math.log(QTY_MAX / QTY_MIN)) * SLIDER);
}

export const SLIDER_MAX = SLIDER;

export function parseEstimatorQuantity(raw: string): number | null {
  if (!/^\d+$/.test(raw)) return null;
  const value = Number(raw);
  return value >= 1 && value <= RFQ_QTY_MAX ? value : null;
}

export function typeEstimatorQuantity(raw: string, currentQuantity: number) {
  return {
    input: raw,
    quantity: parseEstimatorQuantity(raw) ?? currentQuantity,
  };
}

export function normalizeEstimatorQuantity(raw: string, fallback: number): number {
  if (raw.trim() === '') return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value)) return fallback;
  return Math.min(RFQ_QTY_MAX, Math.max(1, Math.floor(value)));
}

export function estimatorValues(quantity: number, productId: string, price: number) {
  return {
    sliderValue: quantityToSlider(quantity),
    total: price * quantity,
    quoteUrl: `/mua-si/yeu-cau/moi?referenceProductId=${encodeURIComponent(productId)}&soLuong=${quantity}`,
  };
}

export function bundles(quantity: number) {
  return Math.ceil(Math.max(0, quantity) / BUNDLE);
}
