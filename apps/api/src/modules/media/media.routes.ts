// Router của module MEDIA (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: media.routes.ts → media.controller.ts → media.service.ts → media.repository.ts (xem modules/_template).
import { MediaContext } from '@prisma/client';
import { Router, type ErrorRequestHandler, type RequestHandler } from 'express';
import multer from 'multer';
import { authenticate } from '../../shared/auth/authenticate';
import { AppError } from '../../shared/http/errors';
import { deleteUnattachedMedia, getProtectedMedia, uploadMedia } from './media.controller';
import { mediaErrors } from './media.errors';
import { canUpload, UPLOAD_REQUEST_MESSAGES } from './media.service';
import { ensureDir, tempDirectory } from './media.storage';

export const mediaRouter = Router();

const MAX_FILES = 10;
const CONTEXTS = new Set<string>(Object.values(MediaContext));

const invalidRequest = (field: string, code: string, message: string) =>
  new AppError('ERR-MEDIA-01', UPLOAD_REQUEST_MESSAGES.invalid, {
    fields: [{ field, code, message }],
  });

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
  // Kiểm quyền theo ngữ cảnh TRƯỚC khi ghi tệp đầu tiên xuống đĩa. `context` là một trường của chính
  // multipart nên chỉ biết được khi nó đứng trước các tệp (web luôn gửi như vậy, shared/api/media.ts).
  // Client gửi `context` sau tệp thì tệp vẫn được ghi tạm, và service kiểm lại rồi xóa (controller `finally`).
  fileFilter: (req, _file, callback) => {
    const context: unknown = req.body?.context;
    if (context === undefined) return callback(null, true);
    if (typeof context !== 'string' || !CONTEXTS.has(context)) {
      return callback(invalidRequest('context', 'invalid_value', 'Ngữ cảnh tải tệp không hợp lệ.'));
    }
    if (!req.user || !canUpload(req.user, context as MediaContext)) {
      return callback(new AppError('ERR-AUTH-03', 'Bạn không có quyền thực hiện thao tác này.'));
    }
    callback(null, true);
  },
}).array('files', MAX_FILES);

/** Lỗi trong lúc đọc multipart (đặt ngay sau `upload`) */
const handleUploadError: ErrorRequestHandler = (error, _req, res, next) => {
  // Lỗi đã có mã (401 của authenticate, 403 / 400 từ fileFilter) đi tiếp nguyên vẹn
  if (error instanceof AppError) return next(error);
  if (error instanceof multer.MulterError) {
    if (error.code === 'LIMIT_FILE_COUNT') return next(mediaErrors.create('ERR-MEDIA-03'));
    if (error.code === 'LIMIT_FILE_SIZE') {
      res.status(413).json({ code: 'ERR-MEDIA-02', message: UPLOAD_REQUEST_MESSAGES.tooLarge });
      return;
    }
    return next(invalidRequest(error.field ?? 'files', error.code, error.message));
  }
  // Lỗi hệ thống tệp (đầy đĩa, không có quyền ghi…) là lỗi máy chủ → 500
  if (typeof error === 'object' && error !== null && 'syscall' in error) return next(error);
  // Còn lại là body multipart hỏng (thiếu boundary, bị cắt giữa chừng, "Unexpected end of form"…) → 400
  const message = error instanceof Error ? error.message : 'Malformed multipart body';
  next(invalidRequest('files', 'malformed_multipart', message));
};

mediaRouter.post('/media', authenticate('uploadMedia'), upload, handleUploadError, uploadMedia);
mediaRouter.delete('/media/:mediaId', authenticate('deleteUnattachedMedia'), deleteUnattachedMedia);
const authenticateMedia = authenticate('getProtectedMedia');
const authenticateMediaViewer: RequestHandler = (req, res, next) =>
  req.headers.authorization === undefined ? next() : authenticateMedia(req, res, next);

mediaRouter.get('/media/:mediaId/:variant', authenticateMediaViewer, getProtectedMedia);
