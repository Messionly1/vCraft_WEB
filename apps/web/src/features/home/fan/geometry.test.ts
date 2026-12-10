import { describe, expect, it } from 'vitest';
import { CHAPTERS } from './chapters';
import {
  R_INNER,
  R_OUTER,
  SPAN,
  chapterAt,
  openFromDrag,
  panelAngle,
  settleTarget,
  toPolar,
} from './geometry';

describe('fan geometry', () => {
  it('spreads panels symmetrically over the span', () => {
    expect(panelAngle(0, 21)).toBeCloseTo(-SPAN / 2 + SPAN / 42);
    expect(panelAngle(20, 21)).toBeCloseTo(SPAN / 2 - SPAN / 42);
    expect(panelAngle(10, 21)).toBeCloseTo(0);
  });

  it('measures angles from the vertical, clockwise', () => {
    expect(toPolar(0, -100).angle).toBeCloseTo(0);
    expect(toPolar(100, 0).angle).toBeCloseTo(90);
    expect(toPolar(-100, 0).angle).toBeCloseTo(-90);
    expect(toPolar(30, -40).radius).toBeCloseTo(50);
  });

  it('opens relative to where the drag started and stays within 0..1', () => {
    expect(openFromDrag(0, 0, 40)).toBeCloseTo(0.5);
    expect(openFromDrag(0, 0, -40)).toBeCloseTo(0.5);
    expect(openFromDrag(1, 60, 60)).toBe(1);
    expect(openFromDrag(1, 60, 20)).toBeCloseTo(0.5);
    expect(openFromDrag(0.5, 10, 200)).toBe(1);
    expect(openFromDrag(0.2, 50, 0)).toBe(0);
  });

  it('settles in the direction of the drag', () => {
    expect(settleTarget(0, 0.2)).toBe(1);
    expect(settleTarget(1, 0.8)).toBe(0);
    expect(settleTarget(0.5, 0.51)).toBe(1);
    expect(settleTarget(0.5, 0.49)).toBe(0);
  });

  it('finds the chapter under a point of the open leaf', () => {
    const n = CHAPTERS.length;
    const mid = (R_INNER + R_OUTER) / 2;
    expect(chapterAt(-SPAN / 2 + 1, mid, n)).toBe(0);
    expect(chapterAt(0, mid, n)).toBe(Math.floor(n / 2));
    expect(chapterAt(SPAN / 2, mid, n)).toBe(n - 1);
    expect(chapterAt(SPAN / 2 + 5, mid, n)).toBe(-1);
    expect(chapterAt(0, 20, n)).toBe(-1);
    expect(chapterAt(0, R_OUTER + 50, n)).toBe(-1);
  });
});
