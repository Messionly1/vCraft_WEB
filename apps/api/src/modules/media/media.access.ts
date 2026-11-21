import type { AttachmentOwnerType, MediaAsset, MediaAttachment } from '@prisma/client';
import { z } from 'zod';
import { getAccessResolver, type AccessResolver } from './index';

const protectedMediaParams = z.object({
  mediaId: z.uuid(),
  variant: z.enum(['thumb', 'medium', 'large', 'file']),
});

type Viewer = Parameters<AccessResolver>[0];
type AccessAsset = Pick<MediaAsset, 'kind' | 'visibility' | 'uploaderId'> & {
  attachments: readonly Pick<MediaAttachment, 'ownerType' | 'ownerId'>[];
  hasForeignKeyReference: boolean;
};

export async function decideMediaAccess<T extends AccessAsset>(
  params: unknown,
  viewer: Viewer,
  findAsset: (id: string) => Promise<T | null>,
  lookupResolver: (
    ownerType: AttachmentOwnerType,
  ) => AccessResolver | undefined = getAccessResolver,
) {
  const parsed = protectedMediaParams.safeParse(params);
  if (!parsed.success) return null;

  const { mediaId, variant } = parsed.data;
  const asset = await findAsset(mediaId);
  if (!asset || (asset.kind === 'PDF') !== (variant === 'file')) return null;
  if (asset.visibility === 'PUBLIC') return { asset, variant, publicCache: true };

  const { attachments } = asset;
  if (attachments.length === 0 && !asset.hasForeignKeyReference) {
    return viewer?.id === asset.uploaderId ? { asset, variant, publicCache: false } : null;
  }

  async function canView(candidate: Viewer) {
    for (const { ownerType, ownerId } of attachments) {
      if ((await lookupResolver(ownerType)?.(candidate, ownerId)) === true) return true;
    }
    return false;
  }

  if (!(await canView(viewer))) return null;
  // Chỉ dùng bộ đệm chung khi khách không đăng nhập cũng được xem.
  const publicCache = viewer === undefined || (await canView(undefined));
  return { asset, variant, publicCache };
}
