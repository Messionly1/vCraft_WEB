// TASK-ADM-05 routes, mounted by adm.routes.ts.
import { Router } from 'express';
import { authenticate, requireRole } from '../../shared/auth/authenticate';
import { sysErrors } from '../../shared/http/sys.errors';
import { validate } from '../../shared/http/validate';
import * as controller from './adm.accounts.controller';
import { userParams } from './adm.accounts.schemas';
import { admErrors } from './adm.errors';
import { reasonInput } from './adm.schemas';

export const accountsRouter = Router();
const admin = requireRole('ADMIN');
const user = '/admin/users/:userId';
const validUserId = validate(
  { params: userParams },
  'ERR-SYS-01',
  sysErrors.messages['ERR-SYS-01'],
);

accountsRouter.get('/admin/users', authenticate('listUsers'), admin, controller.listUsers);
accountsRouter.post(
  user + '/lock',
  authenticate('lockUser'),
  admin,
  validUserId,
  validate({ body: reasonInput }, 'ERR-ADM-06', admErrors.messages['ERR-ADM-06']),
  controller.lockUser,
);
accountsRouter.post(
  user + '/unlock',
  authenticate('unlockUser'),
  admin,
  validUserId,
  controller.unlockUser,
);
