import { mkdtemp, readFile, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import {
  HEAVY_IMAGE_PIXELS,
  inspectFile,
  makeVariants,
  runPool,
  withImageGate,
} from './media.processing';

let directory: string;

beforeAll(async () => {
  directory = await mkdtemp(path.join(tmpdir(), 'vcraft-media-processing-'));
});

afterAll(async () => {
  if (directory) await rm(directory, { recursive: true, force: true });
});

function picture(width: number, height: number) {
  return sharp({ create: { width, height, channels: 3, background: '#8B5A2B' } });
}

describe('media processing', () => {
  it.each([
    [2000, 1000, [300, 800, 1600]],
    [200, 100, [200, 200, 200]],
  ] as const)('resizes a %i × %i image without enlargement', async (width, height, edges) => {
    const output = await mkdtemp(path.join(directory, 'resize-'));
    const source = path.join(output, 'source.jpg');
    await picture(width, height).jpeg().toFile(source);
    await expect(makeVariants(source, output)).resolves.toEqual({
      width: edges[2],
      height: edges[2] / 2,
    });
    for (const [index, variant] of ['thumb', 'medium', 'large'].entries()) {
      const edge = edges[index]!;
      const data = await readFile(path.join(output, `${variant}.webp`));
      expect(await sharp(data).metadata()).toMatchObject({
        format: 'webp',
        width: edge,
        height: edge / 2,
      });
    }
  });

  it('rejects a GIF with a JPEG extension', async () => {
    const source = path.join(directory, 'mislabelled.jpg');
    const data = await picture(10, 10).gif().toBuffer();
    await writeFile(source, data);
    await expect(inspectFile(source, data.length, 'PRODUCT')).resolves.toEqual({
      ok: false,
      code: 'ERR-MEDIA-01',
    });
  });

  it('rejects unreadable contents', async () => {
    const source = path.join(directory, 'broken.jpg');
    const data = Buffer.from('not an image');
    await writeFile(source, data);
    await expect(inspectFile(source, data.length, 'PRODUCT')).resolves.toEqual({
      ok: false,
      code: 'ERR-MEDIA-05',
    });
  });

  it('accepts PDF by signature only in the RFQ attachment context', async () => {
    const source = path.join(directory, 'attachment.bin');
    const data = Buffer.from('%PDF-1.4\n...');
    await writeFile(source, data);
    await expect(inspectFile(source, data.length, 'PRODUCT')).resolves.toEqual({
      ok: false,
      code: 'ERR-MEDIA-09',
    });
    await expect(inspectFile(source, data.length, 'RFQ_ATTACHMENT')).resolves.toMatchObject({
      ok: true,
      kind: 'PDF',
      mime: 'application/pdf',
    });
  });

  it('checks file size before reading the file', async () => {
    await expect(inspectFile('missing.jpg', 10 * 1024 * 1024 + 1, 'PRODUCT')).resolves.toEqual({
      ok: false,
      code: 'ERR-MEDIA-02',
    });
  });

  it('rejects images with an edge over 12000 pixels', async () => {
    const source = path.join(directory, 'wide.jpg');
    const info = await picture(12001, 4).jpeg().toFile(source);
    await expect(inspectFile(source, info.size, 'PRODUCT')).resolves.toEqual({
      ok: false,
      code: 'ERR-MEDIA-05',
    });
  });

  it('runs no more than three files at a time and preserves input order', async () => {
    let active = 0;
    let peak = 0;
    const results = await runPool([40, 10, 30, 15, 5], 3, async (delay) => {
      peak = Math.max(peak, ++active);
      await new Promise((resolve) => setTimeout(resolve, delay));
      active--;
      return delay;
    });
    expect(peak).toBe(3);
    expect(results).toEqual([40, 10, 30, 15, 5]);
  });
});

describe('withImageGate', () => {
  const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

  async function peakConcurrency(pixels: number, count: number) {
    let active = 0;
    let peak = 0;
    await Promise.all(
      Array.from({ length: count }, () =>
        withImageGate(pixels, async () => {
          active++;
          peak = Math.max(peak, active);
          await sleep(15);
          active--;
        }),
      ),
    );
    return peak;
  }

  it('ảnh rất lớn chạy lần lượt, ảnh thường chạy song song', async () => {
    expect(await peakConcurrency(HEAVY_IMAGE_PIXELS + 1, 3)).toBe(1);
    expect(await peakConcurrency(HEAVY_IMAGE_PIXELS, 3)).toBe(3);
  });

  it('một ảnh lớn lỗi không làm kẹt hàng chờ', async () => {
    const heavy = HEAVY_IMAGE_PIXELS + 1;
    await expect(withImageGate(heavy, () => Promise.reject(new Error('boom')))).rejects.toThrow(
      'boom',
    );
    await expect(withImageGate(heavy, async () => 'ok')).resolves.toBe('ok');
  });
});
