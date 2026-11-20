import type { MediaAsset, MediaVisibility } from '@prisma/client';
import type { Schema } from '../../contract';
import { storageKeyOf } from './media.storage';

export function toImageRef(asset: {
  id: string;
  isPrivate?: boolean;
  createdAt: Date;
  alt?: string | null;
  width?: number | null;
  height?: number | null;
  storageKey?: string;
  visibility?: MediaVisibility;
}): Schema<'ImageRef'> {
  const isPrivate = asset.visibility === 'PRIVATE' || Boolean(asset.isPrivate);
  const key = asset.storageKey ?? storageKeyOf(asset.id, asset.createdAt);
  const url = (variant: string) =>
    isPrivate ? `/api/v1/media/${asset.id}/${variant}` : `/media/${key}/${variant}.webp`;
  return {
    id: asset.id,
    isPrivate,
    ...(asset.alt != null ? { alt: asset.alt } : {}),
    ...(asset.width != null ? { width: asset.width } : {}),
    ...(asset.height != null ? { height: asset.height } : {}),
    urls: { thumb: url('thumb'), medium: url('medium'), large: url('large') },
  };
}

export function toFileRef(asset: MediaAsset): Schema<'FileRef'> {
  const { id, kind, originalName, mimeType, sizeBytes } = asset;
  return {
    id,
    kind,
    originalName,
    mimeType,
    sizeBytes,
    ...(kind === 'IMAGE' ? { image: toImageRef(asset) } : { url: `/api/v1/media/${id}/file` }),
  };
}
