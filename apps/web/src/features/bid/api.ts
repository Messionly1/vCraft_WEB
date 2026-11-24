import { apiFetch, type Schemas } from '../../shared/api/client';

export function listMyBids(
  query: { status?: Schemas['BidStatus']; page: number },
  signal?: AbortSignal,
) {
  return apiFetch<{ items: Schemas['MyBidItem'][]; meta: Schemas['PageMeta'] }>('/me/bids', {
    query,
    signal,
  });
}

export function getQuoteRequestForBid(id: string, signal?: AbortSignal) {
  return apiFetch<Schemas['QuoteRequestDetail']>(`/quote-requests/${encodeURIComponent(id)}`, {
    signal,
  });
}

export function getBid(id: string, signal?: AbortSignal) {
  return apiFetch<Schemas['BidDetail']>(`/bids/${encodeURIComponent(id)}`, { signal });
}

export function submitBid(requestId: string, body: Schemas['BidInput']) {
  return apiFetch<Schemas['BidDetail']>(
    `/quote-requests/${encodeURIComponent(requestId)}/bids`,
    { method: 'POST', body },
  );
}

export function reviseBid(id: string, body: Schemas['BidRevisionInput']) {
  return apiFetch<Schemas['BidDetail']>(`/bids/${encodeURIComponent(id)}/versions`, {
    method: 'POST',
    body,
  });
}

export function withdrawBid(id: string) {
  return apiFetch<Schemas['BidDetail']>(`/bids/${encodeURIComponent(id)}/withdraw`, {
    method: 'POST',
  });
}

export function resubmitBid(id: string, body: Schemas['BidInput']) {
  return apiFetch<Schemas['BidDetail']>(`/bids/${encodeURIComponent(id)}/resubmit`, {
    method: 'POST',
    body,
  });
}
