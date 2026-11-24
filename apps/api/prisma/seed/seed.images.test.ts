import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { env } from '../../src/config/env';
import { prepareDemoImages } from './seed.images';

it('writes 40 originals and their upload variants, with stable paths after rerun', async () => {
  const initialUploadDir = env.UPLOAD_DIR;
  const uploadDir = await mkdtemp(path.join(tmpdir(), 'vcraft-seed-images-'));
  env.UPLOAD_DIR = uploadDir;
  try {
    const images = await prepareDemoImages();
    expect(images).toHaveLength(40);
    expect(new Set(images.map(({ id }) => id)).size).toBe(40);
    for (const { storageKey } of images) {
      const directory = path.join(uploadDir, 'public', storageKey);
      expect((await readdir(directory)).sort()).toEqual([
        'large.webp',
        'medium.webp',
        'thumb.webp',
      ]);
      const original = await sharp(
        await readFile(path.join(uploadDir, 'original', `${storageKey}.png`)),
      ).metadata();
      expect(original.format).toBe('png');
      for (const [name, edge] of [
        ['thumb', 300],
        ['medium', 800],
        ['large', 1600],
      ] as const) {
        const metadata = await sharp(
          await readFile(path.join(directory, `${name}.webp`)),
        ).metadata();
        expect(metadata.format).toBe('webp');
        expect(Math.max(metadata.width, metadata.height)).toBe(edge);
        expect(metadata.exif).toBeUndefined();
      }
    }
    expect(await prepareDemoImages()).toEqual(images);
  } finally {
    env.UPLOAD_DIR = initialUploadDir;
    await rm(uploadDir, { recursive: true, force: true });
  }
}, 30_000);
