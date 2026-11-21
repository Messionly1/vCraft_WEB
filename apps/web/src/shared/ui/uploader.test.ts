import { describe, expect, it } from 'vitest';
import type { Schemas } from '../api/client';
import {
  chunk,
  DEFAULT_ACCEPT,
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
