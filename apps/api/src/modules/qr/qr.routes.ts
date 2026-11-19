// Router của module QR (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: qr.routes.ts → qr.controller.ts → qr.service.ts → qr.repository.ts (xem modules/_template).
import { Router } from 'express';

export const qrRouter = Router();
