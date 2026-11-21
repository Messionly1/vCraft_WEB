import type { Request, Response } from 'express';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import * as controller from './rfq.controller';
import * as service from './rfq.service';

vi.mock('./rfq.service', () => ({
  listQuoteRequests: vi.fn(),
  getQuoteRequest: vi.fn(),
  createQuoteRequest: vi.fn(),
  updateQuoteRequest: vi.fn(),
  deleteQuoteRequest: vi.fn(),
  publishQuoteRequest: vi.fn(),
  cancelQuoteRequest: vi.fn(),
  listMyQuoteRequests: vi.fn(),
}));

const buyerId = '00000000-0000-4000-8000-000000000001';
const requestId = '00000000-0000-4000-8000-000000000002';

function http(input: Record<string, unknown>, authenticated = true) {
  const req = { user: authenticated ? { id: buyerId } : undefined } as Request;
  const res = {
    locals: { input },
    status: vi.fn(),
    json: vi.fn(),
    end: vi.fn(),
    set: vi.fn(),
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

describe('RFQ-04 read controllers', () => {
  beforeEach(() => vi.clearAllMocks());

  it('delegates list query and marks an authenticated response private', async () => {
    const query = { state: 'OPEN' as const, page: 1 };
    const result = { items: [], meta: { page: 1, pageSize: 20, total: 0 } };
    vi.mocked(service.listQuoteRequests).mockResolvedValue(result);
    const { req, res } = http({ query });

    await controller.listQuoteRequests(req, res);

    expect(service.listQuoteRequests).toHaveBeenCalledWith(req.user, query);
    expect(res.set).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
    expect(res.json).toHaveBeenCalledWith(result);
  });

  describe('RFQ-05 cancellation and owner list controllers', () => {
    beforeEach(() => vi.clearAllMocks());

    it('delegates cancellation params, body and buyer id', async () => {
      const result = { id: requestId, status: 'CANCELLED' };
      vi.mocked(service.cancelQuoteRequest).mockResolvedValue(result as never);
      const { req, res } = http({ params: { requestId }, body: { reason: 'Không còn nhu cầu' } });

      await controller.cancelQuoteRequest(req, res);

      expect(service.cancelQuoteRequest).toHaveBeenCalledWith(
        buyerId,
        requestId,
        { reason: 'Không còn nhu cầu' },
      );
      expect(res.json).toHaveBeenCalledWith(result);
    });

    it('delegates owner list and disables caching', async () => {
      const query = { status: 'DRAFT' as const, page: 2 };
      const result = { items: [], meta: { page: 2, pageSize: 20, total: 0 } };
      vi.mocked(service.listMyQuoteRequests).mockResolvedValue(result);
      const { req, res } = http({ query });

      await controller.listMyQuoteRequests(req, res);

      expect(service.listMyQuoteRequests).toHaveBeenCalledWith(buyerId, query);
      expect(res.set).toHaveBeenCalledWith('Cache-Control', 'private, no-store');
      expect(res.json).toHaveBeenCalledWith(result);
    });
  });

  it('delegates detail and marks a Guest response public for 30 seconds', async () => {
    const result = { id: requestId, viewerClass: 'V8' };
    vi.mocked(service.getQuoteRequest).mockResolvedValue(result as never);
    const { req, res } = http({ params: { requestId } }, false);

    await controller.getQuoteRequest(req, res);

    expect(service.getQuoteRequest).toHaveBeenCalledWith(undefined, requestId);
    expect(res.set).toHaveBeenCalledWith('Cache-Control', 'public, max-age=30');
    expect(res.json).toHaveBeenCalledWith(result);
  });
});
