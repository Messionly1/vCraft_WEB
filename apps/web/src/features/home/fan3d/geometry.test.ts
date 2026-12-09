import { describe, expect, it } from 'vitest';
import {
  FLAT_SPREAD,
  PANELS,
  foldAngle,
  foldPoint,
  foldUv,
  leafVertexCount,
  pleatDepth,
  ribFolds,
  writeLeafPositions,
} from './geometry';

describe('pleated fan geometry', () => {
  it('spreads the folds symmetrically', () => {
    expect(foldAngle(0, 150)).toBe(-75);
    expect(foldAngle(PANELS, 150)).toBe(75);
    expect(foldAngle(PANELS / 2, 150)).toBe(0);
  });

  it('pleats deepen as the fan closes and vanish when the paper is flat', () => {
    expect(pleatDepth(FLAT_SPREAD)).toBe(0);
    expect(pleatDepth(150)).toBeGreaterThan(0);
    expect(pleatDepth(40)).toBeGreaterThan(pleatDepth(150));
  });

  it('keeps the real width of each paper panel whatever the spread', () => {
    // Chord between two neighbouring folds at radius 1, in 3D: constant up to rounding.
    const width = (spread: number) => {
      const a = foldPoint(0, 1, spread);
      const b = foldPoint(1, 1, spread);
      return Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
    };
    expect(width(60)).toBeCloseTo(width(150), 2);
  });

  it('alternates valley and ridge folds', () => {
    expect(foldPoint(0, 1, 120)[2]).toBe(0);
    expect(foldPoint(1, 1, 120)[2]).toBeGreaterThan(0);
  });

  it('maps the paper to a half disc texture', () => {
    expect(foldUv(0, 1)[1]).toBeCloseTo(0.017, 3);
    expect(foldUv(PANELS / 2, 1)).toEqual([0.5, 1]);
  });

  it('fills the whole position buffer', () => {
    const out = writeLeafPositions(150, new Float32Array(leafVertexCount() * 3));
    expect(out.every(Number.isFinite)).toBe(true);
    expect(ribFolds()).toHaveLength(PANELS / 2 + 1);
    expect(ribFolds().at(-1)).toBe(PANELS);
  });
});
