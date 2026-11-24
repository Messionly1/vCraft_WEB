import type { Schemas } from '../../shared/api/client';

export function canRequestQuoteFromProduct(
  authStatus: 'loading' | 'guest' | 'authenticated',
  role: Schemas['Role'] | null,
): boolean {
  return authStatus !== 'loading' && (authStatus === 'guest' || role === 'BUYER');
}
