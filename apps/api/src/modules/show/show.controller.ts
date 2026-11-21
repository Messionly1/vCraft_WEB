import type { Request, Response } from 'express';
import type { Schema } from '../../contract';
import { sysErrors } from '../../shared/http/sys.errors';
import type { ListShowroomsQuery } from './show.schemas';
import * as service from './show.service';

function scope(req: Request): service.ShowroomScope {
  if (!req.user?.showroomId) throw sysErrors.create('ERR-SYS-01');
  return { showroomId: req.user.showroomId, userId: req.user.id };
}

export async function listShowrooms(_req: Request, res: Response): Promise<void> {
  const directory = await service.listShowrooms(res.locals.input.query as ListShowroomsQuery);
  res.set('Cache-Control', 'public, max-age=30').json(directory);
}

export async function getShowroom(_req: Request, res: Response): Promise<void> {
  const { slug } = res.locals.input.params as { slug: string };
  const showroom = await service.getShowroom(slug);
  res.set('Cache-Control', 'public, max-age=30').json(showroom);
}

export async function setShowroomCollection(req: Request, res: Response): Promise<void> {
  const input = res.locals.input.body as Schema<'CollectionInput'>;
  res.json(await service.setShowroomCollection(scope(req), input));
}

export async function getMyShowroom(req: Request, res: Response): Promise<void> {
  res.json(await service.loadMyShowroom(scope(req).showroomId));
}

export async function updateMyShowroom(req: Request, res: Response): Promise<void> {
  const input = res.locals.input.body as Schema<'UpdateShowroomInput'>;
  res.json(await service.updateMyShowroom(scope(req), input));
}

export async function addShowroomCertificate(req: Request, res: Response): Promise<void> {
  const input = res.locals.input.body as Schema<'CertificateInput'>;
  const certificate = await service.addShowroomCertificate(scope(req), input);
  res.status(201).json(certificate);
}

export async function updateShowroomCertificate(
  req: Request<{ certificateId: string }>,
  res: Response,
): Promise<void> {
  const input = res.locals.input.body as Schema<'CertificateInput'>;
  res.json(await service.updateShowroomCertificate(scope(req), req.params.certificateId, input));
}

export async function deleteShowroomCertificate(
  req: Request<{ certificateId: string }>,
  res: Response,
): Promise<void> {
  await service.deleteShowroomCertificate(scope(req), req.params.certificateId);
  res.sendStatus(204);
}

export async function setShowroomGallery(req: Request, res: Response): Promise<void> {
  const input = res.locals.input.body as Schema<'GalleryInput'>;
  res.json(await service.setShowroomGallery(scope(req), input));
}

export async function setShowroomSpecialties(req: Request, res: Response): Promise<void> {
  const input = res.locals.input.body as Schema<'SpecialtiesInput'>;
  res.json(await service.setShowroomSpecialties(scope(req), input));
}

export async function setShowroomLocation(req: Request, res: Response): Promise<void> {
  const input = res.locals.input.body as Schema<'LocationInput'>;
  res.json(await service.setShowroomLocation(scope(req), input));
}

export async function setShowroomOpeningHours(req: Request, res: Response): Promise<void> {
  const input = res.locals.input.body as Schema<'OpeningHoursInput'>;
  res.json(await service.setShowroomOpeningHours(scope(req), input));
}

export async function publishShowroom(req: Request, res: Response): Promise<void> {
  res.json(await service.publishShowroom(scope(req)));
}
