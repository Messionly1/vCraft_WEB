import { describe, expect, it } from 'vitest';
import { colourKey, sortByColour, swatchFromPixels, type Swatch } from './swatch';

function pixels(...colours: Array<[number, number, number, number?]>) {
  return colours.flatMap(([r, g, b, a = 255]) => [r, g, b, a]);
}
const repeat = (colour: [number, number, number], n: number) =>
  Array.from({ length: n }, () => colour);

describe('swatchFromPixels', () => {
  it('finds the main hue of a red fan on cream paper', () => {
    const data = pixels(...repeat([190, 30, 30], 40), ...repeat([245, 238, 220], 60));
    const swatch = swatchFromPixels(data);
    expect(swatch.hue).not.toBeNull();
    expect(swatch.hue! < 15 || swatch.hue! > 345).toBe(true);
  });

  it('calls a grey or near-white photo neutral', () => {
    expect(swatchFromPixels(pixels(...repeat([128, 128, 128], 50))).hue).toBeNull();
    expect(swatchFromPixels(pixels(...repeat([250, 250, 250], 50))).hue).toBeNull();
  });

  it('ignores transparent pixels', () => {
    const data = pixels(
      ...repeat([20, 60, 200], 10),
      ...Array.from({ length: 90 }, () => [255, 0, 0, 0] as [number, number, number, number]),
    );
    const swatch = swatchFromPixels(data);
    expect(swatch.hue).toBeGreaterThan(200);
    expect(swatch.hue).toBeLessThan(250);
  });

  it('survives an empty image', () => {
    expect(swatchFromPixels([]).hue).toBeNull();
  });
});

describe('sortByColour', () => {
  const s = (hue: number | null, light = 0.5): Swatch => ({ hue, light, css: '' });
  it('runs red → yellow → green → blue, then neutrals light → dark, then unknown', () => {
    const items = [
      { id: 'blue', sw: s(220) },
      { id: 'dark', sw: s(null, 0.2) },
      { id: 'none', sw: null },
      { id: 'yellow', sw: s(50) },
      { id: 'crimson', sw: s(350) },
      { id: 'paper', sw: s(null, 0.9) },
      { id: 'green', sw: s(120) },
    ];
    expect(sortByColour(items, (i) => i.sw).map((i) => i.id)).toEqual([
      'crimson',
      'yellow',
      'green',
      'blue',
      'paper',
      'dark',
      'none',
    ]);
  });

  it('keeps the original order for equal keys', () => {
    const items = [1, 2, 3].map((id) => ({ id, sw: s(100) }));
    expect(sortByColour(items, (i) => i.sw).map((i) => i.id)).toEqual([1, 2, 3]);
    expect(colourKey(undefined)).toBeGreaterThan(colourKey(s(null, 0)));
  });
});
