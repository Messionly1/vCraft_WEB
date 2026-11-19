// Controller: đọc req, gọi service, chọn mã HTTP, trả DTO. KHÔNG gọi Prisma.
import type { Request, Response } from 'express';
import * as service from './example.service';
import type { ListExamplesQuery } from './example.schemas';

export async function listMyExamples(req: Request, res: Response): Promise<void> {
  const { query } = res.locals.input as { query: ListExamplesQuery };
  const page = await service.listMyExamples(req.user!.id, query.page);
  res.json(page);
}
