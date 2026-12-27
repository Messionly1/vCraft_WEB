import { mkdtemp, readdir, readFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { expect, it } from 'vitest';
import { env } from '../../src/config/env';
import { newsImages } from './news.data';
import { IMAGE_POOLS, workshopImageId } from './seed.data';
import { prepareDemoImages } from './seed.images';
import { workshopImages } from './seed.workshops';

const workshopFiles = new Set([...workshopImages().map(({ file }) => file), ...newsImages()]);
const total =
  Object.values(IMAGE_POOLS).reduce((sum, count) => sum + count, 0) + workshopFiles.size;

it('writes pool and workshop originals with upload variants and stable paths after rerun', async () => {
  const initialUploadDir = env.UPLOAD_DIR;
  const uploadDir = await mkdtemp(path.join(tmpdir(), 'vcraft-seed-images-'));
  env.UPLOAD_DIR = uploadDir;
  try {
    const images = await prepareDemoImages();
    expect(images).toHaveLength(total);
    expect(new Set(images.map(({ id }) => id)).size).toBe(total);
    const imageIds = new Set(images.map(({ id }) => id));
    for (const file of workshopFiles) {
      expect(imageIds.has(workshopImageId(file))).toBe(true);
    }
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
  // ~280 ảnh × ~1,2 s CPU, 3 luồng: khoảng 2 phút khi máy đang bận, nên hạn 120 s bị chạm.
}, 300_000);
