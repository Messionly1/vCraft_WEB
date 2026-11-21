// prepareProfileImages: phần xử lý trước transaction (không cần DB). Phần attach trong transaction: media.int.test.ts.
import { mkdtemp, readdir, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import sharp from 'sharp';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env';
import { prepareProfileImages } from './index';
import * as storage from './media.storage';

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

afterEach(() => rm(uploadDir, { recursive: true, force: true }));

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

  it('logs every rejected removal with its storage key and reason', async () => {
    const images = await prepareProfileImages({
      workshopImages: [await fileOf('xuong-1.jpg', jpeg), await fileOf('xuong-2.jpg', jpeg)],
      certificateImages: [],
    });
    const firstReason = new Error('first removal failed');
    const secondReason = new Error('second removal failed');
    const remove = vi
      .spyOn(storage, 'removeAssetFiles')
      .mockRejectedValueOnce(firstReason)
      .mockRejectedValueOnce(secondReason);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await images.discard();
      expect(remove).toHaveBeenCalledTimes(2);
      expect(warn.mock.calls).toEqual([
        ['[media] profile image cleanup failed', remove.mock.calls[0]![0], firstReason],
        ['[media] profile image cleanup failed', remove.mock.calls[1]![0], secondReason],
      ]);
    } finally {
      warn.mockRestore();
      remove.mockRestore();
    }
  });

  it('cleans up the batch and reports every failed file in its form field', async () => {
    const gif = await sharp({ create: { width: 10, height: 10, channels: 3, background: '#000' } })
      .gif()
      .toBuffer();
    const formatMessage = 'Tệp xuong.gif không đúng định dạng. Chỉ nhận JPG, PNG, WebP.';
    await expect(
      prepareProfileImages({
        workshopImages: [await fileOf('xuong.jpg', jpeg), await fileOf('xuong.gif', gif)],
        certificateImages: [await fileOf('giay-phep.jpg', Buffer.from('invalid image'))],
      }),
    ).rejects.toMatchObject({
      code: 'ERR-MEDIA-01',
      message: formatMessage,
      details: {
        fields: [
          {
            fileName: 'xuong.gif',
            code: 'ERR-MEDIA-01',
            message: formatMessage,
            field: 'workshopImages',
          },
          {
            fileName: 'giay-phep.jpg',
            code: 'ERR-MEDIA-05',
            message: 'Tệp giay-phep.jpg bị hỏng hoặc quá lớn để xử lý.',
            field: 'certificateImages',
          },
        ],
      },
    });
    expect(await storedFiles()).toEqual([]);
  });

  it('checks image counts before processing; an empty list is left to ADM (ERR-ADM-05)', async () => {
    const empty = await prepareProfileImages({ workshopImages: [], certificateImages: [] });
    await empty.discard();
    const six = await Promise.all(Array.from({ length: 6 }, (_, i) => fileOf(`x${i}.jpg`, jpeg)));
    await expect(
      prepareProfileImages({ workshopImages: [six[0]!], certificateImages: six }),
    ).rejects.toMatchObject({ code: 'ERR-MEDIA-07' });
    expect(await storedFiles()).toEqual([]);
  });
});
