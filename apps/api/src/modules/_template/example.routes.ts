// MẪU – không được gắn vào app. Sao chép cấu trúc này khi viết module (design §3.1).
// Thứ tự middleware: authenticate | optionalAuth → requireRole → requireApprovedArtisan → validate → handler.
import { Router } from 'express';
import { authenticate, requireApprovedArtisan, requireRole } from '../../shared/auth/authenticate';
import { validate } from '../../shared/http/validate';
import * as controller from './example.controller';
import { exampleErrors } from './example.errors';
import { listExamplesQuery } from './example.schemas';

export const exampleRouter = Router();

// Tên handler trùng operationId trong openapi.yaml
exampleRouter.get(
  '/me/examples',
  authenticate('listMyExamples'),
  requireRole('ARTISAN'),
  requireApprovedArtisan,
  validate(
    { query: listExamplesQuery },
    'ERR-EXAMPLE-01',
    exampleErrors.messages['ERR-EXAMPLE-01'],
  ),
  controller.listMyExamples,
);
