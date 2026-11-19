// Router của module SHOW (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: show.routes.ts → show.controller.ts → show.service.ts → show.repository.ts (xem modules/_template).
import { Router } from 'express';

export const showRouter = Router();
