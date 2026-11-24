import { AuditAction } from '@prisma/client';
import { addDays, vnDate } from '../../shared/time/vn';
import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';
import { emailInput, passwordPolicy } from '../auth';

export const listQuery = z.object({
  status: z
    .enum(['PENDING', 'APPROVED', 'REJECTED', 'ALL'])
    .optional()
    .default('PENDING')
    .catch('PENDING'),
  q: z
    .string()
    .optional()
    .catch(undefined)
    .transform((q) => q?.trim().slice(0, 100) || undefined),
  page: pageQuery.optional().default(1).catch(1),
});
export type ListQuery = z.infer<typeof listQuery>;

export const profileParams = z.object({ profileId: z.uuid() });
export const reasonInput = z.object({ reason: z.string().trim().min(10).max(500) });

/** Text fields of RegisterArtisanForm (FR-ADM-01). Images arrive as multipart files, checked separately. */
export const registerArtisanInput = z.object({
  email: emailInput,
  password: passwordPolicy,
  ownerName: z.string().trim().min(2).max(80),
  nationalId: z
    .string()
    .trim()
    .regex(/^[0-9]{12}$/),
  phone: z
    .string()
    .trim()
    .regex(/^0[0-9]{9}$/),
  workshopAddress: z.string().trim().min(10).max(200),
});
export type RegisterArtisanInput = z.infer<typeof registerArtisanInput>;

const mediaInput = z.object({ mediaId: z.uuid(), alt: z.string().trim().max(150).optional() });
export const profileInput = registerArtisanInput.omit({ email: true, password: true }).extend({
  workshopImages: z.array(mediaInput).min(1).max(5),
  certificateImages: z.array(mediaInput).max(5).optional(),
});
export const adminArtisanInput = profileInput.extend({ email: emailInput });
export type ProfileInput = z.infer<typeof profileInput>;
export type AdminArtisanInput = z.infer<typeof adminArtisanInput>;

export const auditQuery = z
  .object({
    from: z.iso.date().optional(),
    to: z.iso.date().optional(),
    action: z.enum(AuditAction).optional(),
    actorId: z.uuid().optional(),
    page: pageQuery,
  })
  .transform((query) => {
    // Default window: the 7 days ending at `to` (today in Vietnam when omitted).
    const to = query.to ?? vnDate();
    return { ...query, from: query.from ?? addDays(to, -6), to };
  })
  .refine(({ from, to }) => from <= to);
export type AuditQuery = z.infer<typeof auditQuery>;
