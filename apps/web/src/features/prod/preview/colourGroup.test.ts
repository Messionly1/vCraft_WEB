import { describe, expect, it } from 'vitest';
import { colourGroup } from './colourGroup';

const swatch = (hue: number | null) => ({ hue, light: 0.5, css: '' });

describe('colour group', () => {
  it('names the group of a photo on the colour-sorted wall', () => {
    expect(colourGroup(swatch(5))).toBe('đỏ son');
    expect(colourGroup(swatch(350))).toBe('đỏ son');
    expect(colourGroup(swatch(55))).toBe('vàng nghệ');
    expect(colourGroup(swatch(215))).toBe('xanh chàm');
    expect(colourGroup(swatch(null))).toMatch(/mộc/u);
    expect(colourGroup(null)).toBeUndefined();
  });
});
