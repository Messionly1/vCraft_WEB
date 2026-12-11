import { describe, expect, it } from 'vitest';
import { foldAngles } from './YardFan';
import { daysInYard, paperFor, sunAt, vietnamClock, yardFolds, yardOpenness } from './yard';

describe('drying yard', () => {
  it('opens one fold per logged milestone, capped at the 9 template stages', () => {
    expect(yardOpenness(0, false)).toBe(0);
    expect(yardOpenness(3, false)).toBeCloseTo(1 / 3);
    expect(yardOpenness(12, false)).toBe(1);
    expect(yardOpenness(2, true)).toBe(1);
    expect(yardFolds(3, false)).toEqual({ open: 3, waiting: 6 });
    expect(yardFolds(11, true)).toEqual({ open: 11, waiting: 0 });
  });

  it('centres the opened folds and spans 150° when complete', () => {
    const half = foldAngles(3, false);
    expect(half.left).toBeCloseTo(-half.right);
    expect(half.right - half.left).toBeCloseTo(50);
    const whole = foldAngles(4, true);
    expect(whole.right - whole.left).toBeCloseTo(150);
    expect(foldAngles(0, false).folds).toHaveLength(0);
  });

  it('reads the clock in Vietnam time', () => {
    expect(vietnamClock(new Date('2026-12-11T02:30:00Z'))).toMatchObject({ hour: 9, minute: 30 });
    expect(vietnamClock(new Date('2026-12-11T20:00:00Z')).hour).toBe(3);
  });

  it('throws long shadows west in the morning, short at noon, none at night', () => {
    const morning = sunAt(7 * 60);
    const noon = sunAt(12 * 60);
    const evening = sunAt(17 * 60);
    expect(morning.day && noon.day && evening.day).toBe(true);
    expect(morning.skew).toBeGreaterThan(0);
    expect(evening.skew).toBeLessThan(0);
    expect(noon.length).toBeLessThan(morning.length);
    expect(sunAt(22 * 60)).toMatchObject({ day: false, skew: 0 });
  });

  it('counts days on the yard and keeps a stable paper per batch', () => {
    expect(daysInYard('2026-12-01', '2026-12-11')).toBe(10);
    expect(daysInYard('2026-12-12', '2026-12-11')).toBe(0);
    expect(paperFor('abc')).toBe(paperFor('abc'));
  });
});
