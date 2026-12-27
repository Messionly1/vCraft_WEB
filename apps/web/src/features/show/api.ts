import { apiFetch, type Schemas } from '../../shared/api/client';
import type { operations } from '../../shared/api/types.gen';

export function listShowrooms(
  query: { categoryId?: string; stageId?: string; page: number },
  signal: AbortSignal,
) {
  type Directory = operations['listShowrooms']['responses'][200]['content']['application/json'];
  return apiFetch<Directory>('/showrooms', { query, signal });
}

/** Key of a showroom in the prefetch cache (shared/lib/prefetch). */
export const showroomKey = (slug: string) => `showroom:${slug}`;

export const showroomPath = (slug: string) => `/showrooms/${encodeURIComponent(slug)}`;

export function getShowroom(slug: string, signal?: AbortSignal) {
  return apiFetch<Schemas['ShowroomPublic']>(showroomPath(slug), { signal });
}

export function listCategories(signal: AbortSignal) {
  return apiFetch<{ items: Schemas['Category'][] }>('/categories', { signal });
}

const path = '/me/showroom';
const certificatePath = (id: string) => `${path}/certificates/${encodeURIComponent(id)}`;

export function getMyShowroom(signal?: AbortSignal) {
  return apiFetch<Schemas['MyShowroom']>(path, { signal });
}

export function updateMyShowroom(body: Schemas['UpdateShowroomInput']) {
  return apiFetch<Schemas['MyShowroom']>(path, { method: 'PATCH', body });
}

export function addShowroomCertificate(body: Schemas['CertificateInput']) {
  return apiFetch<Schemas['Certificate']>(`${path}/certificates`, { method: 'POST', body });
}

export function updateShowroomCertificate(id: string, body: Schemas['CertificateInput']) {
  return apiFetch<Schemas['Certificate']>(certificatePath(id), { method: 'PATCH', body });
}

export function deleteShowroomCertificate(id: string) {
  return apiFetch<void>(certificatePath(id), { method: 'DELETE' });
}

export function setShowroomGallery(body: Schemas['GalleryInput']) {
  return apiFetch<Schemas['MyShowroom']>(`${path}/gallery`, { method: 'PUT', body });
}

export function setShowroomSpecialties(body: Schemas['SpecialtiesInput']) {
  return apiFetch<Schemas['MyShowroom']>(`${path}/specialties`, { method: 'PUT', body });
}

export function setShowroomLocation(body: Schemas['LocationInput']) {
  return apiFetch<Schemas['MyShowroom']>(`${path}/location`, { method: 'PUT', body });
}

export function setShowroomOpeningHours(body: Schemas['OpeningHoursInput']) {
  return apiFetch<Schemas['MyShowroom']>(`${path}/opening-hours`, { method: 'PUT', body });
}

export function setShowroomCollection(body: Schemas['CollectionInput']) {
  return apiFetch<Schemas['MyShowroom']>(`${path}/collection`, { method: 'PUT', body });
}

export function publishShowroom() {
  return apiFetch<Schemas['MyShowroom']>(`${path}/publish`, { method: 'POST' });
}

export function listProcessStages(signal?: AbortSignal) {
  return apiFetch<{ items: Schemas['ProcessStage'][] }>('/process-stages', { signal });
}
