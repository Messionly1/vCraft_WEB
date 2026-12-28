// Router của module BID (phụ trách: Huy). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: bid.routes.ts → bid.controller.ts → bid.service.ts → bid.repository.ts (xem modules/_template).
import { Router, type RequestHandler } from 'express';
import { authenticate, requireApprovedArtisan, requireRole } from '../../shared/auth/authenticate';
import { rateLimit } from '../../shared/redis/rateLimit';
import { validate } from '../../shared/http/validate';
import * as media from '../media';
import * as controller from './bid.controller';
import { bidErrors } from './bid.errors';
import {
  bidInput,
  bidParams,
  bidRevisionInput,
  messageInput,
  messageListQuery,
  myBidListQuery,
  requestBidListQuery,
  requestBidParams,
} from './bid.schemas';
import * as service from './bid.service';

export const bidRouter = Router();

media.registerAccessResolver('BID_VERSION', service.canAccessAttachments);
media.registerAccessResolver('MESSAGE', service.canAccessMessageAttachments);

const enforceSampleImageLimit: RequestHandler = (req, _res, next) => {
  if (Array.isArray(req.body?.sampleImages) && req.body.sampleImages.length > 5) {
    return next(bidErrors.create('ERR-BID-13'));
  }
  next();
};

bidRouter.get(
  '/quote-requests/:requestId/bids',
  authenticate('listRequestBids'),
  requireRole('BUYER'),
  validate(
    { params: requestBidParams, query: requestBidListQuery },
    'ERR-RFQ-15',
    'Không tìm thấy yêu cầu báo giá.',
  ),
  controller.listRequestBids,
);

bidRouter.post(
  '/quote-requests/:requestId/bids',
  authenticate('submitBid'),
  requireRole('ARTISAN'),
  requireApprovedArtisan,
  enforceSampleImageLimit,
  validate({ params: requestBidParams }, 'ERR-RFQ-15', 'Không tìm thấy yêu cầu báo giá.'),
  validate({ body: bidInput }, 'ERR-BID-01', bidErrors.messages['ERR-BID-01']),
  controller.submitBid,
);

bidRouter.get(
  '/me/bids',
  authenticate('listMyBids'),
  requireRole('ARTISAN'),
  requireApprovedArtisan,
  validate({ query: myBidListQuery }, 'ERR-BID-01', bidErrors.messages['ERR-BID-01']),
  controller.listMyBids,
);

bidRouter.get(
  '/bids/:bidId',
  authenticate('getBid'),
  requireRole('BUYER', 'ARTISAN'),
  requireApprovedArtisan,
  validate({ params: bidParams }, 'ERR-BID-10', bidErrors.messages['ERR-BID-10']),
  controller.getBid,
);

bidRouter.post(
  '/bids/:bidId/versions',
  authenticate('reviseBid'),
  requireRole('ARTISAN'),
  requireApprovedArtisan,
  enforceSampleImageLimit,
  validate({ params: bidParams }, 'ERR-BID-10', bidErrors.messages['ERR-BID-10']),
  validate({ body: bidRevisionInput }, 'ERR-BID-01', bidErrors.messages['ERR-BID-01']),
  controller.reviseBid,
);

bidRouter.post(
  '/bids/:bidId/withdraw',
  authenticate('withdrawBid'),
  requireRole('ARTISAN'),
  requireApprovedArtisan,
  validate({ params: bidParams }, 'ERR-BID-10', bidErrors.messages['ERR-BID-10']),
  controller.withdrawBid,
);

bidRouter.post(
  '/bids/:bidId/resubmit',
  authenticate('resubmitBid'),
  requireRole('ARTISAN'),
  requireApprovedArtisan,
  enforceSampleImageLimit,
  validate({ params: bidParams }, 'ERR-BID-10', bidErrors.messages['ERR-BID-10']),
  validate({ body: bidInput }, 'ERR-BID-01', bidErrors.messages['ERR-BID-01']),
  controller.resubmitBid,
);

bidRouter.get(
  '/bids/:bidId/messages',
  authenticate('listBidMessages'),
  requireRole('BUYER', 'ARTISAN'),
  requireApprovedArtisan,
  validate(
    { params: bidParams, query: messageListQuery },
    'ERR-BID-10',
    bidErrors.messages['ERR-BID-10'],
  ),
  controller.listBidMessages,
);

bidRouter.post(
  '/bids/:bidId/messages',
  authenticate('sendBidMessage'),
  requireRole('BUYER', 'ARTISAN'),
  requireApprovedArtisan,
  rateLimit({
    prefix: 'rl:bid-message:user',
    limit: 30,
    windowSeconds: 600,
    keyOf: (req) => req.user?.id ?? 'unknown',
  }),
  validate({ params: bidParams }, 'ERR-BID-10', bidErrors.messages['ERR-BID-10']),
  validate({ body: messageInput }, 'ERR-BID-12', bidErrors.messages['ERR-BID-12']),
  controller.sendBidMessage,
);
