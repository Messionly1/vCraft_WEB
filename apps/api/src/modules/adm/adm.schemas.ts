import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';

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
