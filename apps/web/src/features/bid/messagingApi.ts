import { apiFetch, type Schemas } from '../../shared/api/client';

export function listBidMessages(bidId: string, before?: string, signal?: AbortSignal) {
  return apiFetch<Schemas['MessagePage']>(`/bids/${encodeURIComponent(bidId)}/messages`, {
    query: { before },
    signal,
  });
}

export function sendBidMessage(bidId: string, body: Schemas['MessageInput']) {
  return apiFetch<Schemas['Message']>(`/bids/${encodeURIComponent(bidId)}/messages`, {
    method: 'POST',
    body,
  });
}

export function getBidForConversation(bidId: string, signal?: AbortSignal) {
  return apiFetch<Schemas['BidDetail']>(`/bids/${encodeURIComponent(bidId)}`, { signal });
}
