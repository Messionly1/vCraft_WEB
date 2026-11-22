// Router của module BATCH (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: batch.routes.ts → batch.controller.ts → batch.service.ts → batch.repository.ts (xem modules/_template).
import { Router, type RequestHandler } from 'express';
import type { z } from 'zod';
import { authenticate, requireApprovedArtisan, requireRole } from '../../shared/auth/authenticate';
import { AppError } from '../../shared/http/errors';
import * as media from '../media';
import { toFieldErrors, validate } from '../../shared/http/validate';
import * as controller from './batch.controller';
import { batchErrors } from './batch.errors';
import {
  batchInput,
  batchListQuery,
  batchParams,
  batchUpdateInput,
  milestoneInput,
  milestoneParams,
} from './batch.schemas';

export const batchRouter = Router();

const artisan = [requireRole('ARTISAN'), requireApprovedArtisan];
const batchPath = '/me/batches/:batchId';
const milestonesPath = `${batchPath}/milestones`;
const milestonePath = `${milestonesPath}/:milestoneId`;
const validateBatchId = validate(
  { params: batchParams },
  'ERR-BATCH-09',
  batchErrors.messages['ERR-BATCH-09'],
);
const validateMilestoneIds = validate(
  { params: milestoneParams },
  'ERR-BATCH-09',
  batchErrors.messages['ERR-BATCH-09'],
);

type BatchErrorCode = keyof typeof batchErrors.messages;

// Trường không có mã riêng (vd. note, version) vẫn trả mã `fallback` theo hợp đồng,
// nhưng thông báo chung nếu thông báo của `fallback` nói về trường khác.
function validateBody(
  schema: z.ZodType,
  fallback: BatchErrorCode,
  fieldCodes: Readonly<Record<string, BatchErrorCode>> = {},
  fallbackMessage?: string,
): RequestHandler {
  return (req, res, next) => {
    const result = schema.safeParse(req.body);
    if (!result.success) {
      const fields = toFieldErrors(result.error);
      const field = fields[0]?.field ?? '';
      const details = { fields };
      if (result.error.issues[0]?.path[0] === 'images') {
        if (
          field === 'images' &&
          (req.body?.images === undefined || fields[0]?.code === 'too_small')
        ) {
          return next(batchErrors.create('ERR-BATCH-03', { details }));
        }
        return next(media.invalidImageError(details));
      }
      const code = fieldCodes[field];
      if (!code && fallbackMessage) return next(new AppError(fallback, fallbackMessage, details));
      return next(batchErrors.create(code ?? fallback, { details }));
    }
    res.locals.input = { ...res.locals.input, body: result.data };
    next();
  };
}

const invalidBatchInput = 'Thông tin lô chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.';

const validateMilestoneBody = validateBody(
  milestoneInput.extend({ images: milestoneInput.shape.images.min(1) }),
  'ERR-BATCH-05',
  { performedDate: 'ERR-BATCH-04' },
);

batchRouter.get(
  '/me/batches',
  authenticate('listMyBatches'),
  ...artisan,
  validate({ query: batchListQuery }, 'ERR-BATCH-01', batchErrors.messages['ERR-BATCH-01']),
  controller.listMyBatches,
);
batchRouter.post(
  '/me/batches',
  authenticate('createBatch'),
  ...artisan,
  validateBody(
    batchInput,
    'ERR-BATCH-01',
    { quantity: 'ERR-BATCH-01', productId: 'ERR-BATCH-11', startDate: 'ERR-BATCH-02' },
    invalidBatchInput,
  ),
  controller.createBatch,
);
batchRouter.get(
  batchPath,
  authenticate('getMyBatch'),
  ...artisan,
  validateBatchId,
  controller.getMyBatch,
);
batchRouter.patch(
  batchPath,
  authenticate('updateBatch'),
  ...artisan,
  validateBatchId,
  validateBody(
    batchUpdateInput,
    'ERR-BATCH-01',
    { quantity: 'ERR-BATCH-01', startDate: 'ERR-BATCH-02' },
    invalidBatchInput,
  ),
  controller.updateBatch,
);
batchRouter.delete(
  batchPath,
  authenticate('deleteBatch'),
  ...artisan,
  validateBatchId,
  controller.deleteBatch,
);
batchRouter.post(
  milestonesPath,
  authenticate('addBatchMilestone'),
  ...artisan,
  validateBatchId,
  validateMilestoneBody,
  controller.addBatchMilestone,
);
batchRouter.patch(
  milestonePath,
  authenticate('updateBatchMilestone'),
  ...artisan,
  validateMilestoneIds,
  validateMilestoneBody,
  controller.updateBatchMilestone,
);
batchRouter.delete(
  milestonePath,
  authenticate('deleteBatchMilestone'),
  ...artisan,
  validateMilestoneIds,
  controller.deleteBatchMilestone,
);
batchRouter.post(
  `${batchPath}/complete`,
  authenticate('completeBatch'),
  ...artisan,
  validateBatchId,
  controller.completeBatch,
);
