import { describe, expect, it } from 'vitest';
import {
  buntingSag,
  emptyPlots,
  isEvening,
  pinsForCards,
  stallFans,
  type Pin,
} from './directoryLogic';

const pin = (showroomId: string) => ({ showroomId, name: showroomId }) as Pin;

describe('pinsForCards', () => {
  it('keeps card order and skips cards without a pin and pins without a card', () => {
    const joined = pinsForCards(
      [{ id: 'b' }, { id: 'x' }, { id: 'a' }],
      [pin('a'), pin('b'), pin('z')],
    );
    expect([...joined.keys()]).toEqual(['b', 'a']);
  });
  it('is empty without map data', () => {
    expect(pinsForCards([{ id: 'a' }], undefined).size).toBe(0);
  });
});

const img = (id: string, isPrivate = false) => ({
  id,
  isPrivate,
  urls: { thumb: `/t/${id}`, medium: `/m/${id}`, large: `/l/${id}` },
});

describe('stallFans', () => {
  it('hangs up to three public product thumbnails in order', () => {
    const products = [
      { name: 'a', thumbnail: img('a') },
      { name: 'b' },
      { name: 'c', thumbnail: img('c', true) },
      { name: 'd', thumbnail: img('d') },
      { name: 'e', thumbnail: img('e') },
      { name: 'f', thumbnail: img('f') },
    ];
    expect(stallFans(products, img('cover'), 'Hộ')).toEqual([
      { src: '/t/a', name: 'a' },
      { src: '/t/d', name: 'd' },
      { src: '/t/e', name: 'e' },
    ]);
  });
  it('falls back to the cover once, or nothing', () => {
    expect(stallFans([], img('cover'), 'Hộ')).toEqual([{ src: '/t/cover', name: 'Hộ' }]);
    expect(stallFans([], undefined, 'Hộ')).toEqual([]);
  });
});

describe('isEvening', () => {
  it('uses Vietnam time', () => {
    expect(isEvening(new Date('2026-12-10T10:59:00Z'))).toBe(false); // 17:59
    expect(isEvening(new Date('2026-12-10T11:00:00Z'))).toBe(true); // 18:00
    expect(isEvening(new Date('2026-12-10T22:59:00Z'))).toBe(true); // 05:59
    expect(isEvening(new Date('2026-12-10T23:00:00Z'))).toBe(false); // 06:00
  });
});

describe('emptyPlots', () => {
  it('fills the last row only', () => {
    expect(emptyPlots(5, 3)).toBe(1);
    expect(emptyPlots(6, 3)).toBe(0);
    expect(emptyPlots(5, 2)).toBe(1);
    expect(emptyPlots(0, 3)).toBe(0);
  });
});

describe('buntingSag', () => {
  it('is zero at the ends and deepest mid-way', () => {
    expect(buntingSag(0)).toBe(0);
    expect(buntingSag(1)).toBe(0);
    expect(buntingSag(0.5)).toBe(18);
  });
});
