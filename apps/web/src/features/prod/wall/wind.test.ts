import { describe, expect, it } from 'vitest';
import { GUST_RADIUS, atRest, gust, stepSwing, type Swing } from './wind';

describe('fan swing', () => {
  it('settles back to rest after a push', () => {
    let swing: Swing = { angle: 0, velocity: 2 };
    let frames = 0;
    while (!atRest(swing) && frames < 2000) {
      swing = stepSwing(swing);
      frames += 1;
    }
    expect(atRest(swing)).toBe(true);
    expect(frames).toBeLessThan(400);
  });

  it('never swings past the limit', () => {
    let swing: Swing = { angle: 0, velocity: 50 };
    for (let i = 0; i < 50; i += 1) {
      swing = stepSwing(swing);
      expect(Math.abs(swing.angle)).toBeLessThanOrEqual(14);
    }
  });

  it('pushes harder near the pointer and not at all out of reach', () => {
    expect(Math.abs(gust(2, 10))).toBeGreaterThan(Math.abs(gust(2, 150)));
    expect(gust(2, GUST_RADIUS + 1)).toBe(0);
    expect(Math.sign(gust(-1, 0))).toBe(-1);
    expect(Math.abs(gust(100, 0))).toBeLessThanOrEqual(2.4);
  });
});
