import { apiFetch, type Schemas } from '../../shared/api/client';

const batchUrl = (id: string) => `/me/batches/${encodeURIComponent(id)}`;
const milestoneUrl = (batchId: string, milestoneId: string) =>
  `${batchUrl(batchId)}/milestones/${encodeURIComponent(milestoneId)}`;

export function listMyBatches(
  query: { page: number; status?: Schemas['BatchStatus']; productId?: string },
  signal?: AbortSignal,
) {
  return apiFetch<{ items: Schemas['MyBatchListItem'][]; meta: Schemas['PageMeta'] }>(
    '/me/batches',
    { query, signal },
  );
}

export function createBatch(body: Schemas['BatchInput']) {
  return apiFetch<Schemas['MyBatchDetail']>('/me/batches', { method: 'POST', body });
}

export function getMyBatch(id: string, signal?: AbortSignal) {
  return apiFetch<Schemas['MyBatchDetail']>(batchUrl(id), { signal });
}

export function updateBatch(id: string, body: Schemas['BatchUpdateInput']) {
  return apiFetch<Schemas['MyBatchDetail']>(batchUrl(id), { method: 'PATCH', body });
}

export function deleteBatch(id: string) {
  return apiFetch<void>(batchUrl(id), { method: 'DELETE' });
}

export function addBatchMilestone(id: string, body: Schemas['MilestoneInput']) {
  return apiFetch<Schemas['Milestone']>(`${batchUrl(id)}/milestones`, { method: 'POST', body });
}

export function updateBatchMilestone(
  id: string,
  milestoneId: string,
  body: Schemas['MilestoneInput'],
) {
  return apiFetch<Schemas['Milestone']>(milestoneUrl(id, milestoneId), { method: 'PATCH', body });
}

export function deleteBatchMilestone(id: string, milestoneId: string) {
  return apiFetch<void>(milestoneUrl(id, milestoneId), { method: 'DELETE' });
}

export function completeBatch(id: string) {
  return apiFetch<Schemas['MyBatchDetail']>(`${batchUrl(id)}/complete`, { method: 'POST' });
}

export function listProcessStages(signal?: AbortSignal) {
  return apiFetch<{ items: Schemas['ProcessStage'][] }>('/process-stages', { signal });
}
