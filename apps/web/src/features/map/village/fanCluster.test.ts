import { describe, expect, it } from 'vitest';
import {
  MARKER_SPACING,
  centroid,
  clusterPoints,
  fanOffsets,
  spaceMarkerPoints,
  spreadRadius,
  type Point,
} from './fanCluster';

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

describe('spaceMarkerPoints', () => {
  function expectClearHitAreas(points: Point[]) {
    points.forEach((p, i) => {
      for (const q of points.slice(i + 1)) {
        const spacing = Math.max(Math.abs(p.x - q.x), Math.abs(p.y - q.y));
        expect(spacing).toBeGreaterThanOrEqual(MARKER_SPACING);
      }
    });
  }

  it.each([
    { x: 18, y: 14 },
    { x: 9, y: 7 },
  ])('separates the reported A06 pair at $x × $y px without moving unrelated pins', (second) => {
    const first = { x: 0, y: 0 };
    const neighbor = { x: 0, y: -MARKER_SPACING };
    const markers = spaceMarkerPoints([first, second, neighbor]);
    expect(markers[0]).toEqual(first);
    expect(markers[1]).not.toEqual(second);
    expect(markers[2]).toEqual(neighbor);
    expectClearHitAreas(markers);
  });

  it('keeps the exact preferred positions when there are no collisions', () => {
    const points = [
      { x: -100, y: 20 },
      { x: 10, y: 30 },
    ];
    expect(spaceMarkerPoints(points)).toEqual(points);
    expect(spaceMarkerPoints([])).toEqual([]);
  });

  it('places coincident pins and chain overlaps independently, in a repeatable order', () => {
    const same = { x: -12, y: -0.5 };
    const points = [same, same, same, { x: 30, y: -2 }, { x: 75, y: 0 }];
    const markers = spaceMarkerPoints(points);
    expect(markers[0]).toEqual(same);
    expect(markers).toEqual(spaceMarkerPoints(points));
    expectClearHitAreas(markers);
  });

  it('reserves the expanded fan hub and nearby standalone pins', () => {
    const fixed = [
      { x: 0, y: 0 },
      { x: 56, y: -56 },
    ];
    const preferred = fanOffsets(4);
    const placed = spaceMarkerPoints(preferred, fixed);
    expect(placed).not.toEqual(preferred);
    expectClearHitAreas([...fixed, ...placed]);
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
