// Router của module BID (phụ trách: Huy). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: bid.routes.ts → bid.controller.ts → bid.service.ts → bid.repository.ts (xem modules/_template).
import { Router } from 'express';

export const bidRouter = Router();
