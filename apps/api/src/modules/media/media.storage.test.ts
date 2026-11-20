import { describe, expect, it } from 'vitest';
import { toImageRef } from './media.mapper';
import { storageKeyOf } from './media.storage';

const id = '3f2b8c1e-4d5a-4e6f-8a9b-0c1d2e3f4a5b';
const createdAt = new Date('2026-11-30T23:30:00Z');

describe('media storage keys and URLs', () => {
  it('uses the UTC year and month', () => {
    expect(storageKeyOf(id, createdAt)).toBe(`2026/11/${id}`);
  });

  it('uses the persisted storage key for public variants', () => {
    const storageKey = `2026/10/${id}`;
    const image = toImageRef({ id, createdAt, storageKey, alt: null });
    expect(image.urls.thumb).toBe(`/media/${storageKey}/thumb.webp`);
    expect('alt' in image).toBe(false);
  });

  it('uses the existing protected URL for private images', () => {
    const image = toImageRef({ id, createdAt, visibility: 'PRIVATE' });
    expect(image.isPrivate).toBe(true);
    expect(image.urls.thumb).toBe(`/api/v1/media/${id}/thumb`);
  });

  it('retains legacy URL behavior without storageKey or visibility', () => {
    expect(toImageRef({ id, createdAt }).urls.large).toBe(`/media/2026/11/${id}/large.webp`);
    expect(toImageRef({ id, createdAt, isPrivate: true }).urls.large).toBe(
      `/api/v1/media/${id}/large`,
    );
  });
});
