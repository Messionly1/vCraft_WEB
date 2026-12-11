import { describe, expect, it } from 'vitest';
import { workshopPalette } from './workshopPalette';

const s = (hue: number | null, css: string) => ({ hue, light: 0.5, css });

describe('workshop palette', () => {
  it('takes the accent from the most common hue family, ignoring neutral photos', () => {
    const palette = workshopPalette([
      s(null, 'beige'),
      s(null, 'brown'),
      s(null, 'white'),
      s(210, 'indigo'),
      s(355, 'red-a'),
      s(5, 'red-b'),
      null,
    ]);
    expect(palette.accent).toBe('red-a');
    expect(palette.chips[0]).toBe('red-a');
    expect(palette.chips).toContain('indigo');
    expect(palette.chips.at(-1)).toBe('beige');
  });

  it('has no accent when every photo is neutral, and caps the chips', () => {
    expect(workshopPalette([s(null, 'a'), null]).accent).toBeNull();
    const many = Array.from({ length: 12 }, (_, i) => s(i * 30, `c${i}`));
    expect(workshopPalette(many, 4).chips).toHaveLength(4);
    expect(workshopPalette([]).chips).toEqual([]);
  });
});
