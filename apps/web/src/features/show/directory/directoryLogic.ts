// Pure helpers behind the directory page: card ↔ pin join and the fan-rib radiogroup keys.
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

/**
 * Next selected index for a key in a radiogroup of `count` options (WAI-ARIA radio pattern):
 * arrows move and wrap, Home / End jump; other keys return null.
 */
export function radioKey(key: string, index: number, count: number): number | null {
  if (count === 0) return null;
  switch (key) {
    case 'ArrowRight':
    case 'ArrowDown':
      return (index + 1) % count;
    case 'ArrowLeft':
    case 'ArrowUp':
      return (index - 1 + count) % count;
    case 'Home':
      return 0;
    case 'End':
      return count - 1;
    default:
      return null;
  }
}

/** Angle (degrees, 0 = up) of rib `index` of `count` across a fan of `spread` degrees. */
export function ribAngle(index: number, count: number, spread = 140): number {
  if (count <= 1) return 0;
  return -spread / 2 + (index * spread) / (count - 1);
}
