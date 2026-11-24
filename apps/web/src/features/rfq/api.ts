import { apiFetch, type Schemas } from '../../shared/api/client';

type RequestStatus = Schemas['QuoteRequestStatus'];
type BoardState = 'OPEN' | 'IN_PROGRESS' | 'CLOSED' | 'ALL';

const requestUrl = (id: string) => `/quote-requests/${encodeURIComponent(id)}`;

export function listQuoteRequests(
  query: { state: BoardState; categoryId?: string; page: number },
  signal?: AbortSignal,
) {
  return apiFetch<{
    items: Schemas['QuoteRequestSummary'][];
    meta: Schemas['PageMeta'];
  }>('/quote-requests', { query, signal });
}

export function getQuoteRequest(id: string, signal?: AbortSignal) {
  return apiFetch<Schemas['QuoteRequestDetail']>(requestUrl(id), { signal });
}

export function listRequestBids(
  id: string,
  signal?: AbortSignal,
  sort: 'first_submitted' | 'unit_price' | 'completion_date' | 'total_amount' = 'first_submitted',
) {
  return apiFetch<{ items: Schemas['BidCompareRow'][] }>(
    `/quote-requests/${encodeURIComponent(id)}/bids`,
    { query: { sort }, signal },
  );
}

export function acceptBids(id: string, body: Schemas['AcceptBidsInput']) {
  return apiFetch<Schemas['AcceptBidsResult']>(`${requestUrl(id)}/accept`, {
    method: 'POST',
    body,
  });
}

export function listMyQuoteRequests(
  query: { status?: RequestStatus; page: number },
  signal?: AbortSignal,
) {
  return apiFetch<{
    items: Schemas['MyQuoteRequestItem'][];
    meta: Schemas['PageMeta'];
  }>('/me/quote-requests', { query, signal });
}

export function createQuoteRequest(body: Schemas['QuoteRequestCreateInput']) {
  return apiFetch<Schemas['QuoteRequestDetail']>('/quote-requests', { method: 'POST', body });
}

export function updateQuoteRequest(id: string, body: Schemas['QuoteRequestUpdateInput']) {
  return apiFetch<Schemas['QuoteRequestDetail']>(requestUrl(id), { method: 'PATCH', body });
}

export function deleteQuoteRequest(id: string) {
  return apiFetch<void>(requestUrl(id), { method: 'DELETE' });
}

export function publishQuoteRequest(id: string) {
  return apiFetch<Schemas['QuoteRequestDetail']>(`${requestUrl(id)}/publish`, {
    method: 'POST',
  });
}

export function cancelQuoteRequest(id: string, reason?: string) {
  return apiFetch<Schemas['QuoteRequestDetail']>(`${requestUrl(id)}/cancel`, {
    method: 'POST',
    body: reason ? { reason } : undefined,
  });
}

export function listCategories(signal?: AbortSignal) {
  return apiFetch<{ items: Schemas['Category'][] }>('/categories', { signal });
}

export function listProcessStages(signal?: AbortSignal) {
  return apiFetch<{ items: Schemas['ProcessStage'][] }>('/process-stages', { signal });
}

export function listReferenceProducts(query?: string, signal?: AbortSignal) {
  return apiFetch<{ items: Schemas['ProductCard'][]; meta: Schemas['PageMeta'] }>('/products', {
    query: { q: query, page: 1, sort: 'newest' },
    signal,
  });
}

export function getProduct(id: string, signal?: AbortSignal) {
  return apiFetch<Schemas['ProductPublic']>(`/products/${encodeURIComponent(id)}`, { signal });
}

export function listDispatchBoard(query: { status?: RequestStatus; categoryId?: string; page: number }, signal?: AbortSignal) {
  return apiFetch<{ items: Schemas['DispatchItem'][]; meta: Schemas['PageMeta'] }>('/admin/quote-requests', { query, signal });
}

export function adminCancelQuoteRequest(id: string, reason: string) {
  return apiFetch<Schemas['DispatchItem']>(`/admin/quote-requests/${encodeURIComponent(id)}/cancel`, { method: 'POST', body: { reason } });
}

export function adminGetClosedRequestBids(id: string, signal?: AbortSignal) {
  return apiFetch<Schemas['AdminClosedRequest']>(`/admin/quote-requests/${encodeURIComponent(id)}/bids`, { signal });
}

export function adminListBidMessages(id: string, before?: string, signal?: AbortSignal) {
  return apiFetch<Schemas['MessagePage']>(`/admin/bids/${encodeURIComponent(id)}/messages`, { query: { before }, signal });
}

export function getQuoteRequestHistory(id: string, signal?: AbortSignal) {
  return apiFetch<{ items: Schemas['StatusHistoryItem'][] }>(`/quote-requests/${encodeURIComponent(id)}/history`, { signal });
}

export function getMyShowroom(signal?: AbortSignal) {
  return apiFetch<Schemas['MyShowroom']>('/me/showroom', { signal });
}

export function listMySubmittedBids(signal?: AbortSignal) {
  return apiFetch<{ items: Schemas['MyBidItem'][]; meta: Schemas['PageMeta'] }>('/me/bids', {
    query: { status: 'SUBMITTED', page: 1 },
    signal,
  });
}
