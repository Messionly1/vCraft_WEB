import { describe, expect, it } from 'vitest';
import {
  bidClosesAt,
  fanProgress,
  FAN_STEPS,
  incenseLeft,
  deviceStorage,
  markOpened,
  remainingLabel,
  unopened,
} from './rfqVisual';

const MIN = 60_000;
const HOUR = 60 * MIN;
const DAY = 24 * HOUR;

function memoryStorage(initial?: string) {
  const data = new Map<string, string>(
    initial === undefined ? [] : [['vcraft.bids.opened', initial]],
  );
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

describe('bidClosesAt', () => {
  it('closes at 00:00 Vietnam time of the next day', () => {
    expect(new Date(bidClosesAt('2026-12-12')).toISOString()).toBe('2026-12-12T17:00:00.000Z');
    expect(bidClosesAt('2026-12-12T00:00:00.000Z')).toBe(bidClosesAt('2026-12-12'));
  });
});

describe('remainingLabel', () => {
  it.each([
    [0, null],
    [-5 * MIN, null],
    [59 * MIN, 'Sắp hết hạn'],
    [HOUR, 'Còn 1 giờ'],
    [2 * HOUR + 15 * MIN, 'Còn 2 giờ 15 phút'],
    [DAY - MIN, 'Còn 23 giờ 59 phút'],
    [DAY, 'Còn 1 ngày'],
    [3 * DAY + 4 * HOUR + 30 * MIN, 'Còn 3 ngày 4 giờ'],
  ])('%i ms → %s', (ms, label) => {
    expect(remainingLabel(ms)).toBe(label);
  });
});

describe('incenseLeft', () => {
  const closes = Date.parse('2026-12-20T17:00:00Z');
  it('is the share of the window from posting to closing', () => {
    expect(
      incenseLeft(closes, closes - 5 * DAY, new Date(closes - 10 * DAY).toISOString()),
    ).toBeCloseTo(0.5);
  });
  it('uses 14 days without postedAt and clamps to 0…1', () => {
    expect(incenseLeft(closes, closes - 7 * DAY)).toBeCloseTo(0.5);
    expect(incenseLeft(closes, closes + DAY)).toBe(0);
    expect(incenseLeft(closes, closes - 30 * DAY)).toBe(1);
  });
});

describe('fanProgress', () => {
  it('papers one more rib per step of a request that ends well', () => {
    FAN_STEPS.forEach((status, index) => {
      expect(fanProgress(status)).toEqual({ papered: index + 1, shape: 'open' });
    });
  });
  it('tears on cancel and folds on expiry', () => {
    expect(fanProgress('CANCELLED')).toEqual({ papered: 0, shape: 'torn' });
    expect(fanProgress('EXPIRED')).toEqual({ papered: 0, shape: 'folded' });
  });
});

describe('opened bids storage', () => {
  it('reports unseen versions and remembers them', () => {
    const storage = memoryStorage();
    expect([...unopened(['a:1', 'b:1'], storage)]).toEqual(['a:1', 'b:1']);
    markOpened(['a:1', 'b:1'], storage);
    expect(unopened(['a:1', 'b:1', 'a:2'], storage)).toEqual(new Set(['a:2']));
  });
  it('treats bad JSON as empty', () => {
    expect(unopened(['a:1'], memoryStorage('{oops'))).toEqual(new Set(['a:1']));
    expect(unopened(['a:1'], memoryStorage('{"a":1}'))).toEqual(new Set(['a:1']));
  });
  it('keeps only the newest 500 keys', () => {
    const storage = memoryStorage(
      JSON.stringify(Array.from({ length: 500 }, (_, i) => `old:${i}`)),
    );
    markOpened(['new:1'], storage);
    const saved = JSON.parse(storage.data.get('vcraft.bids.opened')!) as string[];
    expect(saved).toHaveLength(500);
    expect(saved.at(-1)).toBe('new:1');
    expect(saved[0]).toBe('old:1');
  });
  it('survives a throwing storage', () => {
    const broken = {
      getItem: () => {
        throw new Error('denied');
      },
      setItem: () => {
        throw new Error('denied');
      },
    };
    expect(unopened(['a:1'], broken)).toEqual(new Set(['a:1']));
    expect(() => markOpened(['a:1'], broken)).not.toThrow();
    expect(unopened(['a:1'], undefined)).toEqual(new Set());
  });
  it('survives a browser that blocks localStorage itself (the getter throws)', () => {
    const before = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
    Object.defineProperty(globalThis, 'localStorage', {
      configurable: true,
      get() {
        throw new DOMException('The operation is insecure.', 'SecurityError');
      },
    });
    try {
      expect(deviceStorage()).toBeUndefined();
      // What useUnsealed does: no storage argument, or the undefined a blocked storage gives.
      expect(unopened(['a:1'])).toEqual(new Set());
      expect(unopened(['a:1'], undefined)).toEqual(new Set());
      expect(() => markOpened(['a:1'])).not.toThrow();
      expect(() => markOpened(['a:1'], undefined)).not.toThrow();
    } finally {
      if (before) Object.defineProperty(globalThis, 'localStorage', before);
      else delete (globalThis as { localStorage?: Storage }).localStorage;
    }
  });
});
