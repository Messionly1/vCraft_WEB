import { z } from 'zod';
import { NewsStatus, NewsType } from '@prisma/client';
import { pageQuery } from '../../shared/http/pagination';
import { toFieldErrors } from '../../shared/http/validate';
import { invalidImageError } from '../media';
import { newsErrors } from './news.errors';

const type = z.enum(NewsType);
const status = z.enum(NewsStatus);
export const publicQuery = z.object({ type: type.optional(), page: pageQuery.catch(1) });
export const adminQuery = z.object({
  type: type.optional().catch(undefined),
  status: status.optional().catch(undefined),
  page: pageQuery.catch(1),
});
export const pinInput = z.object({ isPinned: z.boolean() });
export function newsId(value: unknown) {
  const result = z.guid().safeParse(value);
  if (!result.success) throw newsErrors.create('ERR-NEWS-04');
  return result.data.toLowerCase();
}

const base = z.object({
  title: z.string().trim().min(10).max(200),
  status,
  type: type.optional(),
  // FR-NEWS-01 (1): a draft only needs a valid title; the 20-char minimum applies on publish.
  content: z
    .string()
    .trim()
    .max(20000)
    .optional()
    .transform((value) => value || undefined),
  images: z
    .array(z.object({ mediaId: z.guid(), alt: z.string().max(150).optional() }))
    .max(10)
    .optional(),
  version: z.int().optional(),
});
const publishing = (input: z.infer<typeof base>, ctx: z.RefinementCtx) => {
  if (input.status !== 'PUBLISHED') return;
  for (const field of ['type', 'content'] as const) {
    if (input[field] === undefined)
      ctx.addIssue({ code: 'custom', path: [field], message: 'Required' });
  }
  if (input.content !== undefined && input.content.length < 20)
    ctx.addIssue({ code: 'custom', path: ['content'], message: 'Too short' });
};
const create = base.superRefine(publishing);
const update = base.required({ version: true }).superRefine(publishing);
export type Input = z.infer<typeof create>;
export type Query = z.infer<typeof adminQuery>;

export function parseFields<T>(schema: z.ZodType<T>, value: unknown): T {
  const result = schema.safeParse(value);
  if (result.success) return result.data;
  const fields = toFieldErrors(result.error).map(({ field }) => {
    const err = field.startsWith('images[')
      ? invalidImageError()
      : newsErrors.create(field === 'type' ? 'ERR-NEWS-02' : 'ERR-NEWS-01');
    return { field, code: err.code, message: err.message };
  });
  const details = { fields };
  if (fields[0]?.code === 'ERR-MEDIA-10') throw invalidImageError(details);
  throw newsErrors.create(fields[0]?.field === 'type' ? 'ERR-NEWS-02' : 'ERR-NEWS-01', { details });
}
export const createInput = (value: unknown) => parseFields(create, value);
export const updateInput = (value: unknown) => parseFields(update, value);
