import type { Request, Response } from 'express';
import * as service from './adm.accounts.service';
import { listUsersQuery, unlockInput } from './adm.accounts.schemas';

// `userId` was checked by validUserId; a later `validate` replaces res.locals.input, so read req.params.
const userId = (req: Request) => String(req.params.userId);

export async function listUsers(req: Request, res: Response) {
  res.json(await service.listUsers(listUsersQuery.parse(req.query)));
}

export async function lockUser(req: Request, res: Response) {
  const { reason } = (res.locals.input as { body: { reason: string } }).body;
  res.json(await service.lockUser(req.user!.id, userId(req), reason));
}

export async function unlockUser(req: Request, res: Response) {
  const { note } = unlockInput.parse(req.body ?? {});
  res.json(await service.unlockUser(req.user!.id, userId(req), note));
}
