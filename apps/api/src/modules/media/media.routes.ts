// Router của module MEDIA (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: media.routes.ts → media.controller.ts → media.service.ts → media.repository.ts (xem modules/_template).
import { Router, type ErrorRequestHandler, type RequestHandler } from 'express';
import multer from 'multer';
import { authenticate } from '../../shared/auth/authenticate';
import { AppError } from '../../shared/http/errors';
import { deleteUnattachedMedia, uploadMedia } from './media.controller';
import { mediaErrors } from './media.errors';
import { UPLOAD_REQUEST_MESSAGES } from './media.service';
import { ensureDir, tempDirectory } from './media.storage';

export const mediaRouter = Router();

const MAX_FILES = 10;
const upload = multer({
  defParamCharset: 'utf8',
  storage: multer.diskStorage({
    destination: (_req, _file, callback) => {
      const directory = tempDirectory();
      void ensureDir(directory).then(
        () => callback(null, directory),
        (error: Error) => callback(error, directory),
      );
    },
  }),
  limits: {
    files: MAX_FILES,
    fileSize: 25 * 1024 * 1024,
  },
}).array('files', MAX_FILES);

const readMultipart: RequestHandler = (req, res, next) => upload(req, res, next);
const handleUploadError: ErrorRequestHandler = (error, _req, res, next) => {
  if (!(error instanceof multer.MulterError)) return next(error);
  if (error.code === 'LIMIT_FILE_COUNT') return next(mediaErrors.create('ERR-MEDIA-03'));
  if (error.code === 'LIMIT_FILE_SIZE') {
    res.status(413).json({ code: 'ERR-MEDIA-02', message: UPLOAD_REQUEST_MESSAGES.tooLarge });
    return;
  }
  next(
    new AppError('ERR-MEDIA-01', UPLOAD_REQUEST_MESSAGES.invalid, {
      fields: [{ field: error.field ?? 'files', code: error.code, message: error.message }],
    }),
  );
};

mediaRouter.post(
  '/media',
  authenticate('uploadMedia'),
  readMultipart,
  handleUploadError,
  uploadMedia,
);
mediaRouter.delete('/media/:mediaId', authenticate('deleteUnattachedMedia'), deleteUnattachedMedia);
