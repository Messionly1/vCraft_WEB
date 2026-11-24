import type { Request, Response } from 'express';
import type { MapQuery } from './map.schemas';
import * as service from './map.service';

export function getMapConfig(_req: Request, res: Response) {
  res.json(service.getMapConfig());
}

export async function listMapWorkshops(_req: Request, res: Response) {
  const { query } = res.locals.input as { query: MapQuery };
  const pins = await service.listMapWorkshops(query);
  res.set('Cache-Control', 'public, max-age=30').json(pins);
}
