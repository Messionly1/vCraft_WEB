// API công khai của module MEDIA cho module khác (design §3.3, §7). Phụ trách: Trí.
import type { AttachmentOwnerType, MediaContext } from '@prisma/client';
import type { Schema } from '../../contract';
import type { ErrorDetails } from '../../shared/http/errors';
import { mediaErrors } from './media.errors';

export { toImageRef } from './media.mapper';
export {
  attach,
  claim,
  cleanupOrphans,
  detachAll,
  listFor,
  prepareProfileImages,
  release,
  sweepOrphanFiles,
} from './media.service';
export type { PreparedProfileImages, ProfileImageFiles } from './media.service';

/** ERR-MEDIA-10 cho module khác khi `images` / `MediaInput` sai định dạng. */
export function invalidImageError(details?: ErrorDetails) {
  return mediaErrors.create('ERR-MEDIA-10', { details });
}

export type MediaInput = Schema<'MediaInput'>;
export type ImageRef = Schema<'ImageRef'>;

export interface AttachOptions {
  context: MediaContext;
  uploaderId: string;
  /** Số tệp tối đa cho chủ sở hữu này (vd. 10 ảnh sản phẩm) */
  max: number;
}

export interface ClaimOptions {
  context: MediaContext;
  uploaderId: string;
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
