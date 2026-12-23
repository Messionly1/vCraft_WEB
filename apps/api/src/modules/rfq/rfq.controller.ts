import type { Request, Response } from 'express';
import * as service from './rfq.service';
import type {
  CreateQuoteRequestBody,
  ListQuoteRequestsQuery,
  QuoteRequestParams,
  UpdateQuoteRequestBody,
  ListMyQuoteRequestsQuery,
  CancelQuoteRequestBody,
  AcceptBidsBody,
  DispatchBoardQuery,
  AdminCancelBody,
  BidMessageParams,
  AdminMessagesQuery,
  AllotmentParams,
  AllotmentBatchParams,
  HandOverInput,
  ListMyAllotmentsQuery,
  ProgressInput,
} from './rfq.schemas';

function setReadCachePolicy(req: Request, res: Response): void {
  res.set('Cache-Control', req.user ? 'private, no-store' : 'no-cache');
}

export async function listQuoteRequests(req: Request, res: Response): Promise<void> {
  const { query } = res.locals.input as { query: ListQuoteRequestsQuery };
  const result = await service.listQuoteRequests(req.user, query);
  setReadCachePolicy(req, res);
  res.json(result);
}

export async function getQuoteRequest(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: QuoteRequestParams };
  const result = await service.getQuoteRequest(req.user, params.requestId);
  setReadCachePolicy(req, res);
  res.json(result);
}

export async function createQuoteRequest(_req: Request, res: Response): Promise<void> {
  const { body } = res.locals.input as { body: CreateQuoteRequestBody };
  const result = await service.createQuoteRequest(_req.user!.id, body);
  res.status(201).json(result);
}

export async function updateQuoteRequest(req: Request, res: Response): Promise<void> {
  const { params, body } = res.locals.input as {
    params: QuoteRequestParams;
    body: UpdateQuoteRequestBody;
  };
  const result = await service.updateQuoteRequest(req.user!.id, params.requestId, body);
  res.json(result);
}

export async function deleteQuoteRequest(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: QuoteRequestParams };
  await service.deleteQuoteRequest(req.user!.id, params.requestId);
  res.status(204).end();
}

export async function publishQuoteRequest(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: QuoteRequestParams };
  const result = await service.publishQuoteRequest(req.user!.id, params.requestId);
  res.json(result);
}

export async function cancelQuoteRequest(req: Request, res: Response): Promise<void> {
  const { params, body } = res.locals.input as {
    params: QuoteRequestParams;
    body: CancelQuoteRequestBody | undefined;
  };
  const result = await service.cancelQuoteRequest(req.user!.id, params.requestId, body);
  res.json(result);
}

export async function listMyQuoteRequests(req: Request, res: Response): Promise<void> {
  const { query } = res.locals.input as { query: ListMyQuoteRequestsQuery };
  const result = await service.listMyQuoteRequests(req.user!.id, query);
  res.set('Cache-Control', 'private, no-store');
  res.json(result);
}

export async function acceptBids(req: Request, res: Response): Promise<void> {
  const { params, body } = res.locals.input as {
    params: QuoteRequestParams;
    body: AcceptBidsBody;
  };
  res.json(await service.acceptBids(req.user!.id, params.requestId, body));
}

export async function listDispatchBoard(req: Request, res: Response): Promise<void> {
  const { query } = res.locals.input as { query: DispatchBoardQuery };
  res.json(await service.listDispatchBoard(query));
}

export async function adminCancelQuoteRequest(req: Request, res: Response): Promise<void> {
  const { params, body } = res.locals.input as {
    params: QuoteRequestParams;
    body: AdminCancelBody;
  };
  res.json(await service.adminCancelQuoteRequest(req.user!.id, params.requestId, body));
}

export async function adminGetClosedRequestBids(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: QuoteRequestParams };
  res.json(await service.adminGetClosedRequestBids(req.user!.id, params.requestId));
}

export async function adminListBidMessages(req: Request, res: Response): Promise<void> {
  const { params, query } = res.locals.input as {
    params: BidMessageParams;
    query: AdminMessagesQuery;
  };
  res.json(await service.adminListBidMessages(req.user!.id, params.bidId, query.before));
}

export async function getQuoteRequestHistory(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: QuoteRequestParams };
  res.json(await service.getQuoteRequestHistory(req.user!, params.requestId));
}

export async function listRequestAllotments(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: QuoteRequestParams };
  res.set('Cache-Control', 'private, no-store');
  res.json({ items: await service.listRequestAllotments(req.user!.id, params.requestId) });
}

export async function listMyAllotments(req: Request, res: Response): Promise<void> {
  const { query } = res.locals.input as { query: ListMyAllotmentsQuery };
  res.set('Cache-Control', 'private, no-store');
  res.json(await service.listMyAllotments(req.user!.id, query));
}

export async function getAllotment(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: AllotmentParams };
  res.set('Cache-Control', 'private, no-store');
  res.json(await service.getAllotment(req.user!, params.allotmentId));
}

export async function startAllotment(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: AllotmentParams };
  res.json(await service.startAllotment(req.user!.id, params.allotmentId));
}

export async function addAllotmentProgress(req: Request, res: Response): Promise<void> {
  const { params, body } = res.locals.input as { params: AllotmentParams; body: ProgressInput };
  res.json(await service.addAllotmentProgress(req.user!.id, params.allotmentId, body));
}

export async function linkAllotmentBatch(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: AllotmentBatchParams };
  res.json(
    await service.linkAllotmentBatch(
      req.user!.id,
      req.user!.showroomId,
      params.allotmentId,
      params.batchId,
    ),
  );
}

export async function unlinkAllotmentBatch(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: AllotmentBatchParams };
  res.json(await service.unlinkAllotmentBatch(req.user!.id, params.allotmentId, params.batchId));
}

export async function handOverAllotment(req: Request, res: Response): Promise<void> {
  const { params, body } = res.locals.input as {
    params: AllotmentParams;
    body: HandOverInput | undefined;
  };
  res.json(await service.handOverAllotment(req.user!.id, params.allotmentId, body));
}

export async function confirmAllotmentDelivery(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: AllotmentParams };
  res.json(await service.confirmAllotmentDelivery(req.user!.id, params.allotmentId));
}
