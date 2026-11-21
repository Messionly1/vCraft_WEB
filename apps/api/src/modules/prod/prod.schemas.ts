import { ProductStatus } from '@prisma/client';
import { z } from 'zod';
import { pageQuery } from '../../shared/http/pagination';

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
export const listMyProductsQuery = z.object({
  page: pageQuery.catch(1),
  status: z.enum(ProductStatus).optional().catch(undefined),
});

export type ProductInput = z.infer<typeof productInput>;
export type ProductUpdateInput = z.infer<typeof productUpdateInput>;
export type ProductParams = z.infer<typeof productParams>;
export type ListMyProductsQuery = z.infer<typeof listMyProductsQuery>;
