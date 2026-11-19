// Router của module HOME (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: home.routes.ts → home.controller.ts → home.service.ts → home.repository.ts (xem modules/_template).
import { Router } from 'express';

export const homeRouter = Router();
