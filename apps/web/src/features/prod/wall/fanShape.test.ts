import { describe, expect, it } from 'vitest';
import { FAN_CLIP, FRAME_CLIP, LEAF, fanPolygon, framePolygon, leafTop } from './fanShape';

describe('fan leaf geometry', () => {
  it('builds both shapes with the same point count so CSS can morph them', () => {
    expect(fanPolygon()).toHaveLength(LEAF.outerSteps + LEAF.innerSteps);
    expect(framePolygon()).toHaveLength(fanPolygon().length);
    expect(FAN_CLIP.split(',')).toHaveLength(FRAME_CLIP.split(',').length);
  });

  it('keeps the fan inside the frame', () => {
    for (const [x, y] of fanPolygon()) {
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(100);
      expect(y).toBeGreaterThanOrEqual(0);
      expect(y).toBeLessThanOrEqual(100);
    }
  });

  it('is symmetric about the vertical axis', () => {
    const outer = fanPolygon().slice(0, LEAF.outerSteps);
    outer.forEach(([x, y], i) => {
      const [mx, my] = outer[outer.length - 1 - i]!;
      expect(x + mx).toBeCloseTo(100, 1);
      expect(y).toBeCloseTo(my, 1);
    });
  });

  it('puts every frame point on the border, with both top corners', () => {
    const frame = framePolygon();
    for (const [x, y] of frame) {
      expect(x === 0 || x === 100 || y === 0 || y === 100).toBe(true);
    }
    expect(frame).toContainEqual([0, 0]);
    expect(frame).toContainEqual([100, 0]);
    expect(frame[0]).toEqual([0, 100]);
    expect(frame[LEAF.outerSteps - 1]).toEqual([100, 100]);
  });

  it('ties the string near the top of the frame', () => {
    expect(leafTop()).toBeGreaterThan(0);
    expect(leafTop()).toBeLessThan(25);
  });
});
