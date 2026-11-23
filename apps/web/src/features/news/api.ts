import { apiFetch, type Schemas } from '../../shared/api/client';

type NewsType = Schemas['NewsType'];
type AdminItem = Schemas['NewsAdminItem'];
type Page<T> = { items: T[]; meta: Schemas['PageMeta'] };
const adminUrl = (id: string) => '/admin/news/' + encodeURIComponent(id);
export const adminPath = '/quan-tri/tin-tuc';
export const types: Record<NewsType, string> = {
  MATERIAL_PRICE: 'Giá nguyên vật liệu',
  POWER_OUTAGE: 'Lịch cúp điện',
  SUPPORT_POLICY: 'Chính sách hỗ trợ',
  EVENT: 'Sự kiện',
};
export function listNews(query: { type?: NewsType; page: number }, signal: AbortSignal) {
  return apiFetch<Page<Schemas['NewsListItem']>>('/news', { query, signal });
}
export function getNews(id: string, signal: AbortSignal) {
  return apiFetch<Schemas['NewsDetail']>('/news/' + encodeURIComponent(id), { signal });
}
export function listNewsAdmin(
  query: { page: number; type?: NewsType; status?: Schemas['NewsStatus'] },
  signal: AbortSignal,
) {
  return apiFetch<Page<AdminItem>>('/admin/news', { query, signal });
}
export function getNewsAdmin(id: string, signal: AbortSignal) {
  return apiFetch<AdminItem>(adminUrl(id), { signal });
}
export const createNews = (body: Schemas['NewsInput']) =>
  apiFetch<AdminItem>('/admin/news', { method: 'POST', body });
export const updateNews = (id: string, body: Schemas['NewsInput']) =>
  apiFetch<AdminItem>(adminUrl(id), { method: 'PATCH', body });
export const deleteNews = (id: string) => apiFetch<void>(adminUrl(id), { method: 'DELETE' });
export const setNewsPin = (id: string, isPinned: boolean) =>
  apiFetch<AdminItem>(adminUrl(id) + '/pin', { method: 'PUT', body: { isPinned } });
