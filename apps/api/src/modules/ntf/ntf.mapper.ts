import type { Notification } from '@prisma/client';
import type { Schema } from '../../contract';

export function toNotification(row: Notification): Schema<'Notification'> {
  const { id, type, summary, targetType, targetId, quoteRequestId, readAt, createdAt } = row;
  return {
    id,
    type,
    summary,
    createdAt: createdAt.toISOString(),
    readAt: readAt?.toISOString() ?? null,
    ...(targetType &&
      targetId && {
        target: { type: targetType, id: targetId, ...(quoteRequestId && { quoteRequestId }) },
      }),
  };
}
