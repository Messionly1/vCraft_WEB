// Router của module ADM (phụ trách: Thắng). Được gắn dưới /api/v1 trong app.ts.
// Mỗi route: authenticate / requireRole / validate → handler trùng operationId (design §3.1, §4.2).
// Lớp: adm.routes.ts → adm.controller.ts → adm.service.ts → adm.repository.ts (xem modules/_template).
import { Router, type ErrorRequestHandler } from 'express';
import multer from 'multer';
import { authenticate, requireRole } from '../../shared/auth/authenticate';
import { AppError } from '../../shared/http/errors';
import { sysErrors } from '../../shared/http/sys.errors';
import { validate } from '../../shared/http/validate';
import { rateLimit } from '../../shared/redis/rateLimit';
// Đăng ký resolver quyền xem ảnh hồ sơ khi nạp module (design §7.5)
import './adm.access';
import { accountsRouter } from './adm.accounts.routes';
import * as controller from './adm.controller';
import { admErrors } from './adm.errors';
import { auditQuery, profileParams, reasonInput } from './adm.schemas';

export const admRouter = Router();

// registerArtisan sends its images with the form (AS-SRS-20). Multer writes them to the OS temp dir;
// MEDIA validates each file (type by content, 10 MB) and the controller removes the temp files.
const MAX_PROFILE_IMAGES = 5;
const profileUpload = multer({
  defParamCharset: 'utf8',
  storage: multer.diskStorage({}),
  limits: {
    files: 2 * MAX_PROFILE_IMAGES,
    fileSize: 25 * 1024 * 1024,
    fields: 20,
    fieldSize: 4096,
  },
}).fields([
  { name: 'workshopImages', maxCount: MAX_PROFILE_IMAGES },
  { name: 'certificateImages', maxCount: MAX_PROFILE_IMAGES },
]);

const imageLimitMessages: Record<string, string> = {
  workshopImages: 'Tối đa 5 ảnh xưởng.',
  certificateImages: 'Tối đa 5 ảnh giấy chứng nhận.',
};

/** Errors while reading the multipart body. The contract has no 413 here, so everything is a 400. */
const handleProfileUploadError: ErrorRequestHandler = (error, _req, _res, next) => {
  // Errors that already have a code (429 from rateLimit) pass through unchanged
  if (error instanceof AppError) return next(error);
  // File system errors (disk full, no permission) are server errors → 500
  if (typeof error === 'object' && error !== null && 'syscall' in error) return next(error);
  const multerError = error instanceof multer.MulterError ? error : undefined;
  const field = multerError?.field ?? 'workshopImages';
  if (multerError?.code === 'LIMIT_FILE_SIZE') {
    const message = 'Tệp vượt quá 10 MB.';
    const fields = [{ field, code: 'ERR-MEDIA-02', message }];
    return next(new AppError('ERR-MEDIA-02', message, { fields }));
  }
  // Too many files, an unknown file field, or a malformed body
  const message = imageLimitMessages[field] ?? 'Dữ liệu gửi lên không hợp lệ.';
  const fields = [{ field, code: 'ERR-ADM-01', message }];
  next(new AppError('ERR-ADM-01', admErrors.messages['ERR-ADM-01'], { fields }));
};

admRouter.post(
  '/auth/register/artisan',
  // Shared with registerBuyer: 5 registrations per address per hour (design §9.3)
  rateLimit({ prefix: 'rl:register:ip', limit: 5, windowSeconds: 3600 }),
  profileUpload,
  handleProfileUploadError,
  controller.registerArtisan,
);

const profiles = '/admin/artisan-profiles';
const profile = profiles + '/:profileId';
const admin = requireRole('ADMIN');
const validProfileId = validate(
  { params: profileParams },
  'ERR-SYS-01',
  sysErrors.messages['ERR-SYS-01'],
);

admRouter.get(profiles, authenticate('listArtisanProfiles'), admin, controller.listArtisanProfiles);
admRouter.get(
  profile,
  authenticate('getArtisanProfile'),
  admin,
  validProfileId,
  controller.getArtisanProfile,
);
admRouter.post(
  profile + '/approve',
  authenticate('approveArtisanProfile'),
  admin,
  validProfileId,
  controller.approveArtisanProfile,
);
admRouter.post(
  profile + '/reject',
  authenticate('rejectArtisanProfile'),
  admin,
  validProfileId,
  validate({ body: reasonInput }, 'ERR-ADM-06', admErrors.messages['ERR-ADM-06']),
  controller.rejectArtisanProfile,
);

admRouter.get(
  '/me/artisan-profile',
  authenticate('getMyArtisanProfile'),
  requireRole('ARTISAN'),
  controller.getMyArtisanProfile,
);

admRouter.post(
  '/me/artisan-profile/resubmit',
  authenticate('resubmitArtisanProfile'),
  requireRole('ARTISAN'),
  controller.resubmitArtisanProfile,
);
admRouter.post(
  '/admin/artisans',
  authenticate('createArtisanByAdmin'),
  admin,
  controller.createArtisanByAdmin,
);
admRouter.get(
  '/admin/audit-logs',
  authenticate('listAuditLogs'),
  admin,
  validate({ query: auditQuery }, 'ERR-ADM-11', admErrors.messages['ERR-ADM-11']),
  controller.listAuditLogs,
);

// TASK-ADM-05: listUsers, lockUser, unlockUser
admRouter.use(accountsRouter);
