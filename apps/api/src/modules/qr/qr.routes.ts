// Router của module QR (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: qr.routes.ts → qr.controller.ts → qr.service.ts → qr.repository.ts (xem modules/_template).
import { Router } from 'express';
import { z } from 'zod';
import { validate } from '../../shared/http/validate';
import { getBatchTrace } from './qr.controller';
import { qrErrors } from './qr.errors';

export const qrRouter = Router();

const traceParams = z.object({
  batchCode: z
    .string()
    .length(14)
    .regex(/^CS-[23456789A-HJKMNP-Z]{5}-[23456789A-HJKMNP-Z]{5}$/i)
    .toUpperCase(),
});

qrRouter.get(
  '/trace/:batchCode',
  validate({ params: traceParams }, 'ERR-QR-01', qrErrors.messages['ERR-QR-01']),
  getBatchTrace,
);
