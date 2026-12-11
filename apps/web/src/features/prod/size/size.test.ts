import { describe, expect, it } from 'vitest';
import { loupeBackground, loupeWorthIt, loupeZoom } from '../../../shared/ui/loupeMath';
import { parseLengthCm, withSizeSentence } from './size';

describe('size', () => {
  it('parses the length from free text', () => {
    expect(parseLengthCm('Dài 21 cm khi gấp')).toBe(21);
    expect(parseLengthCm('245 mm')).toBe(24.5);
    expect(parseLengthCm('21,5cm')).toBe(21.5);
    expect(parseLengthCm('Khổ rộng khoảng 1 m')).toBe(100);
    expect(parseLengthCm('1,2 mét')).toBe(120);
    expect(parseLengthCm('3 màu')).toBeNull();
    expect(parseLengthCm('Cỡ lớn')).toBeNull();
    expect(parseLengthCm('2 cm')).toBeNull();
  });

  it('writes one size line into the description and replaces it later', () => {
    const once = withSizeSentence('Cần quạt giấy dó.', 30);
    expect(once).toBe('Cần quạt giấy dó.\nKích thước mong muốn: dài khoảng 30 cm khi gấp.');
    expect(withSizeSentence(once, 42)).toBe(
      'Cần quạt giấy dó.\nKích thước mong muốn: dài khoảng 42 cm khi gấp.',
    );
    expect(withSizeSentence('', 20)).toBe('Kích thước mong muốn: dài khoảng 20 cm khi gấp.');
  });
});

describe('loupe', () => {
  it('zooms between 1.6× and 3×, never past the large variant', () => {
    expect(loupeZoom(800, 640)).toBe(1.6);
    expect(loupeZoom(400, 4000)).toBe(3);
    expect(loupeZoom(800, 2000)).toBe(2);
  });

  it('stays off when the file has no more detail than the frame shows', () => {
    // An 882 px photo in an 810 px frame: nothing to reveal.
    expect(loupeWorthIt(810, 608, 882, 562)).toBe(false);
    expect(loupeWorthIt(810, 608, 1600, 1200)).toBe(true);
    expect(loupeWorthIt(810, 608)).toBe(true);
  });

  it('centres the lens on the pointer for an object-cover image', () => {
    // 4:3 frame showing a 1:1 image: cover crops top and bottom.
    const bg = loupeBackground({
      frameW: 400,
      frameH: 300,
      imageW: 1000,
      imageH: 1000,
      x: 200,
      y: 150,
      zoom: 2,
      lens: 100,
    });
    expect(bg.width).toBe(800);
    expect(bg.height).toBe(800);
    // Point (200, 150) of the frame is the image centre (400, 400) at 2×.
    expect(bg.left).toBe(50 - 400);
    expect(bg.top).toBe(50 - 400);
  });
});
