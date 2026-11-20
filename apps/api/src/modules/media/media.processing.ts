import { readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { performance } from 'node:perf_hooks';
import type { MediaContext } from '@prisma/client';
import sharp from 'sharp';
import type { ImageExtension } from './media.storage';

export const MAX_FILE_SIZE = 10 * 1024 * 1024;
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
  | {
      ok: true;
      kind: 'IMAGE';
      format: ImageFormat;
      mime: string;
      ext: ImageExtension;
      /** width × height của ảnh gốc, dùng cho withImageGate */
      pixels: number;
    }
  | { ok: false; code: 'ERR-MEDIA-01' | 'ERR-MEDIA-02' | 'ERR-MEDIA-05' | 'ERR-MEDIA-09' };

function isImageFormat(format: string): format is ImageFormat {
  return Object.hasOwn(IMAGE_EXTENSIONS, format);
}

/** `src`: đường dẫn hoặc nội dung đã đọc sẵn (service đọc một lần rồi dùng cho cả inspectFile và makeVariants) */
export async function inspectFile(
  src: string | Buffer,
  size: number,
  context: MediaContext,
): Promise<Inspection> {
  if (size > MAX_FILE_SIZE) return { ok: false, code: 'ERR-MEDIA-02' };

  // Đọc buffer để libvips không giữ khóa tệp tạm trên Windows.
  const source = typeof src === 'string' ? await readFile(src) : src;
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
      pixels: width * height,
    };
  } catch {
    return { ok: false, code: 'ERR-MEDIA-05' };
  }
}

/**
 * Ảnh rất lớn (> 40 megapixel, vd. 8.000 × 5.000) khi giải mã chiếm ~150–450 MB RAM mỗi ảnh (PNG không giải mã
 * thu nhỏ được như JPEG). Đo thực tế: 3 PNG 12.000 × 9.000 song song đẩy RAM lên ~900 MB. Cổng này cho các ảnh
 * lớn như vậy chạy LẦN LƯỢT trên toàn tiến trình; ảnh thường vẫn chạy song song (pool 3). Thời gian chờ ở cổng
 * không tính vào hạn 10 giây vì makeVariants chỉ bắt đầu đếm khi được chạy.
 */
export const HEAVY_IMAGE_PIXELS = 40_000_000;
let heavyQueue: Promise<unknown> = Promise.resolve();

export function withImageGate<T>(pixels: number, fn: () => Promise<T>): Promise<T> {
  if (pixels <= HEAVY_IMAGE_PIXELS) return fn();
  const run = heavyQueue.then(fn, fn);
  heavyQueue = run.catch(() => undefined);
  return run;
}

/** Chạy một thao tác Sharp với hạn chót chung; chỉ Sharp nằm trong race, không ghi đĩa muộn sau timeout */
async function beforeDeadline<T>(
  run: (seconds: number) => Promise<T>,
  deadline: number,
): Promise<T> {
  const remaining = deadline - performance.now();
  if (remaining <= 0) throw new Error('Image processing timed out');
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    return await Promise.race([
      run(Math.max(1, Math.ceil(remaining / 1000))),
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error('Image processing timed out')), remaining);
      }),
    ]);
  } finally {
    clearTimeout(timer);
  }
}

/**
 * Tạo 3 bản WebP. Ảnh gốc chỉ được GIẢI MÃ MỘT LẦN: xoay theo EXIF và thu về cạnh dài ≤ 1.600 px (bản large)
 * ở dạng điểm ảnh thô, rồi cả 3 bản được mã hóa từ bản trung gian nhỏ đó. Ảnh 10 MB không phải giải mã 3 lần,
 * nên nhanh hơn và ít RAM hơn khi 3 tệp xử lý song song (review PR #5).
 */
export async function makeVariants(src: string | Buffer, outDir: string) {
  const deadline = performance.now() + IMAGE_TIMEOUT_MS;
  const source = typeof src === 'string' ? await readFile(src) : src;
  const base = await beforeDeadline(
    (seconds) =>
      sharp(source, { sequentialRead: true })
        .rotate()
        .resize({ width: 1600, height: 1600, fit: 'inside', withoutEnlargement: true })
        .raw()
        .timeout({ seconds })
        .toBuffer({ resolveWithObject: true }),
    deadline,
  );
  const raw = { width: base.info.width, height: base.info.height, channels: base.info.channels };

  let dimensions = { width: 0, height: 0 };
  for (const { name, edge, quality } of VARIANTS) {
    const { data, info } = await beforeDeadline(
      (seconds) =>
        sharp(base.data, { raw })
          .resize({ width: edge, height: edge, fit: 'inside', withoutEnlargement: true })
          .webp({ quality })
          .timeout({ seconds })
          .toBuffer({ resolveWithObject: true }),
      deadline,
    );
    await writeFile(path.join(outDir, `${name}.webp`), data);
    if (name === 'large') dimensions = { width: info.width, height: info.height };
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
