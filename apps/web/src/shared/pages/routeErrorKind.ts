// Phân loại lỗi của router cho RouteErrorPage (SCR-15).

/** Messages browsers give when a lazy route's module (its JS chunk) cannot be fetched. */
const CHUNK_FAILED =
  /dynamically imported module|Importing a module script failed|error loading dynamically imported module|Unable to preload CSS|Failed to fetch/i;

/**
 * What a route error means for the visitor. `status` is set for router responses (404 for an
 * unknown path); `online` is `navigator.onLine`.
 */
export function routeErrorKind(
  error: unknown,
  status: number | undefined,
  online: boolean,
): 'not-found' | 'offline' | 'crash' {
  if (status === 404) return 'not-found';
  const message = error instanceof Error ? error.message : String(error ?? '');
  if (!online || CHUNK_FAILED.test(message)) return 'offline';
  return 'crash';
}
