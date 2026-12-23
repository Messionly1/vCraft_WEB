import type { AttachmentOwnerType, MediaAsset, MediaAttachment } from '@prisma/client';
import { z } from 'zod';
import { getAccessResolver, type AccessResolver } from './media.resolvers';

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

  async function canView(candidate: Viewer, candidates: AccessAsset['attachments']) {
    for (const { ownerType, ownerId } of candidates) {
      try {
        if ((await lookupResolver(ownerType)?.(candidate, ownerId)) === true) return true;
      } catch (error) {
        // Resolver lỗi thì không cấp quyền qua attachment đó (fail closed), xét attachment tiếp theo
        console.warn('[media] access resolver failed', ownerType, ownerId, error);
      }
    }
    return false;
  }

  if (!(await canView(viewer, attachments))) return null;
  // Chỉ dùng bộ đệm chung khi khách cũng xem được; chỉ ảnh tin tức (NEWS) mới có thể như vậy
  const publicCache =
    viewer === undefined ||
    (await canView(
      undefined,
      attachments.filter(({ ownerType }) => ownerType === 'NEWS'),
    ));
  return { asset, variant, publicCache };
}
