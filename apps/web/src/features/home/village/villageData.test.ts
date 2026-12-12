import { describe, expect, it } from 'vitest';
import { doorsFor, fansPerShowroom, hangDrop, tiltFor } from './villageData';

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
