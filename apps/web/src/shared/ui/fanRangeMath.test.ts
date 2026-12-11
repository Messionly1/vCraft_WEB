import { describe, expect, it } from 'vitest';
import { fanOpening, rangeShare } from './fanRangeMath';

describe('FanRange', () => {
  it('maps the value to a 0…1 share, clamped', () => {
    expect(rangeShare(50, 0, 100)).toBe(0.5);
    expect(rangeShare(-5, 0, 100)).toBe(0);
    expect(rangeShare(500, 0, 100)).toBe(1);
    expect(rangeShare(3, 3, 3)).toBe(0);
  });
  it('opens the fan from almost folded to nearly half a circle', () => {
    expect(fanOpening(0)).toBe(16);
    expect(fanOpening(1)).toBe(160);
  });
});
