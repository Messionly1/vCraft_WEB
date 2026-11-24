// Router của module AUTH (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: auth.routes.ts → auth.controller.ts → auth.service.ts → auth.repository.ts (xem modules/_template).
import { Router } from 'express';
import cookieParser from 'cookie-parser';
import { authenticate } from '../../shared/auth/authenticate';
import { rateLimit } from '../../shared/redis/rateLimit';
import * as controller from './auth.controller';

export const authRouter = Router();

authRouter.post(
  '/auth/register/buyer',
  rateLimit({
    prefix: 'rl:register:ip',
    limit: 5,
    windowSeconds: 3600,
  }),
  controller.registerBuyer,
);
authRouter.post('/auth/login', controller.login);
authRouter.post('/auth/refresh', cookieParser(), controller.refreshSession);
authRouter.post('/auth/logout', cookieParser(), controller.logout);
authRouter.get('/auth/me', authenticate('getMe'), controller.getMe);
authRouter.patch('/auth/me', authenticate('updateMe'), controller.updateMe);
authRouter.post(
  '/auth/change-password',
  authenticate('changePassword'),
  controller.changePassword,
);
