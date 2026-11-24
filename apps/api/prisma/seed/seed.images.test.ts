import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { env } from '../../src/config/env';
import { IMAGE_POOLS } from './seed.data';
import { prepareDemoImages } from './seed.images';

const total = Object.values(IMAGE_POOLS).reduce((sum, count) => sum + count, 0);

it('writes one original per pool slot and its upload variants, with stable paths after rerun', async () => {
  const initialUploadDir = env.UPLOAD_DIR;
  const uploadDir = await mkdtemp(path.join(tmpdir(), 'vcraft-seed-images-'));
  env.UPLOAD_DIR = uploadDir;
  try {
    const images = await prepareDemoImages();
    expect(images).toHaveLength(total);
    expect(new Set(images.map(({ id }) => id)).size).toBe(total);
    for (const { storageKey, mimeType } of images) {
      const ext = mimeType === 'image/jpeg' ? 'jpg' : 'png';
      const directory = path.join(uploadDir, 'public', storageKey);
      expect((await readdir(directory)).sort()).toEqual([
        'large.webp',
        'medium.webp',
        'thumb.webp',
      ]);
      const original = await sharp(
        await readFile(path.join(uploadDir, 'original', `${storageKey}.${ext}`)),
      ).metadata();
      expect(original.format).toBe(ext === 'jpg' ? 'jpeg' : 'png');
      for (const [name, edge] of [
        ['thumb', 300],
        ['medium', 800],
        ['large', 1600],
      ] as const) {
        const metadata = await sharp(
          await readFile(path.join(directory, `${name}.webp`)),
        ).metadata();
        expect(metadata.format).toBe('webp');
        // Ảnh thật nhỏ hơn 1600px không bị phóng to.
        const sourceEdge = Math.max(original.width, original.height);
        expect(Math.max(metadata.width, metadata.height)).toBe(Math.min(edge, sourceEdge));
        expect(metadata.exif).toBeUndefined();
      }
    }
    expect(await prepareDemoImages()).toEqual(images);
  } finally {
    env.UPLOAD_DIR = initialUploadDir;
    await rm(uploadDir, { recursive: true, force: true });
  }
}, 30_000);
