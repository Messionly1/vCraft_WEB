// Pure helpers behind the directory page: card ↔ pin join and the village market.
import type { Schemas } from '../../../shared/api/client';

export type Pin = Schemas['MapWorkshop'];

/** Pins of the cards on this page, keyed by showroom id, in card order. Cards without a pin are skipped. */
export function pinsForCards(cards: { id: string }[], pins: Pin[] | undefined): Map<string, Pin> {
  const byId = new Map((pins ?? []).map((pin) => [pin.showroomId, pin] as const));
  const joined = new Map<string, Pin>();
  for (const card of cards) {
    const pin = byId.get(card.id);
    if (pin) joined.set(card.id, pin);
  }
  return joined;
}

type ImageRef = Schemas['ImageRef'];

export interface StallFan {
  src: string;
  name: string;
}

/**
 * Fans hung in a market stall: the household's own product photos (thumbnails, public only), up to
 * `count`; with none, the cover photo stands in once so a stall is never bare.
 */
export function stallFans(
  products: { name: string; thumbnail?: ImageRef }[],
  cover: ImageRef | undefined,
  coverName: string,
  count = 3,
): StallFan[] {
  const fans = products
    .filter((product) => product.thumbnail && !product.thumbnail.isPrivate)
    .slice(0, count)
    .map((product) => ({ src: product.thumbnail!.urls.thumb, name: product.name }));
  if (fans.length === 0 && cover && !cover.isPrivate)
    fans.push({ src: cover.urls.thumb, name: coverName });
  return fans;
}

/** Evening market: 18:00–05:59 Vietnam time (UTC+7, no DST). */
export function isEvening(now: Date): boolean {
  const hour = (now.getUTCHours() + 7) % 24;
  return hour >= 18 || hour < 6;
}

/** Empty plots left on the last row of a street `columns` stalls wide (filled with bamboo). */
export function emptyPlots(stalls: number, columns: number): number {
  return stalls === 0 ? 0 : (columns - (stalls % columns)) % columns;
}

/** Vertical sag (px) of a bunting string at position t ∈ [0, 1]: a parabola, deepest in the middle. */
export function buntingSag(t: number, depth = 18): number {
  return 4 * depth * t * (1 - t);
}
