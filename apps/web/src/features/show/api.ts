import { apiFetch, type Schemas } from '../../shared/api/client';
import type { operations } from '../../shared/api/types.gen';

export function listShowrooms(
  query: { categoryId?: string; stageId?: string; page: number },
  signal: AbortSignal,
) {
  type Directory = operations['listShowrooms']['responses'][200]['content']['application/json'];
  return apiFetch<Directory>('/showrooms', { query, signal });
}

export function getShowroom(slug: string, signal: AbortSignal) {
  return apiFetch<Schemas['ShowroomPublic']>(`/showrooms/${encodeURIComponent(slug)}`, { signal });
}

export function listCategories(signal: AbortSignal) {
  return apiFetch<{ items: Schemas['Category'][] }>('/categories', { signal });
}

export function listProcessStages(signal: AbortSignal) {
  return apiFetch<{ items: Schemas['ProcessStage'][] }>('/process-stages', { signal });
}
