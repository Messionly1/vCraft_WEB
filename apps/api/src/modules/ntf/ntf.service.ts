import type { Schema } from '../../contract';
import { PAGE_SIZE, toPage } from '../../shared/http/pagination';
import { ntfErrors } from './ntf.errors';
import { toNotification } from './ntf.mapper';
import * as repository from './ntf.repository';
import type { ListNotificationsQuery } from './ntf.schemas';

export async function listNotifications(
  recipientId: string,
  { page, unreadOnly }: ListNotificationsQuery,
) {
  const size = PAGE_SIZE.notifications;
  const { rows, total } = await repository.listByRecipient(recipientId, unreadOnly, page, size);
  return toPage(rows.map(toNotification), total, page, size);
}

export async function getUnreadNotificationCount(
  recipientId: string,
): Promise<Schema<'UnreadCount'>> {
  return { count: await repository.countUnread(recipientId) };
}

export async function markAllNotificationsRead(
  recipientId: string,
): Promise<Schema<'UnreadCount'>> {
  await repository.markAllRead(recipientId);
  // Notifications created after the update stay unread (FR-NTF-04).
  return { count: await repository.countUnread(recipientId) };
}

export async function markNotificationRead(recipientId: string, id: string) {
  const row = await repository.markRead(recipientId, id);
  if (!row) throw ntfErrors.create('ERR-NTF-01');
  return toNotification(row);
}
