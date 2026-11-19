// Router của module NEWS (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: news.routes.ts → news.controller.ts → news.service.ts → news.repository.ts (xem modules/_template).
import { Router } from 'express';

export const newsRouter = Router();
