import { apiFetch, type Schemas } from '../../shared/api/client';

type ProductStatus = Schemas['ProductStatus'];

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
