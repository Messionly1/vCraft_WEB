// Router của module MEDIA (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: media.routes.ts → media.controller.ts → media.service.ts → media.repository.ts (xem modules/_template).
import { Router } from 'express';

export const mediaRouter = Router();
