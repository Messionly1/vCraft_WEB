import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import type { MediaContext } from '@prisma/client';
import sharp from 'sharp';
import type { ImageExtension } from './media.storage';

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const MAX_IMAGE_EDGE = 12_000;
const IMAGE_TIMEOUT_MS = 10_000;
const PDF_SIGNATURE = Buffer.from('%PDF-');
const IMAGE_EXTENSIONS = { jpeg: 'jpg', png: 'png', webp: 'webp' } as const;
const VARIANTS = [
  { name: 'thumb', edge: 300, quality: 78 },
  { name: 'medium', edge: 800, quality: 80 },
  { name: 'large', edge: 1600, quality: 80 },
] as const;

type ImageFormat = keyof typeof IMAGE_EXTENSIONS;
type Inspection =
  | { ok: true; kind: 'PDF'; format: 'pdf'; mime: 'application/pdf' }
  | { ok: true; kind: 'IMAGE'; format: ImageFormat; mime: string; ext: ImageExtension }
  | { ok: false; code: 'ERR-MEDIA-01' | 'ERR-MEDIA-02' | 'ERR-MEDIA-05' | 'ERR-MEDIA-09' };

function isImageFormat(format: string): format is ImageFormat {
  return Object.hasOwn(IMAGE_EXTENSIONS, format);
}

export async function inspectFile(
  srcPath: string,
  size: number,
  context: MediaContext,
): Promise<Inspection> {
  if (size > MAX_FILE_SIZE) return { ok: false, code: 'ERR-MEDIA-02' };

  // Đọc buffer để libvips không giữ khóa tệp tạm trên Windows.
  const source = await readFile(srcPath);
  if (source.subarray(0, PDF_SIGNATURE.length).equals(PDF_SIGNATURE)) {
    return context === 'RFQ_ATTACHMENT'
      ? { ok: true, kind: 'PDF', format: 'pdf', mime: 'application/pdf' }
      : { ok: false, code: 'ERR-MEDIA-09' };
  }

  try {
    const { format, width, height } = await sharp(source, { limitInputPixels: false }).metadata();
    if (!format) return { ok: false, code: 'ERR-MEDIA-05' };
    if (!isImageFormat(format)) return { ok: false, code: 'ERR-MEDIA-01' };
    if (!width || !height || Math.max(width, height) > MAX_IMAGE_EDGE) {
      return { ok: false, code: 'ERR-MEDIA-05' };
    }
    return {
      ok: true,
      kind: 'IMAGE',
      format,
      mime: `image/${format}`,
      ext: IMAGE_EXTENSIONS[format],
    };
  } catch {
    return { ok: false, code: 'ERR-MEDIA-05' };
  }
}

export async function makeVariants(srcPath: string, outDir: string) {
  const deadline = performance.now() + IMAGE_TIMEOUT_MS;
  const source = await readFile(srcPath);
  let dimensions = { width: 0, height: 0 };
  for (const { name, edge, quality } of VARIANTS) {
    const remaining = deadline - performance.now();
    if (remaining <= 0) throw new Error('Image processing timed out');

    // Chỉ Sharp xử lý trong race. Không có thao tác ghi đĩa nào chạy muộn sau timeout.
    const operation = sharp(source)
      .rotate()
      .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true })
      .webp({ quality })
      .timeout({ seconds: Math.ceil(remaining / 1000) })
      .toBuffer({ resolveWithObject: true });
    let timer: ReturnType<typeof setTimeout> | undefined;
    try {
      const { data, info } = await Promise.race([
        operation,
        new Promise<never>((_, reject) => {
          timer = setTimeout(() => reject(new Error('Image processing timed out')), remaining);
        }),
      ]);
      await writeFile(path.join(outDir, `${name}.webp`), data);
      dimensions = { width: info.width, height: info.height };
    } finally {
      clearTimeout(timer);
    }
  }
  if (performance.now() > deadline) throw new Error('Image processing timed out');
  return dimensions;
}

export async function runPool<T, R>(
  items: T[],
  concurrency: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  const entries = items.entries();
  async function worker() {
    for (const [index, item] of entries) results[index] = await fn(item);
  }
  // Chờ các worker hiện tại hoàn tất kể cả khi một worker lỗi, trước khi caller dọn tệp tạm.
  const workers = await Promise.allSettled(
    Array.from({ length: Math.min(concurrency, items.length) }, () => worker()),
  );
  const failure = workers.find((result) => result.status === 'rejected');
  if (failure) throw failure.reason;
  return results;
}
