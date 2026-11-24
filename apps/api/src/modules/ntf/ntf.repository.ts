import { prisma } from '../../shared/db/prisma';
import { skipTake } from '../../shared/http/pagination';

export async function listByRecipient(
  recipientId: string,
  unreadOnly: boolean,
  page: number,
  size: number,
) {
  const where = { recipientId, ...(unreadOnly && { readAt: null }) };
  const total = await prisma.notification.count({ where });
  const pagination = skipTake(page, size);
  if (pagination.skip >= total) return { rows: [], total };
  const rows = await prisma.notification.findMany({
    where,
    orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
    ...pagination,
  });
  return { rows, total };
}

export function countUnread(recipientId: string) {
  return prisma.notification.count({ where: { recipientId, readAt: null } });
}

/** FR-NTF-04 "Tất cả": every notification still unread at the time of the call; returns the count. */
export async function markAllRead(recipientId: string): Promise<number> {
  const { count } = await prisma.notification.updateMany({
    where: { recipientId, readAt: null },
    data: { readAt: new Date() },
  });
  return count;
}

export async function markRead(recipientId: string, id: string) {
  const where = { id, recipientId };
  const [, row] = await prisma.$transaction([
    prisma.notification.updateMany({
      where: { ...where, readAt: null },
      data: { readAt: new Date() },
    }),
    prisma.notification.findUnique({ where }),
  ]);
  return row;
}
