import { access, mkdtemp, readdir, readFile, rename, rm, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import type { AttachmentOwnerType, Prisma } from '@prisma/client';
import sharp from 'sharp';
import {
  inspectFile,
  makeVariants,
  runPool,
  withImageGate,
} from '../../src/modules/media/media.processing';
import {
  ensureDir,
  pathsOf,
  storageKeyOf,
  tempDirectory,
} from '../../src/modules/media/media.storage';
import { newsImages } from './news.data';
import {
  DEMO_OWNER_ID,
  IMAGE_POOLS,
  imageId,
  type ImageContext,
  workshopImageId,
} from './seed.data';
import { ASSET_DIR, workshopImages } from './seed.workshops';

const palettes = [
  ['#e9d6ad', '#a74336', '#643523'],
  ['#d9d7bf', '#436865', '#263b38'],
  ['#ead7c4', '#d59d49', '#643f28'],
  ['#dfd3ba', '#525f79', '#39394e'],
  ['#dfc2a8', '#687244', '#41452b'],
  ['#e8ddc7', '#a66b88', '#563b56'],
] as const;
const variants = ['thumb.webp', 'medium.webp', 'large.webp'];

// Ảnh thật đặt ở assets/<showroom|product|milestone>/. Thư mục rỗng thì dùng ảnh vẽ SVG bên dưới.
const PHOTO_EXT = /\.(jpe?g|png|webp)$/i;
const photoLists = new Map<ImageContext, Promise<string[]>>();

function photosOf(context: ImageContext) {
  let list = photoLists.get(context);
  if (!list) {
    const directory = path.join(ASSET_DIR, context.toLowerCase());
    list = readdir(directory).then(
      (files) =>
        files
          .filter((file) => PHOTO_EXT.test(file))
          .sort()
          .map((file) => path.join(directory, file)),
      () => [],
    );
    photoLists.set(context, list);
  }
  return list;
}

async function demoSource(context: ImageContext, index: number) {
  const photos = await photosOf(context);
  if (photos.length === 0) return sourceImage(context, index);
  return normalizePhoto(photos[index % photos.length]!);
}

// Chuẩn hóa: xoay theo EXIF, bỏ metadata, cạnh dài tối đa 2000px, JPEG để tệp gốc nhẹ.
async function normalizePhoto(file: string) {
  return sharp(await readFile(file))
    .rotate()
    .resize({ width: 2000, height: 2000, fit: 'inside', withoutEnlargement: true })
    .jpeg({ quality: 85, mozjpeg: true })
    .toBuffer();
}

function sourceImage(context: ImageContext, index: number) {
  const [table, paper, ink] = palettes[index % palettes.length]!;
  const workshop = context !== 'PRODUCT';
  const fanAngle = (index % 7) * 5 - 15;
  const radius = 423 - (index % 4) * 22;
  const tip = (degrees: number, length: number) => {
    const angle = (degrees * Math.PI) / 180;
    return `${Math.round(Math.cos(angle) * length)},${Math.round(Math.sin(angle) * length)}`;
  };
  const ribs = Array.from(
    { length: 19 },
    (_, rib) => `<path d="M0 0 L${tip(202 + rib * 7.5, radius + 6)}"/>`,
  ).join('');
  const motifs = Array.from(
    { length: 9 },
    (_, motif) => `
    <g transform="translate(${tip(211 + motif * 14, radius * 0.76)}) rotate(${motif * 14 - 58})">
      <path d="M0 24 Q-47 -10 -25 -38 Q-5 -32 0 -9 Q8 -36 27 -38 Q44 -6 0 24Z"/>
      <circle cy="39" r="4"/>
    </g>`,
  ).join('');
  const slats = Array.from(
    { length: 12 },
    (_, slat) => `<path d="M-180 ${slat * 100} Q720 ${slat * 100 - 32} 1810 ${slat * 100 + 10}"/>`,
  ).join('');
  const blanks = Array.from(
    { length: 17 },
    (_, blank) => `<path d="M0 ${blank * 13} l410 -22"/>`,
  ).join('');
  const svg =
    Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="1720" height="1120" viewBox="0 0 1720 1120">
    <defs>
      <radialGradient id="table"><stop stop-color="${table}"/><stop offset="1" stop-color="${ink}"/></radialGradient>
      <linearGradient id="paper" x2="0.7" y2="1"><stop stop-color="${paper}"/><stop offset="1" stop-color="${ink}"/></linearGradient>
    </defs>
    <rect width="1720" height="1120" fill="url(#table)"/>
    <g stroke="${table}" opacity=".26" stroke-width="3" fill="none">${slats}</g>
    ${
      workshop
        ? `<g transform="translate(1085 245) rotate(${13 + fanAngle})">
      <rect x="-34" y="-65" width="481" height="365" rx="17" fill="#c79b63"/>
      <rect x="-15" y="-42" width="440" height="315" rx="10" fill="${table}"/>
      <g transform="translate(10 18)" stroke="#9d683c" stroke-width="9">${blanks}</g>
    </g>`
        : ''
    }
    <g transform="translate(${workshop ? 740 : 860} ${workshop ? 862 : 806}) rotate(${fanAngle}) scale(1.48)">
      <path d="M0 0 L${tip(202, radius)} A${radius} ${radius} 0 0 1 ${tip(337, radius)} Z" fill="#322820" opacity=".26" transform="translate(18 23)"/>
      <path d="M0 0 L${tip(202, radius)} A${radius} ${radius} 0 0 1 ${tip(337, radius)} Z" fill="url(#paper)" stroke="${ink}" stroke-width="4"/>
      <g stroke="#c8945b" stroke-width="4" opacity=".8">${ribs}</g>
      <g fill="${table}" opacity=".72">${motifs}</g>
      <circle r="18" fill="#8b5b34"/><circle r="7" fill="#e8bc7d"/>
    </g>
  </svg>`);
  return sharp(svg).flatten({ background: table }).png().toBuffer();
}

type ImageSource = {
  id: string;
  context: ImageContext | 'NEWS';
  ext: 'jpg' | 'png';
  originalName: string;
  load: () => Promise<Buffer>;
};

async function storeImage(
  { id, context, ext, originalName, load }: ImageSource,
  createdAt: Date,
): Promise<Prisma.MediaAssetCreateManyInput> {
  const storageKey = storageKeyOf(id, createdAt);
  const visibility = 'PUBLIC';
  const { directory, original } = pathsOf(storageKey, visibility, ext);
  const originalPath = original!;
  const filesPresent = await Promise.all(
    [originalPath, ...variants.map((file) => path.join(directory, file))].map((file) =>
      access(file).then(
        () => true,
        () => false,
      ),
    ),
  );

  if (filesPresent.some((present) => !present)) {
    const source = await load();
    const inspected = await inspectFile(source, source.length, context);
    if (!inspected.ok || inspected.kind !== 'IMAGE') throw new Error(`Invalid demo image ${id}`);
    const temp = await mkdtemp(path.join(tempDirectory(), 'demo-'));
    try {
      await withImageGate(inspected.pixels, () => makeVariants(source, temp));
      const tempOriginal = path.join(temp, `original.${ext}`);
      await writeFile(tempOriginal, source);
      await Promise.all([ensureDir(directory), ensureDir(path.dirname(originalPath))]);
      for (const file of variants) await rename(path.join(temp, file), path.join(directory, file));
      await rename(tempOriginal, originalPath);
    } finally {
      await rm(temp, { recursive: true, force: true });
    }
  }

  const [{ size }, large] = await Promise.all([
    stat(originalPath),
    readFile(path.join(directory, 'large.webp')),
  ]);
  // Đọc từ bộ đệm để libvips không giữ khóa tệp trên Windows.
  const { width, height } = await sharp(large).metadata();
  return {
    id,
    uploaderId: DEMO_OWNER_ID,
    context,
    kind: 'IMAGE',
    visibility,
    storageKey,
    originalName,
    mimeType: ext === 'jpg' ? 'image/jpeg' : 'image/png',
    sizeBytes: size,
    width,
    height,
    createdAt,
    attachedAt: createdAt,
  };
}

async function poolSources(): Promise<ImageSource[]> {
  const contexts = Object.keys(IMAGE_POOLS) as ImageContext[];
  const hasPhotos = await Promise.all(contexts.map(async (c) => (await photosOf(c)).length > 0));
  return contexts.flatMap((context, c) =>
    Array.from({ length: IMAGE_POOLS[context] }, (_, index) => {
      const ext = hasPhotos[c] ? ('jpg' as const) : ('png' as const);
      return {
        id: imageId(context, index),
        context,
        ext,
        originalName: `demo-${context.toLowerCase()}-${index + 1}.${ext}`,
        load: () => demoSource(context, index),
      };
    }),
  );
}

function workshopSources(): ImageSource[] {
  const workshop = workshopImages();
  const seen = new Set(workshop.map(({ file }) => file));
  // Tin có thể dùng lại ảnh mốc của xưởng: chỉ xử lý mỗi tệp một lần.
  const sources = [
    ...workshop,
    ...newsImages()
      .filter((file) => !seen.has(file))
      .map((file) => ({ file, context: 'NEWS' as const })),
  ];
  return sources.map(({ file, context }) => ({
    id: workshopImageId(file),
    context,
    ext: 'jpg' as const,
    originalName: path.basename(file),
    load: () => normalizePhoto(path.join(ASSET_DIR, file)),
  }));
}

/** Ảnh cho seed: bộ ảnh chung (hộ sinh tự động) và, ở chế độ demo, ảnh của các xưởng thật. */
export async function prepareDemoImages(withWorkshops = false) {
  // Giữ đường dẫn ổn định ngay cả khi lần chạy đầu lỗi và được chạy lại vào tháng sau.
  const createdAt = new Date('2026-01-01T00:00:00Z');
  await ensureDir(tempDirectory());
  const sources = [...(await poolSources()), ...(withWorkshops ? workshopSources() : [])];
  return runPool(sources, 3, (source) => storeImage(source, createdAt));
}

export function attachments(
  ownerType: AttachmentOwnerType,
  ownerId: string,
  ids: string[],
  alt: string,
) {
  return ids.map((mediaId, position) => ({ ownerType, ownerId, mediaId, position, alt }));
}
