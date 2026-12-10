import type { Request, Response } from 'express';
import { loadHome } from './home.service';

export async function getHome(req: Request, res: Response): Promise<void> {
  const { data, partial } = await loadHome();
  res.vary('Authorization');
  const guestCache = partial ? 'no-store' : 'public, max-age=30';
  res.set('Cache-Control', req.user ? 'private, no-store' : guestCache).json(data);
}
