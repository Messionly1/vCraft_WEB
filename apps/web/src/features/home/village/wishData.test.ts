import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import {
  addWish,
  cleanWish,
  flightFrames,
  MAX_WISHES,
  readWishes,
  wishFontSizes,
  wishLines,
  wishSpot,
} from './wishData';

describe('wish text', () => {
  it('cleans spaces and caps the length', () => {
    expect(cleanWish('  Bình   an \n nhé ')).toBe('Bình an nhé');
    expect(cleanWish('a'.repeat(80))).toHaveLength(60);
  });

  it('keeps short wishes on one line and gives the outer arc the longer half', () => {
    expect(wishLines('Bình an cho cả nhà')).toEqual(['Bình an cho cả nhà']);
    expect(wishLines('')).toEqual([]);
    expect(wishLines('Mong được về Chàng Sơn làm quạt')).toEqual([
      'Mong được về Chàng',
      'Sơn làm quạt',
    ]);
    expect(wishLines('x'.repeat(30))).toEqual(['x'.repeat(16), 'x'.repeat(14)]);
  });

  it('sizes each line to fill its arc, capped for short wishes', () => {
    expect(wishFontSizes(['An'])).toEqual([44]);
    const [outer, inner] = wishFontSizes(['Mong được về Chàng Sơn', 'làm quạt cùng bà nội']);
    expect(outer).toBeLessThanOrEqual(34);
    expect(inner).toBeLessThan(outer!);
    const [long] = wishFontSizes(['x'.repeat(20)]);
    expect(long! * 20 * 0.5).toBeLessThanOrEqual((150 * 112 * Math.PI) / 180 + 1);
  });
});

describe('wishSpot', () => {
  it('stays inside the sky box and spreads the lanterns', () => {
    const spots = Array.from({ length: MAX_WISHES }, (_, i) => wishSpot(i));
    for (const { x, y } of spots) {
      expect(x).toBeGreaterThanOrEqual(6);
      expect(x).toBeLessThanOrEqual(94);
      expect(y).toBeGreaterThanOrEqual(5);
      expect(y).toBeLessThanOrEqual(48);
    }
    expect(new Set(spots.map(({ x, y }) => `${x}:${y}`)).size).toBe(MAX_WISHES);
  });
});

describe('stored wishes', () => {
  beforeEach(() => {
    const data = new Map<string, string>();
    vi.stubGlobal('localStorage', {
      getItem: (key: string) => data.get(key) ?? null,
      setItem: (key: string, value: string) => void data.set(key, value),
      removeItem: (key: string) => void data.delete(key),
    });
  });
  afterEach(() => vi.unstubAllGlobals());

  it('round-trips, drops the oldest past the limit and ignores junk', () => {
    let wishes = readWishes();
    for (let i = 0; i < MAX_WISHES + 2; i += 1) wishes = addWish(wishes, `điều ước ${i}`, 1000 + i);
    expect(readWishes()).toHaveLength(MAX_WISHES);
    expect(readWishes()[0]?.text).toBe('điều ước 2');
    expect(addWish([], '   ')).toEqual([]);
    localStorage.setItem('vc-wish-fans', '{"no":1}');
    expect(readWishes()).toEqual([]);
    localStorage.setItem('vc-wish-fans', '[{"id":"a","text":" hi ","at":1},{"bad":true}]');
    expect(readWishes()).toEqual([{ id: 'a', text: 'hi', at: 1 }]);
  });
});

describe('flightFrames', () => {
  it('starts on the stage and ends on the spot, small and faded', () => {
    const frames = flightFrames(300, -500, 0.12);
    expect(frames).toHaveLength(37);
    expect(frames[0]).toEqual({ x: 0, y: 0, turn: 0, scale: 1, opacity: 1 });
    const last = frames.at(-1)!;
    expect(last.x).toBeCloseTo(300, 0);
    expect(last.y).toBeCloseTo(-500, 0);
    expect(last.scale).toBeCloseTo(0.12, 3);
    expect(last.opacity).toBe(0);
    expect(Math.abs(last.turn)).toBeLessThan(0.5);
  });

  it('rises before it sweeps across', () => {
    const frames = flightFrames(400, -400, 0.2);
    const early = frames[9]!;
    expect(-early.y).toBeGreaterThan(Math.abs(early.x - 0));
  });
});
