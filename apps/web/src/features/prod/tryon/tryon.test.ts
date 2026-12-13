import { describe, expect, it } from 'vitest';
import {
  arrangeArc,
  arrangeRow,
  bringToFront,
  clampPlaced,
  cycleSamples,
  placedBox,
} from './tryon';

const item = (key: string) => ({ key, sampleId: 's', x: 0.5, y: 0.5, w: 0.2, rot: 0 });

describe('clampPlaced', () => {
  it('keeps the fan on stage and its size in bounds', () => {
    expect(clampPlaced({ ...item('a'), x: -1, y: 2, w: 3, rot: 400 })).toEqual({
      key: 'a',
      sampleId: 's',
      x: 0,
      y: 1,
      w: 0.8,
      rot: 180,
    });
    expect(clampPlaced({ ...item('a'), w: 0 }).w).toBe(0.05);
  });
});

describe('arrangeRow', () => {
  it('spreads copies evenly round the centre', () => {
    const row = arrangeRow(4, 0.5, 0.4, 0.8);
    expect(row.map((r) => r.x)).toEqual([0.2, 0.4, 0.6, 0.8]);
    expect(new Set(row.map((r) => r.y))).toEqual(new Set([0.4]));
    expect(row[0]?.w).toBeCloseTo(0.184, 3);
  });
});

describe('arrangeArc', () => {
  it('turns the copies outwards and mirrors them about the centre', () => {
    const arc = arrangeArc(5, 0.5, 0.8, 1.6);
    expect(arc.map((a) => a.rot)).toEqual([-70, -35, 0, 35, 70]);
    expect(arc[0]!.x + arc[4]!.x).toBeCloseTo(1, 3);
    expect(arc[2]!.y).toBeLessThan(arc[0]!.y);
  });

  it('puts a single copy straight above the centre', () => {
    expect(arrangeArc(1, 0.5, 0.8, 1.6)[0]).toMatchObject({ x: 0.5, rot: 0 });
  });
});

describe('placedBox', () => {
  it('sizes the fan from the stage width and the photo ratio', () => {
    expect(placedBox({ ...item('a'), w: 0.25 }, 2, 800, 500)).toEqual({
      cx: 400,
      cy: 250,
      width: 200,
      height: 100,
    });
  });
});

describe('bringToFront', () => {
  it('moves one fan to the end of the drawing order', () => {
    const order = bringToFront([item('a'), item('b'), item('c')], 'a').map((i) => i.key);
    expect(order).toEqual(['b', 'c', 'a']);
  });
});

describe('cycleSamples', () => {
  it('starts with the chosen sample and alternates the rest', () => {
    expect(cycleSamples(['a', 'b', 'c'], 'b', 5)).toEqual(['b', 'c', 'a', 'b', 'c']);
    expect(cycleSamples(['a', 'a', 'b'], null, 3)).toEqual(['a', 'b', 'a']);
    expect(cycleSamples([], 'a', 3)).toEqual([]);
  });
});
