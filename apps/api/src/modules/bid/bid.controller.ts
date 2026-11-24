import type { Request, Response } from 'express';
import type {
  BidInput,
  BidParams,
  BidRevisionInput,
  MessageInput,
  MessageListQuery,
  MyBidListQuery,
  RequestBidListQuery,
  RequestBidParams,
} from './bid.schemas';
import * as service from './bid.service';

export async function submitBid(req: Request, res: Response): Promise<void> {
  const { body } = res.locals.input as { body: BidInput };
  const { requestId } = req.params as RequestBidParams;
  const result = await service.submitBid(req.user!.id, requestId, body);
  res.status(201).json(result);
}

export async function reviseBid(req: Request, res: Response): Promise<void> {
  const { body } = res.locals.input as { body: BidRevisionInput };
  const { bidId } = req.params as BidParams;
  const result = await service.reviseBid(req.user!.id, bidId, body);
  res.status(201).json(result);
}

export async function resubmitBid(req: Request, res: Response): Promise<void> {
  const { body } = res.locals.input as { body: BidInput };
  const { bidId } = req.params as BidParams;
  res.json(await service.resubmitBid(req.user!.id, bidId, body));
}

export async function withdrawBid(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: BidParams };
  res.json(await service.withdrawBid(req.user!.id, params.bidId));
}

export async function listRequestBids(req: Request, res: Response): Promise<void> {
  const { params, query } = res.locals.input as {
    params: RequestBidParams;
    query: RequestBidListQuery;
  };
  res.set('Cache-Control', 'private, no-store');
  res.json(await service.listRequestBids(req.user!.id, params.requestId, query));
}

export async function getBid(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: BidParams };
  res.set('Cache-Control', 'private, no-store');
  res.json(await service.getBid(req.user!, params.bidId));
}

export async function listMyBids(req: Request, res: Response): Promise<void> {
  const { query } = res.locals.input as { query: MyBidListQuery };
  res.set('Cache-Control', 'private, no-store');
  res.json(await service.listMyBids(req.user!.id, query));
}

export async function listBidMessages(req: Request, res: Response): Promise<void> {
  const { params, query } = res.locals.input as { params: BidParams; query: MessageListQuery };
  res.set('Cache-Control', 'private, no-store');
  res.json(await service.listBidMessages(req.user!, params.bidId, query));
}

export async function sendBidMessage(req: Request, res: Response): Promise<void> {
  const { body } = res.locals.input as { body: MessageInput };
  const { bidId } = req.params as BidParams;
  res.status(201).json(await service.sendBidMessage(req.user!, bidId, body));
}
