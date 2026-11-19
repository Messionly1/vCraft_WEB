// Router của module AUTH (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: auth.routes.ts → auth.controller.ts → auth.service.ts → auth.repository.ts (xem modules/_template).
import { Router } from 'express';

export const authRouter = Router();
