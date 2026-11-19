// Đổi mọi lỗi thành { code, message, details } (design §10.1). Không lộ stack trace (NFR-12.1).
import type { ErrorRequestHandler, RequestHandler } from 'express';
import { AppError } from './errors';
import { sysErrors } from './sys.errors';

export const notFoundHandler: RequestHandler = (_req, _res, next) => {
  next(sysErrors.create('ERR-SYS-01'));
};

export const errorHandler: ErrorRequestHandler = (err, _req, res, _next) => {
  let appError: AppError;
  let status: number;
  if (err instanceof AppError) {
    appError = err;
    status = err.status;
  } else if (isBodyParseError(err)) {
    // JSON hỏng / quá 1 MB: web không bao giờ gửi. Hợp đồng không có mã 400 dùng chung nên trả
    // ERR-SYS-03 với HTTP 400 để client biết lỗi do request.
    appError = sysErrors.create('ERR-SYS-03');
    status = 400;
  } else {
    console.error(err);
    appError = sysErrors.create('ERR-SYS-03');
    status = 500;
  }
  const retry = Number(appError.details?.retryAfterSeconds);
  if (status === 429 && retry > 0) res.setHeader('Retry-After', String(retry));
  res.status(status).json({
    code: appError.code,
    message: appError.message,
    ...(appError.details ? { details: appError.details } : {}),
  });
};

function isBodyParseError(err: unknown): boolean {
  const type =
    typeof err === 'object' && err !== null ? (err as { type?: string }).type : undefined;
  return type === 'entity.parse.failed' || type === 'entity.too.large';
}
