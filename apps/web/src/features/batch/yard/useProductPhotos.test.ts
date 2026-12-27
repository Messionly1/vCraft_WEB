import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../../shared/api/client';
import { photoMap } from './useProductPhotos';

const image = (isPrivate: boolean) =>
  ({ id: 'i', isPrivate, urls: { thumb: 't', medium: 'm', large: 'l' } }) as Schemas['ImageRef'];

describe('product photos for the drying yard', () => {
  it('keeps public thumbnails only, keyed by product id', () => {
    const map = photoMap([
      { id: 'a', thumbnail: image(false) },
      { id: 'b', thumbnail: image(true) },
      { id: 'c' },
    ] as Schemas['MyProductListItem'][]);
    expect([...map.keys()]).toEqual(['a']);
  });
});
