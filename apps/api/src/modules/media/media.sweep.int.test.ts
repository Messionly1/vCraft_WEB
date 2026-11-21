import { randomUUID } from 'node:crypto';
import { access, mkdir, mkdtemp, readdir, rm, symlink, utimes, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { env } from '../../config/env';
import { cleanupMedia } from '../../jobs/cleanupMedia';
import { prisma } from '../../shared/db/prisma';
import * as repository from './media.repository';
import { sweepOrphanFiles } from './media.service';
import { storageKeyOf, tempDirectory } from './media.storage';

vi.mock('node:fs/promises', async (importOriginal) => {
  const fs = await importOriginal<typeof import('node:fs/promises')>();
  return { ...fs, readdir: vi.fn(fs.readdir) };
});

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

async function writeAssetFiles(id: string, variantMtime = old, month = now) {
  const storageKey = storageKeyOf(id, month);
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
  vi.mocked(readdir).mockReset();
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
        attachedAt: now,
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
  const lookup = vi.spyOn(repository, 'findExistingAssetIds').mockResolvedValue([]);

  await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 0 });
  expect(lookup).not.toHaveBeenCalled();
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

it('removes old plain files and old variants directories from tmp', async () => {
  const staleTemp = path.join(tempDirectory(), 'stale');
  const freshTemp = path.join(tempDirectory(), 'fresh');
  const nestedTemp = path.join(tempDirectory(), 'unknown', 'stale');
  const staleVariants = path.join(tempDirectory(), 'variants-old');
  const freshVariants = path.join(tempDirectory(), 'variants-active');
  const activeSubdirectory = path.join(freshVariants, 'nested');
  await writeDatedFile(staleTemp, old);
  await writeDatedFile(freshTemp, fresh);
  await writeDatedFile(nestedTemp, old);
  await utimes(path.dirname(nestedTemp), old, old);
  await writeDatedFile(path.join(staleVariants, 'thumb.webp'), old);
  await utimes(staleVariants, old, old);
  await writeDatedFile(path.join(activeSubdirectory, 'thumb.webp'), fresh);
  await utimes(activeSubdirectory, old, old);
  await utimes(freshVariants, old, old);

  await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 2 });
  await expect(access(staleTemp)).rejects.toMatchObject({ code: 'ENOENT' });
  await expect(access(staleVariants)).rejects.toMatchObject({ code: 'ENOENT' });
  await expect(access(freshTemp)).resolves.toBeUndefined();
  await expect(access(nestedTemp)).resolves.toBeUndefined();
  await expect(access(path.join(activeSubdirectory, 'thumb.webp'))).resolves.toBeUndefined();
});

it('skips an unreadable directory and continues with other assets and tmp', async () => {
  const blocked = await writeAssetFiles(randomUUID());
  const healthy = await writeAssetFiles(randomUUID());
  const publicRoot = path.resolve(env.UPLOAD_DIR, 'public');
  const blockedCopy = path.join(publicRoot, blocked.storageKey, 'thumb.webp');
  await writeDatedFile(blockedCopy, fresh);
  const staleTemp = path.join(tempDirectory(), 'stale');
  await writeDatedFile(staleTemp, old);
  const failure = Object.assign(new Error('Directory is busy'), { code: 'EBUSY' });
  vi.mocked(readdir).mockRejectedValueOnce(failure);
  vi.spyOn(repository, 'findExistingAssetIds').mockResolvedValue([]);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 2 });
  expect(warn).toHaveBeenCalledWith('[media] orphan file sweep failed', publicRoot, failure);
  await expect(access(blocked.variant)).resolves.toBeUndefined();
  await expect(access(blockedCopy)).resolves.toBeUndefined();
  await expect(access(healthy.variant)).rejects.toMatchObject({ code: 'ENOENT' });
  await expect(access(staleTemp)).rejects.toMatchObject({ code: 'ENOENT' });
});

it('skips a failed database chunk and queries and removes files one month at a time', async () => {
  const failedId = randomUUID();
  const octoberId = randomUUID();
  const novemberId = randomUUID();
  const failed = await writeAssetFiles(failedId, old, new Date('2026-09-01'));
  const october = await writeAssetFiles(octoberId, old, new Date('2026-10-01'));
  const november = await writeAssetFiles(novemberId);
  const staleTemp = path.join(tempDirectory(), 'stale');
  await writeDatedFile(staleTemp, old);
  const failure = new Error('Asset lookup failed');
  let previousVariant: string | undefined;
  const lookup = vi.spyOn(repository, 'findExistingAssetIds').mockImplementation(async ([id]) => {
    if (previousVariant) {
      await expect(access(previousVariant)).rejects.toMatchObject({ code: 'ENOENT' });
    }
    if (id === failedId) throw failure;
    previousVariant = id === octoberId ? october.variant : november.variant;
    return [];
  });
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 3 });
  expect(lookup).toHaveBeenCalledTimes(3);
  expect(lookup).toHaveBeenCalledWith([failedId]);
  expect(lookup).toHaveBeenCalledWith([octoberId]);
  expect(lookup).toHaveBeenCalledWith([novemberId]);
  expect(warn).toHaveBeenCalledWith('[media] orphan file sweep failed', '2026/09', failure);
  await expect(access(failed.variant)).resolves.toBeUndefined();
  await expect(access(november.variant)).rejects.toMatchObject({ code: 'ENOENT' });
  await expect(access(staleTemp)).rejects.toMatchObject({ code: 'ENOENT' });
});

it('warns with the storage key when an unsafe parent blocks removal', async () => {
  const { variant, storageKey } = await writeAssetFiles(randomUUID());
  const outside = path.resolve(env.UPLOAD_DIR, 'outside-public');
  const linkedVariant = path.join(outside, storageKey, 'thumb.webp');
  await writeDatedFile(linkedVariant, old);
  await symlink(outside, path.resolve(env.UPLOAD_DIR, 'public'), 'junction');
  vi.spyOn(repository, 'findExistingAssetIds').mockResolvedValue([]);
  const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});

  await expect(sweepOrphanFiles(now)).resolves.toEqual({ removed: 0 });
  expect(warn).toHaveBeenCalledWith('[media] orphan file sweep skipped unsafe parents', storageKey);
  await expect(access(variant)).resolves.toBeUndefined();
  await expect(access(linkedVariant)).resolves.toBeUndefined();
});

it('runs the file sweep when the job cannot list orphan rows', async () => {
  const staleTemp = path.join(tempDirectory(), 'stale');
  await writeDatedFile(staleTemp, new Date(Date.now() - 25 * 3600_000));
  const failure = new Error('Orphan query failed');
  vi.spyOn(repository, 'findOrphans').mockRejectedValueOnce(failure);
  const error = vi.spyOn(console, 'error').mockImplementation(() => {});

  await expect(cleanupMedia()).rejects.toBe(failure);

  expect(error).toHaveBeenCalledWith('[job:cleanup-media] orphan cleanup failed', failure);
  await expect(access(staleTemp)).rejects.toMatchObject({ code: 'ENOENT' });
});
