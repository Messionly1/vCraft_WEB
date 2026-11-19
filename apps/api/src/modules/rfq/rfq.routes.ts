// Router của module RFQ (phụ trách: Huy). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: rfq.routes.ts → rfq.controller.ts → rfq.service.ts → rfq.repository.ts (xem modules/_template).
import { Router } from 'express';

export const rfqRouter = Router();
