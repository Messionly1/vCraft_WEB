import { apiFetch, type Schemas } from '../../shared/api/client';

export const tracePath = (code: string) =>
  `/trace/${encodeURIComponent(code.trim().toUpperCase())}`;

export function getBatchTrace(code: string, signal?: AbortSignal) {
  return apiFetch<Schemas['BatchTrace']>(tracePath(code), { signal });
}
