// Router của module RFQ (phụ trách: Huy). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: rfq.routes.ts → rfq.controller.ts → rfq.service.ts → rfq.repository.ts (xem modules/_template).
import { Router, type RequestHandler } from 'express';
import { authenticate, optionalAuth, requireRole } from '../../shared/auth/authenticate';
import { validate } from '../../shared/http/validate';
import * as media from '../media';
import * as controller from './rfq.controller';
import { rfqErrors } from './rfq.errors';
import {
  createQuoteRequestBody,
  acceptBidsBody,
  cancelQuoteRequestBody,
  listQuoteRequestsQuery,
  listMyQuoteRequestsQuery,
  quoteRequestParams,
  updateQuoteRequestBody,
  dispatchBoardQuery,
  adminCancelBody,
  bidMessageParams,
  adminMessagesQuery,
} from './rfq.schemas';
import * as service from './rfq.service';

export const rfqRouter = Router();

rfqRouter.get(
  '/admin/quote-requests',
  authenticate('listDispatchBoard'),
  requireRole('ADMIN'),
  validate({ query: dispatchBoardQuery }, 'ERR-RFQ-01', rfqErrors.messages['ERR-RFQ-01']),
  controller.listDispatchBoard,
);

rfqRouter.post(
  '/admin/quote-requests/:requestId/cancel',
  authenticate('adminCancelQuoteRequest'),
  requireRole('ADMIN'),
  validate({ params: quoteRequestParams, body: adminCancelBody }, 'ERR-RFQ-14', rfqErrors.messages['ERR-RFQ-14']),
  controller.adminCancelQuoteRequest,
);

rfqRouter.get(
  '/admin/quote-requests/:requestId/bids',
  authenticate('adminGetClosedRequestBids'),
  requireRole('ADMIN'),
  validate({ params: quoteRequestParams }, 'ERR-RFQ-15', rfqErrors.messages['ERR-RFQ-15']),
  controller.adminGetClosedRequestBids,
);

rfqRouter.get(
  '/admin/bids/:bidId/messages',
  authenticate('adminListBidMessages'),
  requireRole('ADMIN'),
  validate({ params: bidMessageParams, query: adminMessagesQuery }, 'ERR-BID-10', rfqErrors.messages['ERR-RFQ-15']),
  controller.adminListBidMessages,
);

rfqRouter.get(
  '/quote-requests/:requestId/history',
  authenticate('getQuoteRequestHistory'),
  requireRole('BUYER', 'ARTISAN', 'ADMIN'),
  validate({ params: quoteRequestParams }, 'ERR-RFQ-15', rfqErrors.messages['ERR-RFQ-15']),
  controller.getQuoteRequestHistory,
);

media.registerAccessResolver('QUOTE_REQUEST', service.canAccessAttachments);

const enforceAttachmentLimit: RequestHandler = (req, _res, next) => {
  if (Array.isArray(req.body?.attachmentIds) && req.body.attachmentIds.length > 5) {
    return next(rfqErrors.create('ERR-RFQ-04'));
  }
  next();
};

rfqRouter.get(
  '/quote-requests',
  optionalAuth,
  validate({ query: listQuoteRequestsQuery }, 'ERR-RFQ-01', rfqErrors.messages['ERR-RFQ-01']),
  controller.listQuoteRequests,
);

rfqRouter.get(
  '/quote-requests/:requestId',
  optionalAuth,
  validate({ params: quoteRequestParams }, 'ERR-RFQ-15', rfqErrors.messages['ERR-RFQ-15']),
  controller.getQuoteRequest,
);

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
  '/quote-requests/:requestId/accept',
  authenticate('acceptBids'),
  requireRole('BUYER'),
  validate(
    { params: quoteRequestParams, body: acceptBidsBody },
    'ERR-RFQ-01',
    rfqErrors.messages['ERR-RFQ-01'],
  ),
  controller.acceptBids,
);

rfqRouter.post(
  '/quote-requests/:requestId/publish',
  authenticate('publishQuoteRequest'),
  requireRole('BUYER'),
  validate({ params: quoteRequestParams }, 'ERR-RFQ-01', rfqErrors.messages['ERR-RFQ-01']),
  controller.publishQuoteRequest,
);

rfqRouter.post(
  '/quote-requests/:requestId/cancel',
  authenticate('cancelQuoteRequest'),
  requireRole('BUYER'),
  validate(
    { params: quoteRequestParams, body: cancelQuoteRequestBody.optional() },
    'ERR-RFQ-01',
    rfqErrors.messages['ERR-RFQ-01'],
  ),
  controller.cancelQuoteRequest,
);

rfqRouter.get(
  '/me/quote-requests',
  authenticate('listMyQuoteRequests'),
  requireRole('BUYER'),
  validate(
    { query: listMyQuoteRequestsQuery },
    'ERR-RFQ-01',
    rfqErrors.messages['ERR-RFQ-01'],
  ),
  controller.listMyQuoteRequests,
);
