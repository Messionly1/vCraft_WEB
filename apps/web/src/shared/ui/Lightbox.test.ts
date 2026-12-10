import { describe, expect, it } from 'vitest';
import { lightboxSrcSet, wrapIndex } from './Lightbox';

describe('wrapIndex', () => {
  it('wraps past either end', () => {
    expect(wrapIndex(3, 3)).toBe(0);
    expect(wrapIndex(-1, 3)).toBe(2);
    expect(wrapIndex(1, 3)).toBe(1);
  });
});

describe('lightboxSrcSet', () => {
  const urls = { thumb: 't', medium: 'm', large: 'l' };
  it('declares the real width of each variant', () => {
    const landscape = { width: 3000, height: 2000, urls } as never;
    expect(lightboxSrcSet(landscape)).toBe('m 800w, l 1600w');
    // A portrait photo's variants are capped on the long (vertical) edge, so they are narrower.
    const portrait = { width: 2000, height: 3000, urls } as never;
    expect(lightboxSrcSet(portrait)).toBe('m 533w, l 1067w');
  });
});
