import { apiFetch, type Schemas } from '../../shared/api/client';
import type { operations } from '../../shared/api/types.gen';

export type Notification = Schemas['Notification'];
type ListOperation = operations['listNotifications'];
export type NotificationPage = ListOperation['responses'][200]['content']['application/json'];

export function listNotifications(
  query: ListOperation['parameters']['query'],
  signal: AbortSignal,
) {
  return apiFetch<NotificationPage>('/me/notifications', { query, signal });
}

export function getUnreadNotificationCount(signal: AbortSignal) {
  return apiFetch<Schemas['UnreadCount']>('/me/notifications/unread-count', { signal });
}

export function markNotificationRead(id: string) {
  return apiFetch<Notification>(`/me/notifications/${encodeURIComponent(id)}/read`, {
    method: 'POST',
  });
}

export function markAllNotificationsRead() {
  return apiFetch<Schemas['UnreadCount']>('/me/notifications/read-all', { method: 'POST' });
}

// Both the page and the dropdown can change the inbox while the bell is mounted.
export const inboxChanges = new EventTarget();
