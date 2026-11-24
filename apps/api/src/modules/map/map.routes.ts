// Router của module MAP (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: map.routes.ts → map.controller.ts → map.service.ts; dữ liệu showroom lấy qua show/index.ts (design §3.3).
import { Router } from 'express';
import { validate } from '../../shared/http/validate';
import * as controller from './map.controller';
import { mapErrors } from './map.errors';
import { mapQuery } from './map.schemas';

export const mapRouter = Router();

mapRouter.get('/map/config', controller.getMapConfig);
mapRouter.get(
  '/map/workshops',
  validate({ query: mapQuery }, 'ERR-MAP-02', mapErrors.messages['ERR-MAP-02']),
  controller.listMapWorkshops,
);
