// Router của module MAP (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: map.routes.ts → map.controller.ts → map.service.ts → map.repository.ts (xem modules/_template).
import { Router } from 'express';

export const mapRouter = Router();
