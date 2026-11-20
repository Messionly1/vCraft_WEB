// prepareProfileImages: phần xử lý trước transaction (không cần DB). Phần attach trong transaction: media.int.test.ts.
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../../config/env';
import { prepareProfileImages } from './index';

const initialUploadDir = env.UPLOAD_DIR;
let uploadDir: string;
let sourceDir: string;
let jpeg: Buffer;

async function fileOf(name: string, data: Buffer): Promise<Express.Multer.File> {
  const filePath = path.join(sourceDir, `${Math.random().toString(36).slice(2)}-${name}`);
  await writeFile(filePath, data);
  return { originalname: name, path: filePath, size: data.length } as Express.Multer.File;
}

/** Mọi tệp đã ghi trong UPLOAD_DIR (trừ thư mục tmp của Multer) */
async function storedFiles(): Promise<string[]> {
  const entries = await readdir(uploadDir, { recursive: true, withFileTypes: true }).catch(
    () => [],
  );
  return entries
    .filter((entry) => entry.isFile())
    .map((entry) => path.relative(uploadDir, path.join(entry.parentPath, entry.name)))
    .filter((p) => !p.startsWith('tmp'));
}

beforeAll(async () => {
  sourceDir = await mkdtemp(path.join(tmpdir(), 'vcraft-profile-src-'));
  jpeg = await sharp({ create: { width: 1200, height: 800, channels: 3, background: '#8B5A2B' } })
    .jpeg()
    .toBuffer();
});

beforeEach(async () => {
  uploadDir = await mkdtemp(path.join(tmpdir(), 'vcraft-profile-up-'));
  env.UPLOAD_DIR = uploadDir;
});

afterAll(async () => {
  env.UPLOAD_DIR = initialUploadDir;
  await rm(sourceDir, { recursive: true, force: true });
});

describe('prepareProfileImages', () => {
  it('xử lý cả lô thành ảnh kín 3 bản WebP; discard xóa sạch, gọi lại không lỗi', async () => {
    const images = await prepareProfileImages({
      workshopImages: [await fileOf('xuong-1.jpg', jpeg), await fileOf('xuong-2.jpg', jpeg)],
      certificateImages: [await fileOf('chung-nhan.jpg', jpeg)],
    });
    const files = await storedFiles();
    expect(files.filter((f) => f.startsWith('private') && f.endsWith('.webp'))).toHaveLength(9);
    expect(files.some((f) => f.startsWith('public'))).toBe(false); // ảnh hồ sơ luôn kín

    await images.discard();
    await images.discard();
    expect(await storedFiles()).toEqual([]);
  });

  it('nhận cả tệp Multer memoryStorage (buffer, không có path)', async () => {
    const inMemory = {
      originalname: 'xuong.jpg',
      buffer: jpeg,
      size: jpeg.length,
    } as Express.Multer.File;
    const images = await prepareProfileImages({
      workshopImages: [inMemory],
      certificateImages: [],
    });
    expect((await storedFiles()).filter((f) => f.endsWith('.webp'))).toHaveLength(3);
    await images.discard();
  });

  it('một tệp không đạt → dọn cả lô và ném lỗi của tệp đó, có tên tệp', async () => {
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#000' } })
      .gif()
      .toBuffer();
    await expect(
      prepareProfileImages({
        workshopImages: [await fileOf('xuong.jpg', jpeg)],
        certificateImages: [await fileOf('giay-phep.gif', gif)],
      }),
    ).rejects.toMatchObject({
      code: 'ERR-MEDIA-01',
      message: expect.stringContaining('giay-phep.gif'),
    });
    expect(await storedFiles()).toEqual([]);
  });

  it('kiểm số lượng trước khi xử lý: 0 ảnh xưởng → ERR-MEDIA-01, quá 5 → ERR-MEDIA-07', async () => {
    await expect(
      prepareProfileImages({ workshopImages: [], certificateImages: [] }),
    ).rejects.toMatchObject({ code: 'ERR-MEDIA-01' });
    const six = await Promise.all(Array.from({ length: 6 }, (_, i) => fileOf(`x${i}.jpg`, jpeg)));
    await expect(
      prepareProfileImages({ workshopImages: [six[0]!], certificateImages: six }),
    ).rejects.toMatchObject({ code: 'ERR-MEDIA-07' });
    expect(await storedFiles()).toEqual([]);
  });
});
