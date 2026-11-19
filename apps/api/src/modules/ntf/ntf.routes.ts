// Router của module NTF (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: ntf.routes.ts → ntf.controller.ts → ntf.service.ts → ntf.repository.ts (xem modules/_template).
import { Router } from 'express';

export const ntfRouter = Router();
