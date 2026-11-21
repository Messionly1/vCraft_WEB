import { createReadStream } from 'node:fs';
import { rm } from 'node:fs/promises';
import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../shared/http/errors';
import { toFieldErrors } from '../../shared/http/validate';
import { mediaErrors } from './media.errors';
import { uploadSchema } from './media.schemas';
import {
  deleteUnattached,
  resolveProtectedMedia,
  UPLOAD_REQUEST_MESSAGES,
  uploadFiles,
} from './media.service';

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

export async function getProtectedMedia(
  req: Request<{ mediaId: string; variant: string }>,
  res: Response,
  next: NextFunction,
): Promise<void> {
  const file = await resolveProtectedMedia(req.params, req.user);
  if (res.destroyed) return;

  const stream = createReadStream(file.path);
  res.once('close', () => stream.destroy());
  stream.once('error', (error: NodeJS.ErrnoException) => {
    if (res.headersSent) return next(error);
    res.removeHeader('Content-Type');
    res.removeHeader('Content-Disposition');
    res.set('Cache-Control', 'private, no-store');
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') {
      console.warn('[media] protected file missing', req.params.mediaId, req.params.variant);
      return next(mediaErrors.create('ERR-MEDIA-06'));
    }
    next(error);
  });
  stream.once('open', () => {
    if (res.destroyed) return;
    res.set({
      'Content-Type': file.contentType,
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': file.cacheControl,
    });
    if (file.disposition) res.set('Content-Disposition', file.disposition);
    stream.pipe(res);
  });
}
