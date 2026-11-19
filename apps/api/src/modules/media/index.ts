// API công khai của module MEDIA cho module khác (design §3.3, §7). Phụ trách: Trí.
// STUB chạy được (TASK-SYS-02). Bản thật: TASK-MEDIA-02, hạn 24/11. Không đổi chữ ký.
import type { AttachmentOwnerType, MediaContext } from '@prisma/client';
import type { Schema } from '../../contract';
import type { Tx } from '../../shared/db/prisma';

export type MediaInput = Schema<'MediaInput'>;
export type ImageRef = Schema<'ImageRef'>;

export interface AttachOptions {
  context: MediaContext;
  uploaderId: string;
  /** Số tệp tối đa cho chủ sở hữu này (vd. 10 ảnh sản phẩm) */
  max: number;
}

/** Gắn ảnh đã tải vào chủ sở hữu, theo đúng thứ tự mảng. Bản thật kiểm ERR-MEDIA-10 / 07. */
export async function attach(
  _tx: Tx,
  _ownerType: AttachmentOwnerType,
  _ownerId: string,
  _items: MediaInput[],
  _opts: AttachOptions,
): Promise<void> {}

/** Gỡ mọi ảnh khỏi chủ sở hữu (trước khi gắn lại khi sửa form) */
export async function detachAll(
  _tx: Tx,
  _ownerType: AttachmentOwnerType,
  _ownerId: string,
): Promise<void> {}

export interface ClaimOptions {
  context: MediaContext;
  uploaderId: string;
}

/**
 * Nhận một ảnh gắn bằng khóa ngoại (Showroom.coverImageId, ShowroomArtisan.portraitImageId,
 * Certificate.imageId) thay vì MediaAttachment. Bản thật kiểm ERR-MEDIA-10, đặt attachedAt = now
 * để cleanupMedia không xóa (design §3.3, §7.2).
 */
export async function claim(_tx: Tx, _mediaId: string, _opts: ClaimOptions): Promise<void> {}

/** Trả lại ảnh khóa ngoại cũ khi thay / xóa: attachedAt = NULL nếu không còn được tham chiếu */
export async function release(_tx: Tx, _mediaId: string): Promise<void> {}

/** Ảnh của nhiều chủ sở hữu, mỗi danh sách đã sắp theo thứ tự hiển thị */
export async function listFor(
  _ownerType: AttachmentOwnerType,
  _ownerIds: string[],
): Promise<Map<string, ImageRef[]>> {
  return new Map();
}

/** Dựng ImageRef từ một bản ghi MediaAsset (URL công khai /media/{yyyy}/{mm}/{id}/{variant}.webp) */
export function toImageRef(asset: {
  id: string;
  isPrivate?: boolean;
  createdAt: Date;
  alt?: string | null;
  width?: number | null;
  height?: number | null;
}): ImageRef {
  const yyyy = asset.createdAt.getUTCFullYear();
  const mm = String(asset.createdAt.getUTCMonth() + 1).padStart(2, '0');
  const base = asset.isPrivate ? `/api/v1/media/${asset.id}` : `/media/${yyyy}/${mm}/${asset.id}`;
  const url = (v: string) => (asset.isPrivate ? `${base}/${v}` : `${base}/${v}.webp`);
  return {
    id: asset.id,
    isPrivate: Boolean(asset.isPrivate),
    ...(asset.alt ? { alt: asset.alt } : {}),
    ...(asset.width ? { width: asset.width } : {}),
    ...(asset.height ? { height: asset.height } : {}),
    urls: { thumb: url('thumb'), medium: url('medium'), large: url('large') },
  };
}

export type AccessResolver = (
  viewer: { id: string; role: string } | undefined,
  ownerId: string,
) => Promise<boolean>;

const resolvers = new Map<AttachmentOwnerType, AccessResolver>();

/** Module sở hữu tệp kín đăng ký luật xem (design §7.5). Gọi khi nạp module. */
export function registerAccessResolver(ownerType: AttachmentOwnerType, fn: AccessResolver): void {
  resolvers.set(ownerType, fn);
}

/** Dùng nội bộ bởi getProtectedMedia */
export function getAccessResolver(ownerType: AttachmentOwnerType): AccessResolver | undefined {
  return resolvers.get(ownerType);
}
