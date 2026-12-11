import { describe, expect, it } from 'vitest';
import { clearedShare, gustRadius, gustStrength, sketch } from './windPaper';

describe('wind paper', () => {
  it('ignores slow moves and caps strong gusts', () => {
    expect(gustStrength(0.2)).toBe(0);
    expect(gustStrength(10)).toBe(1);
    expect(gustRadius(1)).toBeGreaterThan(gustRadius(0));
  });

  it('measures how much of the paper is gone', () => {
    const data = new Uint8ClampedArray(4 * 100).fill(255);
    expect(clearedShare(data, 1)).toBe(0);
    for (let i = 3; i < 200; i += 4) data[i] = 0;
    expect(clearedShare(data, 1)).toBe(0.5);
  });

  it('inks the edges darker than flat areas', () => {
    const w = 8;
    const h = 4;
    const data = new Uint8ClampedArray(w * h * 4);
    // Left half black, right half white: one vertical edge in the middle.
    for (let i = 0; i < w * h; i++) data.fill(i % w < w / 2 ? 0 : 255, i * 4, i * 4 + 4);
    sketch(data, w, h);
    const red = (x: number, y: number) => data[(y * w + x) * 4]!;
    expect(red(4, 1)).toBeLessThan(red(6, 1));
    expect(data[3]).toBe(255);
  });
});
