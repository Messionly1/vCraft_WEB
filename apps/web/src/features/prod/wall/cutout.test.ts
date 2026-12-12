import { describe, expect, it } from 'vitest';
import { cutoutMask, placeCutout } from './cutout';

type Rgb = [number, number, number];

/** W×H picture painted by `paint(x, y)`. */
function picture(width: number, height: number, paint: (x: number, y: number) => Rgb) {
  const data = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < height; y += 1)
    for (let x = 0; x < width; x += 1) {
      const [r, g, b] = paint(x, y);
      data.set([r, g, b, 255], (y * width + x) * 4);
    }
  return data;
}

/** Upper half-disc (the paper) on a short handle, pivot near the bottom. */
function inFan(x: number, y: number, cx: number, cy: number, radius: number) {
  const dx = x - cx;
  const dy = cy - y;
  const paper = dy >= 0 && dx * dx + dy * dy <= radius * radius && dy >= -dx * 0.15;
  const handle = Math.abs(dx) <= 2 && y > cy && y <= cy + 6;
  return paper || handle;
}

const W = 120;
const H = 80;
const RED: Rgb = [200, 30, 30];
const WHITE: Rgb = [250, 250, 248];

describe('cutoutMask', () => {
  it('cuts one fan out of a plain white background', () => {
    const data = picture(W, H, (x, y) => (inFan(x, y, 60, 66, 50) ? RED : WHITE));
    const cut = cutoutMask(data, W, H);
    expect(cut).not.toBeNull();
    expect(cut!.alpha[0]).toBe(0);
    expect(cut!.alpha[40 * W + 60]).toBe(255);
    expect(cut!.box.x).toBeLessThanOrEqual(11);
    expect(cut!.box.x + cut!.box.width).toBeGreaterThanOrEqual(109);
    expect(cut!.box.y + cut!.box.height).toBeGreaterThanOrEqual(72);
  });

  it('drops a logo that is not attached to the fan', () => {
    const data = picture(W, H, (x, y) =>
      inFan(x, y, 60, 60, 44) || (x >= 2 && x <= 8 && y >= 2 && y <= 8) ? RED : WHITE,
    );
    const cut = cutoutMask(data, W, H);
    expect(cut).not.toBeNull();
    expect(cut!.alpha[5 * W + 5]).toBe(0);
  });

  it('keeps pale paint on the paper next to a pale wall (convex leaf)', () => {
    const wall: Rgb = [215, 215, 212];
    const pale: Rgb = [232, 232, 228];
    const data = picture(W, H, (x, y) => {
      if (!inFan(x, y, 60, 66, 50)) return wall;
      return y < 40 && x < 45 ? pale : RED;
    });
    const cut = cutoutMask(data, W, H);
    expect(cut).not.toBeNull();
    // Pale paint on the paper, eaten by the wall fill, is put back by the convex fill.
    expect(cut!.alpha[30 * W + 40]).toBe(255);
    expect(cut!.alpha[36 * W + 30]).toBe(255);
  });

  it('cuts a fan out of a dark printed cloth too', () => {
    const cloth = picture(W, H, (x, y) =>
      inFan(x, y, 60, 66, 50) ? WHITE : (x + y) % 6 < 3 ? [90, 20, 25] : [30, 10, 12],
    );
    const cut = cutoutMask(cloth, W, H);
    expect(cut).not.toBeNull();
    expect(cut!.alpha[2 * W + 2]).toBe(0);
    expect(cut!.alpha[40 * W + 60]).toBe(255);
  });

  it('ignores black video bars', () => {
    const dark: Rgb = [20, 20, 20];
    const data = picture(W, H + 16, (x, y) =>
      y < 8 || y >= H + 8 ? [0, 0, 0] : inFan(x, y - 8, 60, 66, 50) ? dark : WHITE,
    );
    const cut = cutoutMask(data, W, H + 16);
    expect(cut).not.toBeNull();
    // The black fan is kept although it is as dark as the bars.
    expect(cut!.alpha[(40 + 8) * W + 60]).toBe(255);
    expect(cut!.alpha[2 * W + 60]).toBe(0);
  });

  it('leaves scenes alone: busy background', () => {
    const busy = picture(W, H, (x, y) => [(x * 37) % 255, (y * 53) % 255, ((x + y) * 19) % 255]);
    expect(cutoutMask(busy, W, H)).toBeNull();
  });

  it('leaves a close-up alone: the fan fills the photo', () => {
    const data = picture(W, H, (x, y) =>
      x < 2 || y < 2 || x >= W - 2 || y >= H - 2 ? WHITE : RED,
    );
    expect(cutoutMask(data, W, H)).toBeNull();
  });
});

describe('placeCutout', () => {
  it('fits a wide fan to the leaf width, standing on the bottom edge', () => {
    // 300×200 photo, fan box 200×100 at (50, 60): wider than 3:2, so it takes the full width.
    const p = placeCutout(
      { width: 300, height: 200 },
      { x: 50, y: 60, width: 200, height: 100 },
      1.5,
    );
    expect(p.width).toBeCloseTo(1.5);
    expect(p.left).toBeCloseTo(-0.25);
    // Fan bottom at 160 px × 1.5/300 = 0.8 + top = leaf height 2/3.
    expect(p.top + 0.8).toBeCloseTo(2 / 3);
    expect(p.tie).toBeCloseTo(0.25);
  });

  it('fits a tall fan to the leaf height', () => {
    const p = placeCutout(
      { width: 300, height: 300 },
      { x: 100, y: 0, width: 100, height: 300 },
      1.5,
    );
    expect(p.width).toBeCloseTo(2 / 3);
    expect(p.top).toBeCloseTo(0);
    expect(p.tie).toBeCloseTo(0);
  });
});
