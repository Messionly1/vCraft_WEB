// TASK-ADM-05: query / body of listUsers, lockUser, unlockUser (FR-ADM-08 … 10).
import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';

// listUsers declares no 400: unknown filters fall back to their default (AGENTS.md standing rule).
export const listUsersQuery = z.object({
  role: z.enum(['BUYER', 'ARTISAN', 'ALL']).catch('ALL'),
  status: z.enum(['ACTIVE', 'LOCKED', 'ALL']).catch('ALL'),
  q: z
    .string()
    .optional()
    .catch(undefined)
    .transform((value) => value?.trim().slice(0, 100) || undefined),
  page: pageQuery.catch(1),
});

export const userParams = z.object({ userId: z.uuid() });

// unlockUser declares no 400: an over-long note is truncated, a non-string one ignored.
export const unlockInput = z
  .object({
    note: z
      .string()
      .optional()
      .catch(undefined)
      .transform((value) => value?.trim().slice(0, 500) || undefined),
  })
  .catch({ note: undefined });

export type ListUsersQuery = z.infer<typeof listUsersQuery>;
