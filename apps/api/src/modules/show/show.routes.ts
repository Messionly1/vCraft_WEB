// Router của module SHOW (phụ trách: Trí). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: show.routes.ts → show.controller.ts → show.service.ts → show.repository.ts (xem modules/_template).
import { Router } from 'express';
import type { ZodType } from 'zod';
import { authenticate, requireApprovedArtisan, requireRole } from '../../shared/auth/authenticate';
import { validate } from '../../shared/http/validate';
import * as controller from './show.controller';
import { showErrors } from './show.errors';
import * as schemas from './show.schemas';

export const showRouter = Router();

function ownShowroom(operationId: keyof typeof controller, body?: ZodType) {
  return [
    authenticate(operationId),
    requireRole('ARTISAN'),
    requireApprovedArtisan,
    ...(body ? [validate({ body }, 'ERR-SHOW-01', showErrors.messages['ERR-SHOW-01'])] : []),
  ];
}

const showroom = '/me/showroom';
const certificates = '/me/showroom/certificates';
const certificate = '/me/showroom/certificates/:certificateId';

showRouter.get(
  '/showrooms',
  validate(
    { query: schemas.listShowroomsQuery },
    'ERR-SHOW-10',
    showErrors.messages['ERR-SHOW-10'],
  ),
  controller.listShowrooms,
);
showRouter.get(
  '/showrooms/:slug',
  validate(
    { params: schemas.publicShowroomParams },
    'ERR-SHOW-06',
    showErrors.messages['ERR-SHOW-06'],
  ),
  controller.getShowroom,
);
showRouter.put(
  '/me/showroom/collection',
  ...ownShowroom('setShowroomCollection'),
  validate({ body: schemas.collectionInput }, 'ERR-SHOW-07', showErrors.messages['ERR-SHOW-07']),
  controller.setShowroomCollection,
);

showRouter.get(showroom, ...ownShowroom('getMyShowroom'), controller.getMyShowroom);
showRouter.patch(
  showroom,
  ...ownShowroom('updateMyShowroom', schemas.updateShowroomInput),
  controller.updateMyShowroom,
);
showRouter.post(
  certificates,
  ...ownShowroom('addShowroomCertificate', schemas.certificateInput),
  controller.addShowroomCertificate,
);
showRouter.patch(
  certificate,
  ...ownShowroom('updateShowroomCertificate', schemas.certificateInput),
  controller.updateShowroomCertificate,
);
showRouter.delete(
  certificate,
  ...ownShowroom('deleteShowroomCertificate'),
  controller.deleteShowroomCertificate,
);
showRouter.put(
  '/me/showroom/gallery',
  ...ownShowroom('setShowroomGallery', schemas.galleryInput),
  controller.setShowroomGallery,
);
showRouter.put(
  '/me/showroom/specialties',
  ...ownShowroom('setShowroomSpecialties', schemas.specialtiesInput),
  controller.setShowroomSpecialties,
);
showRouter.put(
  '/me/showroom/location',
  ...ownShowroom('setShowroomLocation', schemas.locationInput),
  controller.setShowroomLocation,
);
showRouter.put(
  '/me/showroom/opening-hours',
  ...ownShowroom('setShowroomOpeningHours', schemas.openingHoursInput),
  controller.setShowroomOpeningHours,
);
showRouter.post(
  '/me/showroom/publish',
  ...ownShowroom('publishShowroom'),
  controller.publishShowroom,
);
