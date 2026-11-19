import { mkdir, rm } from 'node:fs/promises';
import path from 'node:path';
import type { MediaVisibility } from '@prisma/client';
import { env } from '../../config/env';

export type ImageExtension = 'jpg' | 'png' | 'webp';

export function storageKeyOf(id: string, createdAt: Date): string {
  const [year, month] = createdAt.toISOString().split('-');
  return `${year}/${month}/${id}`;
}

function assetPath(root: string, storageKey: string): string {
  if (!/^\d{4}\/(0[1-9]|1[0-2])\/[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}$/i.test(storageKey)) {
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
