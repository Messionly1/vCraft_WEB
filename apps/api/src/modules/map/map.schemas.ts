import { z } from 'zod';

const toggle = z
  .enum(['true', 'false'])
  .optional()
  .transform((value) => value === 'true');

export const mapQuery = z.object({
  openNow: toggle,
  hasExperience: toggle,
  categoryId: z.guid().toLowerCase().optional(),
});

export type MapQuery = z.infer<typeof mapQuery>;
