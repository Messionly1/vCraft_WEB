import type { Request, Response } from 'express';
import type { Schema } from '../../contract';
import { listQuery } from './adm.schemas';
import * as service from './adm.service';

export async function listArtisanProfiles(req: Request, res: Response) {
  res.json(await service.listArtisanProfiles(listQuery.parse(req.query)));
}

export async function getArtisanProfile(req: Request<{ profileId: string }>, res: Response) {
  res.json(await service.getArtisanProfile(req.params.profileId));
}

export async function approveArtisanProfile(req: Request<{ profileId: string }>, res: Response) {
  res.json(await service.reviewProfile(req.params.profileId, req.user!.id, { status: 'APPROVED' }));
}

export async function rejectArtisanProfile(req: Request<{ profileId: string }>, res: Response) {
  const { reason } = res.locals.input.body as Schema<'ReasonInput'>;
  res.json(
    await service.reviewProfile(req.params.profileId, req.user!.id, { status: 'REJECTED', reason }),
  );
}

export async function getMyArtisanProfile(req: Request, res: Response) {
  res.json(await service.getMyArtisanProfile(req.user!.id));
}
