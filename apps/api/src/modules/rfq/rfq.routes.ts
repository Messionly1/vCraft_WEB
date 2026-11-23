// Router của module RFQ (phụ trách: Huy). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: rfq.routes.ts → rfq.controller.ts → rfq.service.ts → rfq.repository.ts (xem modules/_template).
import { Router, type RequestHandler } from 'express';
import { authenticate, requireRole } from '../../shared/auth/authenticate';
import { validate } from '../../shared/http/validate';
import * as controller from './rfq.controller';
import { rfqErrors } from './rfq.errors';
import { createQuoteRequestBody, quoteRequestParams, updateQuoteRequestBody } from './rfq.schemas';

export const rfqRouter = Router();

const enforceAttachmentLimit: RequestHandler = (req, _res, next) => {
  if (Array.isArray(req.body?.attachmentIds) && req.body.attachmentIds.length > 5) {
    return next(rfqErrors.create('ERR-RFQ-04'));
  }
  next();
};

rfqRouter.post(
  '/quote-requests',
  authenticate('createQuoteRequest'),
  requireRole('BUYER'),
  enforceAttachmentLimit,
  validate({ body: createQuoteRequestBody }, 'ERR-RFQ-01', rfqErrors.messages['ERR-RFQ-01']),
  controller.createQuoteRequest,
);

rfqRouter.patch(
  '/quote-requests/:requestId',
  authenticate('updateQuoteRequest'),
  requireRole('BUYER'),
  enforceAttachmentLimit,
  validate(
    { params: quoteRequestParams, body: updateQuoteRequestBody },
    'ERR-RFQ-01',
    rfqErrors.messages['ERR-RFQ-01'],
  ),
  controller.updateQuoteRequest,
);

rfqRouter.delete(
  '/quote-requests/:requestId',
  authenticate('deleteQuoteRequest'),
  requireRole('BUYER'),
  validate({ params: quoteRequestParams }, 'ERR-RFQ-01', rfqErrors.messages['ERR-RFQ-01']),
  controller.deleteQuoteRequest,
);

rfqRouter.post(
  '/quote-requests/:requestId/publish',
  authenticate('publishQuoteRequest'),
  requireRole('BUYER'),
  validate({ params: quoteRequestParams }, 'ERR-RFQ-01', rfqErrors.messages['ERR-RFQ-01']),
  controller.publishQuoteRequest,
);
