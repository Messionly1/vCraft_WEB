import { describe, expect, it } from 'vitest';
import { ribFill } from './AllotmentFanProgress';

describe('fan progress', () => {
  it('fills ribs from the real percent including a partial rib', () => {
    expect(ribFill(0, 0)).toBe(0);
    expect(ribFill(25, 0)).toBe(1);
    expect(ribFill(25, 1)).toBe(1);
    expect(ribFill(25, 2)).toBe(0.5);
    expect(ribFill(25, 3)).toBe(0);
    expect(ribFill(100, 9)).toBe(1);
  });

  it('clamps bad input', () => {
    expect(ribFill(-10, 0)).toBe(0);
    expect(ribFill(120, 9)).toBe(1);
    expect(ribFill(Number.NaN, 0)).toBe(0);
  });
});
