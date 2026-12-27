import { describe, expect, it } from 'vitest';
import { WHARVES, boatsShown, riverLabel, sailFrom, wharfIndex } from './allotmentRiverMath';

describe('allotment river', () => {
  it('puts the four allotment states on four wharves in order', () => {
    expect(WHARVES.map((wharf) => wharf.status)).toEqual([
      'AWARDED',
      'IN_PRODUCTION',
      'HANDED_OVER',
      'DELIVERED',
    ]);
    expect(wharfIndex('HANDED_OVER')).toBe(2);
  });

  it('sails in from one wharf upstream, never before the first', () => {
    expect(sailFrom('AWARDED')).toBe(0);
    expect(sailFrom('IN_PRODUCTION')).toBe(0);
    expect(sailFrom('DELIVERED')).toBe(2);
  });

  it('reads the wharf, step and overdue state aloud', () => {
    expect(riverLabel('IN_PRODUCTION', 'Đang sản xuất', true)).toBe(
      'Phần việc ở bến xưởng (2/4): Đang sản xuất, trễ hạn',
    );
  });

  it('draws at most three boats per wharf', () => {
    expect(boatsShown(0)).toBe(0);
    expect(boatsShown(2)).toBe(2);
    expect(boatsShown(40)).toBe(3);
    expect(boatsShown(Number.NaN)).toBe(0);
  });
});
