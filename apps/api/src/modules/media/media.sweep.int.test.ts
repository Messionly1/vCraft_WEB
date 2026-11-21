import { randomUUID } from 'node:crypto';
import { access, mkdir, mkdtemp, rm, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env';
import { cleanupMedia } from '../../jobs/cleanupMedia';
import { prisma } from '../../shared/db/prisma';
import * as repository from './media.repository';
import { sweepOrphanFiles } from './media.service';
import { storageKeyOf, tempDirectory } from './media.storage';

const initialUploadDir = env.UPLOAD_DIR;
const now = new Date('2026-11-21T12:00:00Z');
const old = new Date('2026-11-20T11:00:00Z');
const fresh = new Date('2026-11-20T13:00:00Z');
let uploadDir: string | undefined;
let uploaderId: string | undefined;
let dbUp = false;

async function writeDatedFile(filePath: string, mtime: Date) {
  await mkdir(path.dirname(filePath), { recursive: true });
  await writeFile(filePath, 'media');
  await utimes(filePath, mtime, mtime);
}

async function writeAssetFiles(id: string, variantMtime = old) {
  const storageKey = storageKeyOf(id, now);
  const directory = path.resolve(env.UPLOAD_DIR, 'private', storageKey);
  const variant = path.join(directory, 'thumb.webp');
  const original = path.resolve(env.UPLOAD_DIR, 'original', `${storageKey}.jpg`);
  await writeDatedFile(variant, variantMtime);
  await utimes(directory, old, old);
  await writeDatedFile(original, old);
  return { directory, variant, original, storageKey };
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
});

beforeEach(async () => {
  uploadDir = await mkdtemp(path.join(tmpdir(), 'vcraft-media-sweep-'));
  env.UPLOAD_DIR = uploadDir;
});

afterEach(async () => {
  vi.restoreAllMocks();
  env.UPLOAD_DIR = initialUploadDir;
  try {
    if (uploaderId) {
      await prisma.mediaAsset.deleteMany({ where: { uploaderId } });
      await prisma.user.delete({ where: { id: uploaderId } });
      uploaderId = undefined;
    }
  } finally {
    if (uploadDir) await rm(uploadDir, { recursive: true, force: true });
    uploadDir = undefined;
  }
});

afterAll(async () => {
  await prisma.$disconnect();
});

describe('asset file sweep', () => {
  beforeEach(({ skip }) => {
    if (!dbUp) skip('PostgreSQL is unavailable');
  });

  it('removes an old file set without a media row', async () => {
    const { directory, original } = await writeAssetFiles(randomUUID());

    await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 1 });
    await expect(access(directory)).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(access(original)).rejects.toMatchObject({ code: 'ENOENT' });
  });

  it('keeps an old file set with a media row', async () => {
    const id = randomUUID();
    const { variant, original, storageKey } = await writeAssetFiles(id);
    const uploader = await prisma.user.create({
      data: {
        email: `${randomUUID()}@example.test`,
        role: 'ARTISAN',
        displayName: 'Media sweep test',
        passwordHash: 'unused',
      },
    });
    uploaderId = uploader.id;
    await prisma.mediaAsset.create({
      data: {
        id,
        uploaderId,
        storageKey,
        context: 'PROFILE',
        visibility: 'PRIVATE',
        kind: 'IMAGE',
        originalName: 'fan.jpg',
        mimeType: 'image/jpeg',
        sizeBytes: 5,
        width: 1,
        height: 1,
        createdAt: old,
      },
    });

    await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 0 });
    await expect(access(variant)).resolves.toBeUndefined();
    await expect(access(original)).resolves.toBeUndefined();
  });

  it('logs a failed asset removal and continues sweeping', async () => {
    const { storageKey } = await writeAssetFiles(randomUUID());
    const blockedOriginal = path.resolve(env.UPLOAD_DIR, 'original', `${storageKey}.png`);
    await mkdir(blockedOriginal);
    const staleTemp = path.join(tempDirectory(), 'stale');
    await writeDatedFile(staleTemp, old);
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

    await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 1 });
    expect(warn).toHaveBeenCalledWith(
      '[media] orphan file sweep failed',
      storageKey,
      expect.any(Error),
    );
    await expect(access(staleTemp)).rejects.toMatchObject({ code: 'ENOENT' });
  });
});

it('keeps the whole file set if a variant is fresh, even without a row', async () => {
  const { variant, original } = await writeAssetFiles(randomUUID(), fresh);

  await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 0 });
  await expect(access(variant)).resolves.toBeUndefined();
  await expect(access(original)).resolves.toBeUndefined();
});

it('keeps files with names outside the storage layout', async () => {
  const junkDir = path.resolve(env.UPLOAD_DIR, 'public', '2026/11/not-a-uuid');
  const junkVariant = path.join(junkDir, 'thumb.webp');
  const junkOriginal = path.resolve(env.UPLOAD_DIR, 'original', '2026/11/not-a-uuid.jpg');
  await writeDatedFile(junkVariant, old);
  await utimes(junkDir, old, old);
  await writeDatedFile(junkOriginal, old);

  await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 0 });
  await expect(access(junkVariant)).resolves.toBeUndefined();
  await expect(access(junkOriginal)).resolves.toBeUndefined();
});

it('removes only old plain files directly in tmp', async () => {
  const staleTemp = path.join(tempDirectory(), 'stale');
  const freshTemp = path.join(tempDirectory(), 'fresh');
  const nestedTemp = path.join(tempDirectory(), 'unknown', 'stale');
  await writeDatedFile(staleTemp, old);
  await writeDatedFile(freshTemp, fresh);
  await writeDatedFile(nestedTemp, old);

  await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 1 });
  await expect(access(staleTemp)).rejects.toMatchObject({ code: 'ENOENT' });
  await expect(access(freshTemp)).resolves.toBeUndefined();
  await expect(access(nestedTemp)).resolves.toBeUndefined();
});

it('runs the file sweep when the job cannot list orphan rows', async () => {
  const staleTemp = path.join(tempDirectory(), 'stale');
  await writeDatedFile(staleTemp, new Date(Date.now() - 25 * 3600_000));
  const failure = new Error('Orphan query failed');
  vi.spyOn(repository, 'findOrphans').mockRejectedValueOnce(failure);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  await cleanupMedia();

  expect(warn).toHaveBeenCalledWith('[media] orphan cleanup failed', failure);
  await expect(access(staleTemp)).rejects.toMatchObject({ code: 'ENOENT' });
});
