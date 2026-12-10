import { describe, expect, it } from 'vitest';
import { DEFAULT_DESIGN } from './design';
import { brushWidth, craftHours, formatHours, onLeaf, totalHours } from './craft';

describe('craftHours', () => {
  it('adds the rim words and the hand strokes only when present', () => {
    const plain = craftHours(DEFAULT_DESIGN, false);
    const full = craftHours({ ...DEFAULT_DESIGN, text: 'An Phát' }, true);
    expect(full.length).toBe(plain.length + 2);
    expect(totalHours(full)).toBeCloseTo(totalHours(plain) + 1.5);
  });

  it('takes longer on silk than on dó paper', () => {
    const paper = totalHours(craftHours({ ...DEFAULT_DESIGN, paper: 'do-nga' }, false));
    const silk = totalHours(craftHours({ ...DEFAULT_DESIGN, paper: 'lua-do' }, false));
    expect(silk).toBeGreaterThan(paper);
  });

  it('formats hours with a decimal comma', () => {
    expect(formatHours(5.75)).toBe('5,75');
    expect(formatHours(4)).toBe('4');
  });
});

describe('brush', () => {
  it('only inks the paper band of the leaf', () => {
    expect(onLeaf(0.5, 0.2)).toBe(true); // r = 0.8, straight up
    expect(onLeaf(0.5, 0.9)).toBe(false); // r = 0.1, on the bare ribs
    expect(onLeaf(0.02, 0.1)).toBe(false); // past the rim
  });

  it('thins the tip when the hand moves fast', () => {
    expect(brushWidth(0.02, 2)).toBeLessThan(brushWidth(0.02, 0));
    const eased = brushWidth(0.02, 2, 0.03);
    expect(eased).toBeLessThan(0.03);
    expect(eased).toBeGreaterThan(brushWidth(0.02, 2));
  });
});
