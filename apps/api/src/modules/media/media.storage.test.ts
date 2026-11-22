import { mkdir, mkdtemp, rm, symlink, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { env } from '../../config/env';
import { toImageRef } from './media.mapper';
import {
  hasSafeAssetParents,
  listAssetFileCandidates,
  listTempFiles,
  storageKeyOf,
} from './media.storage';

const id = '3f2b8c1e-4d5a-4e6f-8a9b-0c1d2e3f4a5b';
const createdAt = new Date('2026-11-30T23:30:00Z');
const cutoff = createdAt.getTime();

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

describe('media sweep paths', () => {
  const initialUploadDir = env.UPLOAD_DIR;
  let testDir: string | undefined;

  beforeEach(async () => {
    testDir = await mkdtemp(path.join(tmpdir(), 'vcraft-media-sweep-paths-'));
    env.UPLOAD_DIR = path.join(testDir, 'uploads');
    await mkdir(env.UPLOAD_DIR);
  });

  afterEach(async () => {
    env.UPLOAD_DIR = initialUploadDir;
    if (testDir) await rm(testDir, { recursive: true, force: true });
    testDir = undefined;
  });

  it('treats missing storage roots as empty', async () => {
    expect(await listAssetFileCandidates(cutoff).next()).toMatchObject({ done: true });
    expect(await listTempFiles(cutoff).next()).toMatchObject({ done: true });
  });

  it('ignores linked directories and blocks removal through another root', async () => {
    const storageKey = storageKeyOf(id, createdAt);
    const outside = path.resolve(env.UPLOAD_DIR, '..', 'outside');
    await mkdir(path.join(outside, storageKey), { recursive: true });
    await writeFile(path.join(outside, storageKey, 'thumb.webp'), 'outside');
    await writeFile(path.join(outside, 'temp'), 'outside');
    await symlink(outside, path.join(env.UPLOAD_DIR, 'public'), 'junction');
    await symlink(outside, path.join(env.UPLOAD_DIR, 'tmp'), 'junction');

    const original = path.join(env.UPLOAD_DIR, 'original', `${storageKey}.jpg`);
    await mkdir(path.dirname(original), { recursive: true });
    await writeFile(original, 'inside');
    await utimes(original, new Date(0), new Date(0));

    expect(await listAssetFileCandidates(cutoff).next()).toEqual({
      done: false,
      value: { month: '2026/11', candidates: [{ id, storageKey }] },
    });
    expect(await listTempFiles(cutoff).next()).toMatchObject({ done: true });
    await expect(hasSafeAssetParents(storageKey)).resolves.toBe(false);
  });

  it('ignores variants directories linked under tmp', async () => {
    const outside = path.resolve(env.UPLOAD_DIR, '..', 'outside');
    const temp = path.join(env.UPLOAD_DIR, 'tmp');
    await mkdir(outside);
    await utimes(outside, new Date(0), new Date(0));
    await mkdir(temp);
    await symlink(outside, path.join(temp, 'variants-link'), 'junction');

    expect(await listTempFiles(cutoff).next()).toMatchObject({ done: true });
  });
});
