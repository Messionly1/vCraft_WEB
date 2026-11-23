import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as controller from './rfq.controller';
import * as service from './rfq.service';

vi.mock('./rfq.service', () => ({
  createQuoteRequest: vi.fn(),
  updateQuoteRequest: vi.fn(),
  deleteQuoteRequest: vi.fn(),
  publishQuoteRequest: vi.fn(),
}));

const buyerId = '00000000-0000-4000-8000-000000000001';
const requestId = '00000000-0000-4000-8000-000000000002';

function http(input: Record<string, unknown>) {
  const req = { user: { id: buyerId } } as Request;
  const res = {
    locals: { input },
    status: vi.fn(),
    json: vi.fn(),
    end: vi.fn(),
  } as unknown as Response;
  vi.mocked(res.status).mockReturnValue(res);
  return { req, res };
}

describe('RFQ-03 controllers', () => {
  beforeEach(() => vi.clearAllMocks());

  it('createQuoteRequest delegates the validated body and returns 201', async () => {
    const body = { title: 'Bản nháp' };
    const result = { id: requestId };
    vi.mocked(service.createQuoteRequest).mockResolvedValue(result as never);
    const { req, res } = http({ body });

    await controller.createQuoteRequest(req, res);

    expect(service.createQuoteRequest).toHaveBeenCalledWith(buyerId, body);
    expect(res.status).toHaveBeenCalledWith(201);
    expect(res.json).toHaveBeenCalledWith(result);
  });

  it('updateQuoteRequest delegates params, body and returns the service result', async () => {
    const body = { version: 1, quantity: 500 };
    const result = { id: requestId, version: 2 };
    vi.mocked(service.updateQuoteRequest).mockResolvedValue(result as never);
    const { req, res } = http({ params: { requestId }, body });

    await controller.updateQuoteRequest(req, res);

    expect(service.updateQuoteRequest).toHaveBeenCalledWith(buyerId, requestId, body);
    expect(res.json).toHaveBeenCalledWith(result);
  });

  it('deleteQuoteRequest delegates params and returns 204 with no body', async () => {
    vi.mocked(service.deleteQuoteRequest).mockResolvedValue(undefined);
    const { req, res } = http({ params: { requestId } });

    await controller.deleteQuoteRequest(req, res);

    expect(service.deleteQuoteRequest).toHaveBeenCalledWith(buyerId, requestId);
    expect(res.status).toHaveBeenCalledWith(204);
    expect(res.end).toHaveBeenCalledOnce();
  });

  it('publishQuoteRequest delegates params and returns the service result', async () => {
    const result = { id: requestId, status: 'SENT' };
    vi.mocked(service.publishQuoteRequest).mockResolvedValue(result as never);
    const { req, res } = http({ params: { requestId } });

    await controller.publishQuoteRequest(req, res);

    expect(service.publishQuoteRequest).toHaveBeenCalledWith(buyerId, requestId);
    expect(res.json).toHaveBeenCalledWith(result);
  });
});
