// Router của module PROD (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: prod.routes.ts → prod.controller.ts → prod.service.ts → prod.repository.ts (xem modules/_template).
import { Router } from 'express';
import * as controller from './prod.controller';

export const prodRouter = Router();

prodRouter.get('/categories', controller.listCategories);
prodRouter.get('/process-stages', controller.listProcessStages);
