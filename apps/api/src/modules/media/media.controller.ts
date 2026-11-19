import { rm } from 'node:fs/promises';
import type { Request, Response } from 'express';
import { AppError } from '../../shared/http/errors';
import { toFieldErrors } from '../../shared/http/validate';
import { uploadSchema } from './media.schemas';
import { deleteUnattached, UPLOAD_REQUEST_MESSAGES, uploadFiles } from './media.service';

export async function uploadMedia(req: Request, res: Response): Promise<void> {
  const files = Array.isArray(req.files) ? req.files : [];
  let results: Awaited<ReturnType<typeof uploadFiles>>;
  try {
    if (!req.user) throw new AppError('ERR-AUTH-01', 'Vui lòng đăng nhập để tiếp tục.');
    const parsed = uploadSchema.safeParse({ context: req.body?.context, files });
    if (!parsed.success) {
      throw new AppError('ERR-MEDIA-01', UPLOAD_REQUEST_MESSAGES.invalid, {
        fields: toFieldErrors(parsed.error),
      });
    }
    results = await uploadFiles(req.user, parsed.data.context, parsed.data.files);
  } finally {
    const removals = await Promise.allSettled(files.map(({ path }) => rm(path, { force: true })));
    for (const removal of removals) {
      if (removal.status === 'rejected')
        console.warn('[media] temporary upload cleanup', removal.reason);
    }
  }
  res.json({ results });
}

export async function deleteUnattachedMedia(
  req: Request<{ mediaId: string }>,
  res: Response,
): Promise<void> {
  if (!req.user) throw new AppError('ERR-AUTH-01', 'Vui lòng đăng nhập để tiếp tục.');
  await deleteUnattached(req.user.id, req.params.mediaId);
  res.sendStatus(204);
}
