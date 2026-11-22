import { ProductStatus } from '@prisma/client';
import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';
import { normalizeProductSearchWords } from './prod.normalize';

const name = z.string().trim().min(3).max(120);
const categoryId = z.guid();
const description = z.string().max(5000);
const material = z.string().max(200);
const dimensions = z.string().max(100);
const referencePrice = z.number().int().min(1).max(1_000_000_000);
// Giới hạn số ảnh được kiểm tra trong service để trả ERR-PROD-06.
const images = z.array(z.object({ mediaId: z.guid(), alt: z.string().max(150).optional() }));

export const productInput = z.object({
  name,
  categoryId,
  description: description.optional(),
  material: material.optional(),
  dimensions: dimensions.optional(),
  referencePrice: referencePrice.optional(),
  images: images.optional(),
  status: z.enum(['DRAFT', 'PUBLIC']),
});

export const productUpdateInput = z.object({
  name: name.optional(),
  categoryId: categoryId.optional(),
  description: description.nullish(),
  material: material.nullish(),
  dimensions: dimensions.nullish(),
  referencePrice: referencePrice.nullish(),
  images: images.optional(),
  status: z.enum(ProductStatus).optional(),
  version: z.number().int(),
});

export const productParams = z.object({ productId: z.guid() });

const publicFilterId = z.guid().toLowerCase().optional().catch(undefined);

export const listProductsQuery = z
  .object({
    categoryId: publicFilterId,
    showroomId: publicFilterId,
    q: z
      .string()
      .trim()
      .min(2)
      .max(100)
      .transform((q, ctx) => {
        const words = normalizeProductSearchWords(q);
        if (words.length === 0) {
          ctx.addIssue({ code: 'too_small', origin: 'string', minimum: 2, inclusive: true });
          return z.NEVER;
        }
        return words;
      })
      .optional(),
    sort: z.enum(['newest', 'price_asc', 'price_desc']).optional().catch(undefined),
    page: z.preprocess(
      (value) => (typeof value === 'string' ? value : undefined),
      pageQuery.catch(1),
    ),
  })
  .transform(({ categoryId, showroomId, q, sort, page }) => ({
    categoryId,
    showroomId,
    words: q ?? [],
    sort: sort ?? ('newest' as const),
    page,
  }));

export const listMyProductsQuery = z.object({
  page: pageQuery.catch(1),
  status: z.enum(ProductStatus).optional().catch(undefined),
});

export type ProductInput = z.infer<typeof productInput>;
export type ProductUpdateInput = z.infer<typeof productUpdateInput>;
export type ProductParams = z.infer<typeof productParams>;
export type ListProductsQuery = z.infer<typeof listProductsQuery>;
export type ListMyProductsQuery = z.infer<typeof listMyProductsQuery>;
