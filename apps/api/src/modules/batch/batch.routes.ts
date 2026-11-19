// Router của module BATCH (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: batch.routes.ts → batch.controller.ts → batch.service.ts → batch.repository.ts (xem modules/_template).
import { Router } from 'express';

export const batchRouter = Router();
