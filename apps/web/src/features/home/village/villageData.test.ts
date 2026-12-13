import { describe, expect, it } from 'vitest';
import {
  cordDrop,
  fanShape,
  fansPerShowroom,
  hangDrop,
  pickTaleBatch,
  taleSpanDays,
  taleSteps,
  tiltFor,
} from './villageData';

describe('hangDrop', () => {
  it('sags most in the middle and mirrors around it', () => {
    const drops = [0, 1, 2, 3, 4, 5, 6, 7].map((i) => hangDrop(i, 8, 30));
    expect(drops[3]).toBe(drops[4]);
    expect(drops[0]).toBe(drops[7]);
    expect(Math.max(...drops)).toBeLessThanOrEqual(30);
    expect(drops[0]).toBeLessThan(drops[3]!);
  });

  it('returns 0 for an empty line', () => {
    expect(hangDrop(0, 0, 30)).toBe(0);
  });
});

describe('tiltFor', () => {
  it('is stable and stays in range', () => {
    expect(tiltFor('abc')).toBe(tiltFor('abc'));
    for (const id of ['a', 'b', 'quat-1', 'e1f0c2d4-1111-2222-3333-444455556666']) {
      expect(Math.abs(tiltFor(id, 3))).toBeLessThanOrEqual(3);
    }
  });
});

describe('fansPerShowroom', () => {
  it('counts products by showroom', () => {
    const counts = fansPerShowroom([
      { showroom: { id: 'a' } },
      { showroom: { id: 'b' } },
      { showroom: { id: 'a' } },
    ]);
    expect(counts.get('a')).toBe(2);
    expect(counts.get('b')).toBe(1);
    expect(counts.get('c')).toBeUndefined();
  });
});

describe('pickTaleBatch', () => {
  it('prefers a finished batch, else the first one, else none', () => {
    const p = (...b: Array<[string, string]>) => ({
      recentBatches: b.map(([code, status]) => ({ code, status })),
    });
    expect(pickTaleBatch([p(['A', 'IN_PRODUCTION']), p(), p(['B', 'COMPLETED'])])).toBe('B');
    expect(pickTaleBatch([p(), p(['A', 'IN_PRODUCTION'])])).toBe('A');
    expect(pickTaleBatch([p()])).toBeNull();
  });
});

describe('taleSteps / taleSpanDays', () => {
  const m = (performedDate: string, createdAt = '2026-01-01T00:00:00Z') => ({
    performedDate,
    createdAt,
  });
  it('orders oldest first and counts the rest', () => {
    const { shown, more } = taleSteps([m('2026-11-03'), m('2026-11-01'), m('2026-11-02')], 2);
    expect(shown.map(({ performedDate }) => performedDate)).toEqual(['2026-11-01', '2026-11-02']);
    expect(more).toBe(1);
  });
  it('counts working days from first to last milestone', () => {
    expect(taleSpanDays([m('2026-11-01'), m('2026-11-12')])).toBe(12);
    expect(taleSpanDays([])).toBe(0);
  });
});

describe('cordDrop', () => {
  it('matches hangDrop at the centre of each slot and clamps outside the cord', () => {
    expect(cordDrop(0.5, 30)).toBe(30);
    expect(cordDrop(1.5 / 8, 30)).toBe(hangDrop(1, 8, 30));
    expect(cordDrop(-1, 30)).toBe(0);
    expect(cordDrop(2, 30)).toBe(0);
  });
});

describe('fanShape', () => {
  it('gives one pleat per fold, one rib per fold edge and a symmetric leaf', () => {
    const shape = fanShape(14, 140, 34, 96, 100);
    expect(shape.pleats).toHaveLength(14);
    expect(shape.ribs).toHaveLength(15);
    // Leaf starts at the left outer corner and ends its outer arc at the mirrored right corner.
    expect(shape.leaf.startsWith('M-90.2 67.2 A96 96 0 0 1 90.2 67.2')).toBe(true);
    expect(shape.guards[0]).toBe('M0 100 L-92.1 66.5');
    expect(shape.guards[1]).toBe('M0 100 L92.1 66.5');
  });
});
