import { describe, expect, it } from 'vitest';
import { cordDrop, doorsFor, fanShape, fansPerShowroom, hangDrop, tiltFor } from './villageData';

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

describe('doorsFor', () => {
  it('gives every role three distinct doors that start with the village walk', () => {
    for (const role of [undefined, null, 'BUYER', 'ARTISAN', 'ADMIN'] as const) {
      const doors = doorsFor(role);
      expect(doors).toHaveLength(3);
      expect(doors[0]!.to).toBe('/ban-do');
      expect(new Set(doors.map(({ to }) => to)).size).toBe(3);
    }
  });

  it('points guests to ordering and to artisan sign-up', () => {
    expect(doorsFor(null).map(({ to }) => to)).toEqual([
      '/ban-do',
      '/mua-si/yeu-cau/moi',
      '/dang-ky/nghe-nhan',
    ]);
  });

  it('points artisans to the request board and their workshop', () => {
    expect(doorsFor('ARTISAN').map(({ to }) => to)).toEqual(['/ban-do', '/san-yeu-cau', '/xuong']);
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
