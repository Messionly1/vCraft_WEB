import type { Request, Response } from 'express';
import { loadHome } from './home.service';

export async function getHome(req: Request, res: Response): Promise<void> {
  const data = await loadHome();
  res.vary('Authorization');
  res
    .set('Cache-Control', req.user ? 'private, no-store' : 'public, max-age=30')
    .json(data);
}
