import { rm } from 'node:fs/promises';
import type { Request, Response } from 'express';
import type { z } from 'zod';
import type { Schema } from '../../contract';
import { AppError } from '../../shared/http/errors';
import { toFieldErrors, type FieldError } from '../../shared/http/validate';
import { authErrors, clientInfo, sendSession } from '../auth';
import { invalidImageError, type ProfileImageFiles } from '../media';
import { admErrors } from './adm.errors';
import {
  adminArtisanInput,
  listQuery,
  profileInput,
  registerArtisanInput,
  type AuditQuery,
} from './adm.schemas';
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

/** Message shown next to each form field (SCR-14 reads `details.fields[].message`). */
const fieldErrors: Record<string, { code: string; message: string }> = {
  email: { code: 'ERR-ADM-01', message: 'Vui lòng nhập địa chỉ email hợp lệ (tối đa 254 ký tự).' },
  password: { code: 'ERR-AUTH-05', message: authErrors.messages['ERR-AUTH-05'] },
  ownerName: { code: 'ERR-ADM-01', message: 'Tên chủ hộ cần từ 2 đến 80 ký tự.' },
  nationalId: { code: 'ERR-ADM-02', message: admErrors.messages['ERR-ADM-02'] },
  phone: { code: 'ERR-ADM-01', message: 'Số điện thoại cần có 10 chữ số, bắt đầu bằng số 0.' },
  workshopAddress: { code: 'ERR-ADM-01', message: 'Địa chỉ xưởng cần từ 10 đến 200 ký tự.' },
};

function uploadedFiles(req: Request): ProfileImageFiles {
  const files = (req.files ?? {}) as Partial<
    Record<keyof ProfileImageFiles, Express.Multer.File[]>
  >;
  return {
    workshopImages: files.workshopImages ?? [],
    certificateImages: files.certificateImages ?? [],
  };
}

/**
 * All invalid fields in one response (design §10.1). The top-level code is the field's own code when only
 * one rule failed (ERR-AUTH-05, ERR-ADM-02, ERR-ADM-05), otherwise ERR-ADM-01.
 */
function validatedProfile<T>(parsed: z.ZodSafeParseResult<T>, missingWorkshop: boolean): T {
  const fields: FieldError[] = [];
  if (!parsed.success) {
    const names = new Set(parsed.error.issues.map((issue) => String(issue.path[0] ?? '')));
    for (const field of Object.keys(fieldErrors)) {
      if (names.has(field)) fields.push({ field, ...fieldErrors[field]! });
    }
    const invalidMedia = parsed.error.issues.some(
      (issue) =>
        issue.path.length > 1 &&
        (issue.path[0] === 'workshopImages' || issue.path[0] === 'certificateImages'),
    );
    if (invalidMedia) {
      const mediaError = invalidImageError();
      for (const { field } of toFieldErrors(parsed.error)) {
        if (field.startsWith('workshopImages[') || field.startsWith('certificateImages[')) {
          fields.push({ field, code: mediaError.code, message: mediaError.message });
        }
      }
      throw invalidImageError({ fields });
    }
    for (const issue of parsed.error.issues) {
      const [field] = issue.path;
      if (field !== 'certificateImages' && field !== 'workshopImages') continue;
      if (field === 'workshopImages' && missingWorkshop) continue;
      fields.push({ field, code: 'ERR-ADM-01', message: admErrors.messages['ERR-ADM-01'] });
    }
  }
  if (missingWorkshop) {
    fields.push({
      field: 'workshopImages',
      code: 'ERR-ADM-05',
      message: admErrors.messages['ERR-ADM-05'],
    });
  }
  if (!fields.length && parsed.success) return parsed.data;
  const codes = new Set(fields.map(({ code }) => code));
  const code = codes.size === 1 ? [...codes][0]! : 'ERR-ADM-01';
  const messages: Record<string, string> = { ...admErrors.messages, ...authErrors.messages };
  throw new AppError(code, messages[code]!, { fields });
}

export async function registerArtisan(req: Request, res: Response) {
  const files = uploadedFiles(req);
  try {
    const input = validatedProfile(
      registerArtisanInput.safeParse(req.body),
      files.workshopImages.length === 0,
    );
    sendSession(res, 201, await service.registerArtisan(input, files, clientInfo(req)));
  } finally {
    // MEDIA copies what it keeps; Multer's temp files are always ours to remove.
    await removeTempFiles([...files.workshopImages, ...files.certificateImages]);
  }
}

async function removeTempFiles(files: Express.Multer.File[]) {
  await Promise.allSettled(files.map((file) => file.path && rm(file.path, { force: true })));
}

function missingWorkshop(body: Partial<Schema<'ArtisanProfileInput'>> | null | undefined) {
  return (
    body?.workshopImages === undefined ||
    (Array.isArray(body.workshopImages) && body.workshopImages.length === 0)
  );
}

export async function resubmitArtisanProfile(req: Request, res: Response) {
  const input = validatedProfile(profileInput.safeParse(req.body), missingWorkshop(req.body));
  res.json(await service.resubmitArtisanProfile(req.user!.id, input));
}

export async function createArtisanByAdmin(req: Request, res: Response) {
  const input = validatedProfile(adminArtisanInput.safeParse(req.body), missingWorkshop(req.body));
  const result = await service.createArtisanByAdmin(req.user!.id, input);
  res.set('Cache-Control', 'no-store').status(201).json(result);
}

export async function listAuditLogs(_req: Request, res: Response) {
  res.json(await service.listAuditLogs(res.locals.input.query as AuditQuery));
}
