import { describe, expect, it } from 'vitest';
import { sharpVariant } from './ImageFrame';

const landscape = { width: 1600, height: 1200 };
const portrait = { width: 1200, height: 1600 };
const card = (width: number, height = width) => ({ width, height });

describe('sharpVariant', () => {
  it('keeps the thumbnail for a one-column card at 360 px (NFR-02.4)', () => {
    expect(sharpVariant('thumb', card(328, 246), landscape, 1)).toBe('thumb');
  });

  it('switches to medium when the card is wider or taller than the thumbnail covers', () => {
    // Square product card: the 300 × 225 thumb would be upscaled 1.46× in height.
    expect(sharpVariant('thumb', card(328), landscape, 1)).toBe('medium');
    expect(sharpVariant('thumb', card(555, 416), landscape, 1)).toBe('medium');
    expect(sharpVariant('thumb', card(328, 246), landscape, 2)).toBe('medium');
  });

  it('accounts for portrait images being narrower than the long edge', () => {
    // Portrait thumb is 225 × 300: a 4:3 card 400 px wide would upscale it 1.8×.
    expect(sharpVariant('thumb', card(400, 300), portrait, 1)).toBe('medium');
  });

  it('takes large only for very wide frames, never below the chosen variant', () => {
    expect(sharpVariant('thumb', card(1000, 750), landscape, 1.25)).toBe('large');
    expect(sharpVariant('medium', card(200, 150), landscape, 1)).toBe('medium');
  });

  it('treats an image without dimensions as square', () => {
    expect(sharpVariant('thumb', card(300), {}, 1)).toBe('thumb');
  });
});
