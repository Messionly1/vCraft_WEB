import { lstat, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import type { MediaVisibility } from '@prisma/client';
import { env } from '../../config/env';

export type ImageExtension = 'jpg' | 'png' | 'webp';

const STORAGE_KEY_PATTERN = /^\d{4}\/(0[1-9]|1[0-2])\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const ASSET_ROOTS = ['public', 'private', 'original'] as const;
const ORIGINAL_EXTENSION = /\.(jpg|png|webp)$/;
const ORIGINAL_EXTENSIONS = ['jpg', 'png', 'webp'];

export function storageKeyOf(id: string, createdAt: Date): string {
  const [year, month] = createdAt.toISOString().split('-');
  return `${year}/${month}/${id}`;
}

function assetPath(root: string, storageKey: string): string {
  if (!STORAGE_KEY_PATTERN.test(storageKey)) {
    throw new Error('Invalid media storage key');
  }
  return path.resolve(env.UPLOAD_DIR, root, storageKey);
}

export function pathsOf(storageKey: string, visibility: MediaVisibility, ext?: ImageExtension) {
  const directory = assetPath(visibility.toLowerCase(), storageKey);
  return {
    directory,
    original: ext && `${assetPath('original', storageKey)}.${ext}`,
    pdf: path.join(directory, 'file.pdf'),
  };
}

export function tempDirectory(): string {
  return path.resolve(env.UPLOAD_DIR, 'tmp');
}

export async function ensureDir(directory: string): Promise<void> {
  await mkdir(directory, { recursive: true });
}

export async function removeAssetFiles(storageKey: string): Promise<void> {
  const original = assetPath('original', storageKey);
  const results = await Promise.allSettled([
    rm(assetPath('public', storageKey), { recursive: true, force: true }),
    rm(assetPath('private', storageKey), { recursive: true, force: true }),
    ...ORIGINAL_EXTENSIONS.map((ext) => rm(`${original}.${ext}`, { force: true })),
  ]);
  const failure = results.find((result) => result.status === 'rejected');
  if (failure) throw failure.reason;
}

function ignoreMissing(error: NodeJS.ErrnoException): undefined {
  if (error.code !== 'ENOENT') throw error;
  return undefined;
}

async function readDirectory(directory: string) {
  const info = await lstat(directory).catch(ignoreMissing);
  if (!info?.isDirectory()) return [];
  return (await readdir(directory, { withFileTypes: true }).catch(ignoreMissing)) ?? [];
}

async function readSweepDirectory(directory: string) {
  try {
    return await readDirectory(directory);
  } catch (error) {
    console.warn('[media] orphan file sweep failed', directory, error);
    return undefined;
  }
}

export async function* listAssetFileCandidates(cutoff: number) {
  const months = new Map<string, { directory: string; isOriginal: boolean }[]>();
  const unreadableParents = new Set<string>();

  for (const root of ASSET_ROOTS) {
    const rootPath = path.resolve(env.UPLOAD_DIR, root);
    const years = await readSweepDirectory(rootPath);
    if (!years) {
      unreadableParents.add(rootPath);
      continue;
    }
    for (const year of years) {
      if (!year.isDirectory() || !/^\d{4}$/.test(year.name)) continue;
      const yearPath = path.join(rootPath, year.name);
      const entries = await readSweepDirectory(yearPath);
      if (!entries) {
        unreadableParents.add(yearPath);
        continue;
      }
      for (const month of entries) {
        if (!month.isDirectory() || !/^(0[1-9]|1[0-2])$/.test(month.name)) continue;
        const key = `${year.name}/${month.name}`;
        const directories = months.get(key) ?? [];
        directories.push({
          directory: path.join(yearPath, month.name),
          isOriginal: root === 'original',
        });
        months.set(key, directories);
      }
    }
  }

  for (const [month, directories] of months) {
    const year = month.slice(0, 4);
    const unreadableDirectories = new Set(
      ASSET_ROOTS.filter((root) => {
        const rootPath = path.resolve(env.UPLOAD_DIR, root);
        return unreadableParents.has(rootPath) || unreadableParents.has(path.join(rootPath, year));
      }).map((root) => path.resolve(env.UPLOAD_DIR, root, month)),
    );
    const candidates = new Map<string, { id: string; storageKey: string }>();
    const excluded = new Set<string>();

    for (const { directory, isOriginal } of directories) {
      const entries = await readSweepDirectory(directory);
      if (!entries) {
        unreadableDirectories.add(directory);
        continue;
      }
      for (const entry of entries) {
        const id = isOriginal ? entry.name.replace(ORIGINAL_EXTENSION, '') : entry.name;
        const storageKey = `${month}/${id}`;
        if (!STORAGE_KEY_PATTERN.test(storageKey) || excluded.has(storageKey)) continue;
        if (isOriginal ? !entry.isFile() || id === entry.name : !entry.isDirectory()) continue;

        const entryPath = path.join(directory, entry.name);
        try {
          const info = await lstat(entryPath).catch(ignoreMissing);
          if (!info || (isOriginal ? !info.isFile() : !info.isDirectory())) continue;
          if (info.mtimeMs < cutoff && (isOriginal || (await hasOldContents(entryPath, cutoff)))) {
            candidates.set(storageKey, { id: id.toLowerCase(), storageKey });
            continue;
          }
        } catch (error) {
          console.warn('[media] orphan file sweep failed', entryPath, error);
        }
        // A fresh or unreadable copy protects the entire file set.
        excluded.add(storageKey);
        candidates.delete(storageKey);
      }
    }

    // An unreadable directory can hide another copy that removal would delete.
    if (unreadableDirectories.size > 0) {
      for (const storageKey of candidates.keys()) {
        try {
          if (!(await hasSafeAssetParents(storageKey))) continue;
          for (const directory of unreadableDirectories) {
            const asset = path.join(directory, path.basename(storageKey));
            const paths =
              directory === path.resolve(env.UPLOAD_DIR, 'original', month)
                ? ORIGINAL_EXTENSIONS.map((ext) => `${asset}.${ext}`)
                : [asset];
            const copies = await Promise.all(
              paths.map((filePath) => lstat(filePath).catch(ignoreMissing)),
            );
            if (copies.some(Boolean)) {
              candidates.delete(storageKey);
              break;
            }
          }
        } catch (error) {
          console.warn('[media] orphan file sweep failed', storageKey, error);
          candidates.delete(storageKey);
        }
      }
    }

    if (candidates.size) yield { month, candidates: [...candidates.values()] };
  }
}

export async function hasSafeAssetParents(storageKey: string): Promise<boolean> {
  const [year, month] = STORAGE_KEY_PATTERN.test(storageKey) ? storageKey.split('/') : [];
  if (!year || !month) return false;

  // Kiểm tra cả các nhánh mà removeAssetFiles sẽ xóa.
  for (const root of ASSET_ROOTS) {
    let directory = path.resolve(env.UPLOAD_DIR);
    for (const segment of [root, year, month]) {
      directory = path.join(directory, segment);
      const info = await lstat(directory).catch(ignoreMissing);
      if (!info) break;
      if (!info.isDirectory()) return false;
    }
  }
  return true;
}

async function hasOldContents(
  directory: string,
  cutoff: number,
  recursive = false,
): Promise<boolean> {
  const entries = await readSweepDirectory(directory);
  if (!entries) return false;
  for (const entry of entries) {
    if (!recursive && !entry.isFile()) continue;
    const filePath = path.join(directory, entry.name);
    try {
      const info = await lstat(filePath).catch(ignoreMissing);
      if (!info || (!recursive && !info.isFile())) continue;
      if (info.mtimeMs >= cutoff) return false;
      if (recursive && info.isDirectory() && !(await hasOldContents(filePath, cutoff, true))) {
        return false;
      }
    } catch (error) {
      console.warn('[media] orphan file sweep failed', filePath, error);
      return false;
    }
  }
  return true;
}

export async function* listTempFiles(cutoff: number) {
  const directory = tempDirectory();
  for (const entry of (await readSweepDirectory(directory)) ?? []) {
    if (!entry.isFile() && !(entry.isDirectory() && entry.name.startsWith('variants-'))) continue;
    const filePath = path.join(directory, entry.name);
    try {
      const info = await lstat(filePath).catch(ignoreMissing);
      if (!info || info.mtimeMs >= cutoff) continue;
      if (entry.isFile() && info.isFile()) yield { filePath, recursive: false };
      if (
        entry.isDirectory() &&
        info.isDirectory() &&
        (await hasOldContents(filePath, cutoff, true))
      ) {
        yield { filePath, recursive: true };
      }
    } catch (error) {
      console.warn('[media] orphan file sweep failed', filePath, error);
    }
  }
}
