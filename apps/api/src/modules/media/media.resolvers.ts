// Access-rule registry for protected media (design §7.5). Kept out of index.ts so that
// media.access can read it without importing the module barrel (which re-exports media.service).
import type { AttachmentOwnerType } from '@prisma/client';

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
