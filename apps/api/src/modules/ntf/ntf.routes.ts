// Router của module NTF (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: ntf.routes.ts → ntf.controller.ts → ntf.service.ts → ntf.repository.ts (xem modules/_template).
import { Router } from 'express';
import { authenticate } from '../../shared/auth/authenticate';
import { validate } from '../../shared/http/validate';
import * as controller from './ntf.controller';
import { ntfErrors } from './ntf.errors';
import { listNotificationsQuery, notificationParams } from './ntf.schemas';

export const ntfRouter = Router();

ntfRouter.get(
  '/me/notifications',
  authenticate('listNotifications'),
  validate({ query: listNotificationsQuery }, 'ERR-NTF-01', ntfErrors.messages['ERR-NTF-01']),
  controller.listNotifications,
);

ntfRouter.get(
  '/me/notifications/unread-count',
  authenticate('getUnreadNotificationCount'),
  controller.getUnreadNotificationCount,
);

// Before /:notificationId/read so "read-all" is never parsed as an id.
ntfRouter.post(
  '/me/notifications/read-all',
  authenticate('markAllNotificationsRead'),
  controller.markAllNotificationsRead,
);

ntfRouter.post(
  '/me/notifications/:notificationId/read',
  authenticate('markNotificationRead'),
  validate({ params: notificationParams }, 'ERR-NTF-01', ntfErrors.messages['ERR-NTF-01']),
  controller.markNotificationRead,
);
