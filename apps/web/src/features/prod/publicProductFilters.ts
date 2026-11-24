import { parsePageParam } from '../../shared/ui/pageRange';
import type { ListProductsQuery } from './api';

type ProductSort = NonNullable<ListProductsQuery['sort']>;

export type ProductFilters = Required<Omit<ListProductsQuery, 'q'>> & { q: string | undefined };

export function parseProductSort(sort: string | null): ProductSort {
  return sort === 'price_asc' || sort === 'price_desc' ? sort : 'newest';
}

export function parseProductFilters(params: URLSearchParams): ProductFilters {
  return {
    categoryId: params.get('categoryId') ?? '',
    showroomId: params.get('showroomId') ?? '',
    q: params.get('q')?.trim() || undefined,
    sort: parseProductSort(params.get('sort')),
    page: parsePageParam(params.get('page')),
  };
}

export function buildProductParams(filters: ProductFilters): URLSearchParams {
  const params = new URLSearchParams();
  if (filters.categoryId) params.set('categoryId', filters.categoryId);
  if (filters.showroomId) params.set('showroomId', filters.showroomId);
  const q = filters.q?.trim();
  if (q) params.set('q', q);
  if (filters.sort !== 'newest') params.set('sort', filters.sort);
  if (filters.page > 1) params.set('page', String(filters.page));
  return params;
}

export function isProductSearchTooShort(keyword: string | undefined): boolean {
  return keyword !== undefined && Array.from(keyword.trim()).length < 2;
}
