import { apiFetch, type AuthSession, type Schemas } from '../../shared/api/client';
import type { parseAccountsQuery } from './accounts';

export function listUsers(query: ReturnType<typeof parseAccountsQuery>, signal: AbortSignal) {
  return apiFetch<{ items: Schemas['UserAdminItem'][]; meta: Schemas['PageMeta'] }>(
    '/admin/users',
    { query, signal },
  );
}

export function lockUser(userId: string, body: Schemas['ReasonInput']) {
  return apiFetch<Schemas['UserAdminItem']>(`/admin/users/${encodeURIComponent(userId)}/lock`, {
    method: 'POST',
    body,
  });
}

export function unlockUser(userId: string, body: Schemas['UnlockInput']) {
  return apiFetch<Schemas['UserAdminItem']>(`/admin/users/${encodeURIComponent(userId)}/unlock`, {
    method: 'POST',
    body,
  });
}

const profilesPath = '/admin/artisan-profiles';
export type ProfileStatus = Schemas['ArtisanProfileStatus'];
export type FilterStatus = ProfileStatus | 'ALL';

export function registerArtisan(body: FormData) {
  return apiFetch<AuthSession>('/auth/register/artisan', { method: 'POST', body });
}

export function getMyArtisanProfile(signal: AbortSignal) {
  return apiFetch<Schemas['ArtisanProfileSelf']>('/me/artisan-profile', { signal });
}

export function listArtisanProfiles(
  query: { status?: FilterStatus; q?: string; page?: number },
  signal: AbortSignal,
) {
  return apiFetch<{ items: Schemas['ArtisanProfileListItem'][]; meta: Schemas['PageMeta'] }>(
    profilesPath,
    { query, signal },
  );
}

function profilePath(id: string) {
  return `${profilesPath}/${encodeURIComponent(id)}`;
}

export function getArtisanProfile(id: string, signal: AbortSignal) {
  return apiFetch<Schemas['ArtisanProfileAdminDetail']>(profilePath(id), { signal });
}

export function approveArtisanProfile(id: string) {
  return apiFetch<Schemas['ArtisanProfileListItem']>(`${profilePath(id)}/approve`, {
    method: 'POST',
  });
}

export function rejectArtisanProfile(id: string, body: Schemas['ReasonInput']) {
  return apiFetch<Schemas['ArtisanProfileListItem']>(`${profilePath(id)}/reject`, {
    method: 'POST',
    body,
  });
}

export function resubmitArtisanProfile(body: Schemas['ArtisanProfileInput']) {
  return apiFetch<Schemas['ArtisanProfileSelf']>('/me/artisan-profile/resubmit', {
    method: 'POST',
    body,
  });
}

export function createArtisanByAdmin(body: Schemas['AdminCreateArtisanInput']) {
  return apiFetch<Schemas['AdminCreateArtisanResult']>('/admin/artisans', { method: 'POST', body });
}

export function listAuditLogs(
  query: { page: number; from?: string; to?: string; actorId?: string; action?: string },
  signal: AbortSignal,
) {
  return apiFetch<{ items: Schemas['AuditLogItem'][]; meta: Schemas['PageMeta'] }>(
    '/admin/audit-logs',
    { query, signal },
  );
}
