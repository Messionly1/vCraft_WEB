import type { Request, Response } from 'express';
import * as service from './adm.service';

export async function getMyArtisanProfile(req: Request, res: Response) {
  res.json(await service.getMyArtisanProfile(req.user!.id));
}
