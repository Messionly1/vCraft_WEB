import type { Category, ProcessStage } from '@prisma/client';
import type { Schema } from '../../contract';
import type { ProductRow } from './prod.repository';

export function toCategory(
  category: Pick<Category, 'id' | 'name' | 'sortOrder' | 'status' | 'description'>,
): Schema<'Category'> {
  const { id, name, sortOrder, status, description } = category;
  return { id, name, sortOrder, status, ...(description != null ? { description } : {}) };
}

export function toProcessStage(stage: ProcessStage): Schema<'ProcessStage'> {
  const { id, name, sortOrder } = stage;
  return { id, name, sortOrder };
}

export function toMyProductListItem(
  product: ProductRow,
  thumbnail?: Schema<'ImageRef'>,
): Schema<'MyProductListItem'> {
  const { id, name, category, referencePrice, status, updatedAt, _count } = product;
  return {
    id,
    name,
    category,
    status,
    batchCount: _count.batches,
    updatedAt: updatedAt.toISOString(),
    ...(referencePrice !== null ? { referencePrice } : {}),
    ...(thumbnail !== undefined ? { thumbnail } : {}),
  };
}

export function toMyProduct(
  product: ProductRow,
  images: Schema<'ImageRef'>[],
): Schema<'MyProduct'> {
  const { description, material, dimensions, version, createdAt } = product;
  return {
    ...toMyProductListItem(product),
    version,
    createdAt: createdAt.toISOString(),
    images,
    ...(description !== null ? { description } : {}),
    ...(material !== null ? { material } : {}),
    ...(dimensions !== null ? { dimensions } : {}),
  };
}
