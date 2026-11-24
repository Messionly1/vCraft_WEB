import type { Request, Response } from 'express';
import type { ListNotificationsQuery, NotificationParams } from './ntf.schemas';
import * as service from './ntf.service';

export async function listNotifications(req: Request, res: Response): Promise<void> {
  const { query } = res.locals.input as { query: ListNotificationsQuery };
  res.json(await service.listNotifications(req.user!.id, query));
}

export async function getUnreadNotificationCount(req: Request, res: Response): Promise<void> {
  res.json(await service.getUnreadNotificationCount(req.user!.id));
}

export async function markAllNotificationsRead(req: Request, res: Response): Promise<void> {
  res.json(await service.markAllNotificationsRead(req.user!.id));
}

export async function markNotificationRead(req: Request, res: Response): Promise<void> {
  const { params } = res.locals.input as { params: NotificationParams };
  res.json(await service.markNotificationRead(req.user!.id, params.notificationId));
}
