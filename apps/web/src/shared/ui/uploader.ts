import type { Schemas } from '../api/client';

export const DEFAULT_ACCEPT = 'image/jpeg,image/png,image/webp';

const formats: Record<string, { extensions: string[]; label: string }> = {
  'image/jpeg': { extensions: ['.jpg', '.jpeg'], label: 'JPG' },
  'image/png': { extensions: ['.png'], label: 'PNG' },
  'image/webp': { extensions: ['.webp'], label: 'WebP' },
};

export interface UploaderItem {
  key: string;
  status: 'uploading' | 'done' | 'error';
  fileName: string;
  progress: number;
  previewUrl?: string;
  /** Non-image file (PDF): shown as a file tile, no preview or alt text. */
  document?: boolean;
  media?: Schemas['FileRef'];
  alt: string;
  error?: string;
}

/** Whether the browser can preview the file as an image (MIME first, then extension). */
export function isImageFile({ name, type }: Pick<File, 'name' | 'type'>): boolean {
  if (type) return type.toLowerCase().startsWith('image/');
  return /\.(jpe?g|png|webp|gif|avif|svg)$/iu.test(name);
}

export function isDocumentItem(item: Pick<UploaderItem, 'document' | 'media'>): boolean {
  return Boolean(item.document) || item.media?.kind === 'PDF';
}

/** "tệp" when the uploader accepts non-image files, otherwise "ảnh". */
export function itemNoun(accept: string): 'tệp' | 'ảnh' {
  return accept
    .split(',')
    .some((entry) => entry.trim() !== '' && !entry.trim().toLowerCase().startsWith('image/'))
    ? 'tệp'
    : 'ảnh';
}

export function splitProgress(sizes: number[], loaded: number): number[] {
  let remaining = loaded;
  return sizes.map((size) => {
    const percent = size > 0 ? Math.floor(Math.min(100, Math.max(0, (remaining * 100) / size))) : 0;
    remaining -= size;
    return percent;
  });
}

export function move<T>(list: T[], from: number, to: number): T[] {
  if (
    !Number.isInteger(from) ||
    !Number.isInteger(to) ||
    from < 0 ||
    to < 0 ||
    from >= list.length ||
    to >= list.length ||
    from === to
  )
    return list;
  const result = list.slice();
  result.splice(to, 0, ...result.splice(from, 1));
  return result;
}

export function validateFile(
  { name, size, type }: Pick<File, 'name' | 'size' | 'type'>,
  accept: string,
): string | null {
  if (size > 10 * 1024 * 1024) return `Tệp ${name} vượt quá 10 MB.`;
  const allowed = accept
    .toLowerCase()
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);
  const mime = type.toLowerCase();
  const fileName = name.toLowerCase();
  const extension = fileName.slice(fileName.lastIndexOf('.'));
  const inferredMime =
    mime ||
    Object.entries(formats).find(([, format]) => format.extensions.includes(extension))?.[0];
  if (
    allowed.length === 0 ||
    allowed.some((entry) => {
      if (entry.startsWith('.')) return fileName.endsWith(entry);
      if (entry.endsWith('/*')) return inferredMime?.startsWith(entry.slice(0, -1));
      const subtype = entry.split('/')[1]?.split('+')[0];
      return entry === inferredMime || (!mime && subtype && extension === `.${subtype}`);
    })
  )
    return null;
  const labels = allowed.map((entry) => {
    if (entry === 'image/*') return 'tệp ảnh';
    if (entry.endsWith('/*')) return entry;
    const format = entry.startsWith('.')
      ? entry.slice(1)
      : (entry.split('/')[1]?.split('+')[0] ?? entry);
    return formats[entry]?.label ?? format.toUpperCase();
  });
  return `Tệp ${name} không đúng định dạng. Chỉ nhận ${[...new Set(labels)].join(', ')}.`;
}

export function chunk<T>(list: T[], size: number): T[][] {
  if (!Number.isInteger(size) || size < 1)
    throw new RangeError('Chunk size must be a positive integer.');
  const result: T[][] = [];
  for (let index = 0; index < list.length; index += size) {
    result.push(list.slice(index, index + size));
  }
  return result;
}

export function toMediaInputs(items: UploaderItem[]): Schemas['MediaInput'][] {
  return items.flatMap(({ status, media, alt }) =>
    status === 'done' && media ? [{ mediaId: media.id, ...(alt ? { alt } : {}) }] : [],
  );
}
