import type { Request, Response } from 'express';
import * as service from './rfq.service';
import type {
  CreateQuoteRequestBody,
  QuoteRequestParams,
  UpdateQuoteRequestBody,
} from './rfq.schemas';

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
