// Router của module ADM (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: adm.routes.ts → adm.controller.ts → adm.service.ts → adm.repository.ts (xem modules/_template).
import { Router } from 'express';
import { authenticate, requireRole } from '../../shared/auth/authenticate';
import { getMyArtisanProfile } from './adm.controller';

export const admRouter = Router();

admRouter.get(
  '/me/artisan-profile',
  authenticate('getMyArtisanProfile'),
  requireRole('ARTISAN'),
  getMyArtisanProfile,
);
