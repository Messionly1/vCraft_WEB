import type { Request, Response } from 'express';
import * as service from './prod.service';

export async function listCategories(_req: Request, res: Response): Promise<void> {
  const result = await service.listCategories();
  res.set('Cache-Control', 'public, max-age=30').json(result);
}

export async function listProcessStages(_req: Request, res: Response): Promise<void> {
  const result = await service.listProcessStages();
  res.set('Cache-Control', 'public, max-age=30').json(result);
}
