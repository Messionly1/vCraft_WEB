import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';

export const listNotificationsQuery = z.object({
  page: pageQuery.catch(1),
  // Optional and lenient: only the exact string "true" filters (the contract has no 400 here).
  unreadOnly: z
    .unknown()
    .optional()
    .transform((value) => value === 'true'),
});
export type ListNotificationsQuery = z.infer<typeof listNotificationsQuery>;

export const notificationParams = z.object({ notificationId: z.string().uuid() });
export type NotificationParams = z.infer<typeof notificationParams>;
