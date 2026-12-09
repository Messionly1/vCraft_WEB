import { apiFetch, type Schemas } from '../../shared/api/client';
import type { operations } from '../../shared/api/types.gen';

type ProductStatus = Schemas['ProductStatus'];
type ListProducts = operations['listProducts'];
type GetProduct = operations['getProduct'];

export type ListProductsQuery = NonNullable<ListProducts['parameters']['query']>;

export function listProducts(query: ListProductsQuery, signal?: AbortSignal) {
  return apiFetch<ListProducts['responses'][200]['content']['application/json']>('/products', {
    query,
    signal,
  });
}

/** Key of a product in the prefetch cache (shared/lib/prefetch). */
export const productKey = (id: string) => `product:${id}`;

export function getProduct(
  id: GetProduct['parameters']['path']['productId'],
  signal?: AbortSignal,
) {
  return apiFetch<GetProduct['responses'][200]['content']['application/json']>(
    `/products/${encodeURIComponent(id)}`,
    { signal },
  );
}

export function listCategories(signal?: AbortSignal) {
  return apiFetch<{ items: Schemas['Category'][] }>('/categories', { signal });
}

export function listMyProducts(
  query: { status?: ProductStatus; page: number },
  signal?: AbortSignal,
) {
  return apiFetch<{ items: Schemas['MyProductListItem'][]; meta: Schemas['PageMeta'] }>(
    '/me/products',
    { query, signal },
  );
}

const productUrl = (id: string) => `/me/products/${encodeURIComponent(id)}`;

export function getMyProduct(id: string, signal?: AbortSignal) {
  return apiFetch<Schemas['MyProduct']>(productUrl(id), { signal });
}

export function createProduct(body: Schemas['ProductInput']) {
  return apiFetch<Schemas['MyProduct']>('/me/products', { method: 'POST', body });
}

export function updateProduct(id: string, body: Schemas['ProductUpdateInput']) {
  return apiFetch<Schemas['MyProduct']>(productUrl(id), { method: 'PATCH', body });
}

export function deleteProduct(id: string) {
  return apiFetch<void>(productUrl(id), { method: 'DELETE' });
}
