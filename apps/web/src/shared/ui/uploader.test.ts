import { describe, expect, it } from 'vitest';
import type { Schemas } from '../api/client';
import {
  chunk,
  DEFAULT_ACCEPT,
  isDocumentItem,
  isImageFile,
  itemNoun,
  move,
  splitProgress,
  toMediaInputs,
  validateFile,
  type UploaderItem,
} from './uploader';

describe('splitProgress', () => {
  it('fills earlier files first and rounds down', () => {
    expect(splitProgress([100, 300], 200)).toEqual([100, 33]);
  });

  it('covers an untouched batch and a complete batch', () => {
    expect(splitProgress([100, 300], 0)).toEqual([0, 0]);
    expect(splitProgress([100, 300], 400)).toEqual([100, 100]);
  });
});

describe('move', () => {
  const files = ['a', 'b', 'c'];

  it('moves an item without mutating the original list', () => {
    expect(move(files, 2, 0)).toEqual(['c', 'a', 'b']);
    expect(files).toEqual(['a', 'b', 'c']);
  });

  it('retains the list when either index is invalid', () => {
    expect(move(files, -1, 0)).toBe(files);
    expect(move(files, 0, 3)).toBe(files);
  });
});

describe('validateFile', () => {
  it('rejects files larger than 10 MiB', () => {
    expect(
      validateFile(
        { name: 'quạt.jpg', size: 11 * 1024 * 1024, type: 'image/jpeg' },
        DEFAULT_ACCEPT,
      ),
    ).toBe('Tệp quạt.jpg vượt quá 10 MB.');
  });

  it('rejects unsupported formats', () => {
    expect(validateFile({ name: 'quạt.gif', size: 25, type: 'image/gif' }, DEFAULT_ACCEPT)).toBe(
      'Tệp quạt.gif không đúng định dạng. Chỉ nhận JPG, PNG, WebP.',
    );
  });

  it('accepts a supported format within the limit', () => {
    expect(
      validateFile({ name: 'quạt.png', size: 1024 * 1024, type: 'image/png' }, DEFAULT_ACCEPT),
    ).toBeNull();
  });

  it.each(['jpg', 'jpeg', 'png', 'WEBP'])(
    'falls back to .%s when the MIME type is empty',
    (ext) => {
      expect(validateFile({ name: `fan.${ext}`, size: 25, type: '' }, DEFAULT_ACCEPT)).toBeNull();
    },
  );

  it('uses extensions from custom MIME and extension entries', () => {
    const accept = 'image/svg+xml, .avif';
    expect(validateFile({ name: 'fan.svg', size: 25, type: '' }, accept)).toBeNull();
    expect(validateFile({ name: 'fan.AVIF', size: 25, type: '' }, accept)).toBeNull();
  });

  it('does not use the MIME fallback when a browser reports an unsupported type', () => {
    expect(validateFile({ name: 'fan.png', size: 25, type: 'image/gif' }, 'image/png')).toBe(
      'Tệp fan.png không đúng định dạng. Chỉ nhận PNG.',
    );
  });

  it('describes the custom accept list in the error', () => {
    expect(validateFile({ name: 'fan.webp', size: 25, type: '' }, 'image/png, .avif')).toBe(
      'Tệp fan.webp không đúng định dạng. Chỉ nhận PNG, AVIF.',
    );
  });
});

it('chunks 23 items into batches of ten', () => {
  const files = Array.from({ length: 23 }, (_, index) => index);
  const batches = chunk(files, 10);
  expect(batches.map((batch) => batch.length)).toEqual([10, 10, 3]);
  expect(batches.flat()).toEqual(files);
});

it('returns only completed items in order and omits blank alt values', () => {
  const media = (id: string): Schemas['FileRef'] => ({
    id,
    kind: 'IMAGE',
    originalName: id,
    sizeBytes: 10,
  });
  const item = { key: 'a', fileName: 'quạt.png', progress: 100 };
  const files: UploaderItem[] = [
    { ...item, status: 'uploading', media: media('ignored-a'), alt: '' },
    { ...item, status: 'done', media: media('second'), alt: 'Quạt' },
    { ...item, status: 'error', media: media('ignored-b'), alt: '' },
    { ...item, status: 'done', media: media('first'), alt: '' },
  ];
  expect(toMediaInputs(files)).toEqual([{ mediaId: 'second', alt: 'Quạt' }, { mediaId: 'first' }]);
});

describe('document files', () => {
  it('previews only image files', () => {
    expect(isImageFile({ name: 'fan.jpg', type: 'image/jpeg' })).toBe(true);
    expect(isImageFile({ name: 'fan.PNG', type: '' })).toBe(true);
    expect(isImageFile({ name: 'logo.pdf', type: 'application/pdf' })).toBe(false);
    expect(isImageFile({ name: 'logo.pdf', type: '' })).toBe(false);
  });

  it('treats local PDFs and saved PDF media as documents', () => {
    expect(isDocumentItem({ document: true })).toBe(true);
    expect(
      isDocumentItem({ media: { id: 'm', kind: 'PDF', originalName: 'a.pdf', sizeBytes: 1 } }),
    ).toBe(true);
    expect(
      isDocumentItem({ media: { id: 'm', kind: 'IMAGE', originalName: 'a.jpg', sizeBytes: 1 } }),
    ).toBe(false);
  });

  it('names items "tệp" only when non-image types are accepted', () => {
    expect(itemNoun(DEFAULT_ACCEPT)).toBe('ảnh');
    expect(itemNoun(`${DEFAULT_ACCEPT},application/pdf`)).toBe('tệp');
  });
});
