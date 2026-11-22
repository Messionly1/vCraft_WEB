import { apiFetch, type Schemas } from '../../shared/api/client';

export function getBatchTrace(code: string, signal?: AbortSignal) {
  return apiFetch<Schemas['BatchTrace']>(
    `/trace/${encodeURIComponent(code.trim().toUpperCase())}`,
    { signal },
  );
}
