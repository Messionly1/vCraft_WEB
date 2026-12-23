import { describe, expect, it } from 'vitest';
import { centroid, clusterPoints, fanOffsets, spreadRadius } from './fanCluster';

describe('clusterPoints', () => {
  it('gathers pins closer than the radius and keeps far ones alone', () => {
    const points = [
      { x: 0, y: 0 },
      { x: 10, y: 10 },
      { x: 200, y: 0 },
      { x: 30, y: 0 },
    ];
    expect(clusterPoints(points, 40)).toEqual([[0, 1, 3], [2]]);
  });
  it('returns nothing for no pins', () => {
    expect(clusterPoints([])).toEqual([]);
  });
});

describe('fan layout', () => {
  it('centres a group', () => {
    expect(
      centroid([
        { x: 0, y: 0 },
        { x: 10, y: 20 },
      ]),
    ).toEqual({ x: 5, y: 10 });
  });
  it('spreads pins left to right above the hub, symmetric, on one radius', () => {
    const offsets = fanOffsets(3);
    expect(offsets).toHaveLength(3);
    expect(offsets[1]).toEqual({ x: 0, y: -spreadRadius(3) });
    expect(offsets[0]!.x).toBeCloseTo(-offsets[2]!.x);
    expect(offsets[0]!.x).toBeLessThan(0);
    for (const o of offsets) expect(Math.hypot(o.x, o.y)).toBeCloseTo(spreadRadius(3), 0);
  });
  it('caps the arc at 160 degrees for many pins', () => {
    const offsets = fanOffsets(12);
    const angle = (Math.atan2(offsets[11]!.x, -offsets[11]!.y) * 180) / Math.PI;
    expect(angle).toBeCloseTo(80, 0);
  });
});
