import { lstat, mkdir, readdir, rm } from 'node:fs/promises';
import path from 'node:path';
import type { MediaVisibility } from '@prisma/client';
import { env } from '../../config/env';

export type ImageExtension = 'jpg' | 'png' | 'webp';

const STORAGE_KEY_PATTERN = /^\d{4}\/(0[1-9]|1[0-2])\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i;
const ASSET_ROOTS = ['public', 'private', 'original'] as const;
const ORIGINAL_EXTENSION = /\.(jpg|png|webp)$/;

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
    ...['jpg', 'png', 'webp'].map((ext) => rm(`${original}.${ext}`, { force: true })),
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

export async function listAssetFileCandidates() {
  const candidates = new Map<string, { id: string; storageKey: string; mtimeMs: number }>();

  for (const root of ASSET_ROOTS) {
    const rootPath = path.resolve(env.UPLOAD_DIR, root);
    for (const year of await readDirectory(rootPath)) {
      if (!year.isDirectory() || !/^\d{4}$/.test(year.name)) continue;
      const yearPath = path.join(rootPath, year.name);
      for (const month of await readDirectory(yearPath)) {
        if (!month.isDirectory() || !/^(0[1-9]|1[0-2])$/.test(month.name)) continue;
        const monthPath = path.join(yearPath, month.name);
        for (const entry of await readDirectory(monthPath)) {
          const id = root === 'original' ? entry.name.replace(ORIGINAL_EXTENSION, '') : entry.name;
          const storageKey = `${year.name}/${month.name}/${id}`;
          if (!STORAGE_KEY_PATTERN.test(storageKey)) continue;

          const entryPath = path.join(monthPath, entry.name);
          const isOriginal = root === 'original';
          if (isOriginal ? !entry.isFile() || id === entry.name : !entry.isDirectory()) continue;
          const info = await lstat(entryPath).catch(ignoreMissing);
          if (!info || (isOriginal ? !info.isFile() : !info.isDirectory())) continue;

          let mtimeMs = info.mtimeMs;
          if (!isOriginal) {
            for (const { mtimeMs: fileMtimeMs } of await listPlainFiles(entryPath)) {
              mtimeMs = Math.max(mtimeMs, fileMtimeMs);
            }
          }
          const previous = candidates.get(storageKey);
          if (!previous || mtimeMs > previous.mtimeMs) {
            candidates.set(storageKey, { id: id.toLowerCase(), storageKey, mtimeMs });
          }
        }
      }
    }
  }

  return [...candidates.values()];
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

async function listPlainFiles(directory: string) {
  const files: { filePath: string; mtimeMs: number }[] = [];
  for (const entry of await readDirectory(directory)) {
    if (!entry.isFile()) continue;
    const filePath = path.join(directory, entry.name);
    const info = await lstat(filePath).catch(ignoreMissing);
    if (info?.isFile()) files.push({ filePath, mtimeMs: info.mtimeMs });
  }
  return files;
}

export function listTempFiles() {
  return listPlainFiles(tempDirectory());
}
