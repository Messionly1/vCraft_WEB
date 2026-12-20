import { describe, expect, it } from 'vitest';
import {
  FAN_VIEW,
  HANG_POINT,
  LEAF_BOX,
  RIBS,
  RIB_COUNT,
  RIVET,
  TASSEL,
  coverRect,
} from './fanArt';

describe('fan art geometry', () => {
  it('has two guard sticks that cross below the rivet (the tail)', () => {
    const guards = RIBS.filter((rib) => rib.guard);
    expect(RIBS).toHaveLength(RIB_COUNT);
    expect(guards).toHaveLength(2);
    for (const guard of guards) expect(guard.from.y).toBeGreaterThan(RIVET.y);
  });

  it('keeps every part inside the view box', () => {
    const points = RIBS.flatMap((rib) => [rib.from, rib.to]);
    for (const p of points) {
      expect(p.x).toBeGreaterThanOrEqual(0);
      expect(p.x).toBeLessThanOrEqual(FAN_VIEW.w);
      expect(p.y).toBeGreaterThanOrEqual(0);
      expect(p.y).toBeLessThanOrEqual(FAN_VIEW.h);
    }
    expect(TASSEL.end).toBeLessThanOrEqual(FAN_VIEW.h);
    expect(LEAF_BOX.y + LEAF_BOX.h).toBeLessThan(RIVET.y);
    expect(HANG_POINT).toEqual({ x: RIVET.x, y: LEAF_BOX.y });
  });

  it('covers the leaf with the middle of a photo', () => {
    expect(coverRect(300, 200, { w: 150, h: 50 })).toEqual({ sx: 0, sy: 50, sw: 300, sh: 100 });
  });
});
