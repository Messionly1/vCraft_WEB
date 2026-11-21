// Router của module ADM (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: adm.routes.ts → adm.controller.ts → adm.service.ts → adm.repository.ts (xem modules/_template).
import { Router } from 'express';
import { authenticate, requireRole } from '../../shared/auth/authenticate';
import { sysErrors } from '../../shared/http/sys.errors';
import { validate } from '../../shared/http/validate';
import * as controller from './adm.controller';
import { admErrors } from './adm.errors';
import { profileParams, reasonInput } from './adm.schemas';

export const admRouter = Router();

const profiles = '/admin/artisan-profiles';
const profile = profiles + '/:profileId';
const admin = requireRole('ADMIN');
const validProfileId = validate(
  { params: profileParams },
  'ERR-SYS-01',
  sysErrors.messages['ERR-SYS-01'],
);

admRouter.get(profiles, authenticate('listArtisanProfiles'), admin, controller.listArtisanProfiles);
admRouter.get(
  profile,
  authenticate('getArtisanProfile'),
  admin,
  validProfileId,
  controller.getArtisanProfile,
);
admRouter.post(
  profile + '/approve',
  authenticate('approveArtisanProfile'),
  admin,
  validProfileId,
  controller.approveArtisanProfile,
);
admRouter.post(
  profile + '/reject',
  authenticate('rejectArtisanProfile'),
  admin,
  validProfileId,
  validate({ body: reasonInput }, 'ERR-ADM-06', admErrors.messages['ERR-ADM-06']),
  controller.rejectArtisanProfile,
);

admRouter.get(
  '/me/artisan-profile',
  authenticate('getMyArtisanProfile'),
  requireRole('ARTISAN'),
  controller.getMyArtisanProfile,
);
