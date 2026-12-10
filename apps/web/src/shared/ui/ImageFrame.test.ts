import { describe, expect, it } from 'vitest';
import { coverWidth, sharpVariant } from './ImageFrame';

const landscape = { width: 1600, height: 1200 };
const portrait = { width: 1200, height: 1600 };
const card = (width: number, height = width) => ({ width, height });

describe('sharpVariant', () => {
  it('caps the pixel ratio so DPR 3 phones do not load the large variant (NFR-02.4)', () => {
    // iPhone, one-column card about 358 px: 358 × 3 would exceed medium and pull 1.600 px.
    expect(sharpVariant('thumb', card(358), landscape, 3)).toBe('medium');
    expect(sharpVariant('thumb', card(358, 268), landscape, 3)).toBe('medium');
  });

  it('keeps the thumbnail while it covers the card (NFR-02.4)', () => {
    expect(sharpVariant('thumb', card(296, 222), landscape, 1)).toBe('thumb');
  });

  it('never upscales, not even slightly', () => {
    // 328 × 246 card at 360 px: the 300 × 225 thumb would be stretched 1.09×.
    expect(sharpVariant('thumb', card(328, 246), landscape, 1)).toBe('medium');
    // Showroom square tile 229 px: a 3:2 thumb is only 200 px tall.
    expect(sharpVariant('thumb', card(229), { width: 1600, height: 1067 }, 1)).toBe('medium');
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

  it('asks for a wider image when object-cover crops the sides', () => {
    // 16:9 photo in a 648 × 486 (4:3) frame needs 864 px of width.
    expect(coverWidth(card(648, 486), { width: 1600, height: 900 })).toBe(864);
    // Portrait photo in the same frame: the width is the limit.
    expect(coverWidth(card(648, 486), portrait)).toBe(648);
  });

  it('treats an image without dimensions as square', () => {
    expect(sharpVariant('thumb', card(300), {}, 1)).toBe('thumb');
  });
});
