import { ApiError } from './client';

export function fieldErrors(error: unknown): Record<string, string> {
  if (!(error instanceof ApiError) || !Array.isArray(error.details?.fields)) return {};

  const fields: Record<string, string> = {};
  for (const entry of error.details.fields) {
    if (typeof entry !== 'object' || entry === null) continue;
    const { field, message } = entry as { field?: unknown; message?: unknown };
    if (typeof field === 'string' && typeof message === 'string') {
      const name = field.split(/\.|\[/, 1)[0];
      if (name) fields[name] ??= message;
    }
  }
  return fields;
}
