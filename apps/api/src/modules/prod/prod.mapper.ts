import type { Category, ProcessStage } from '@prisma/client';
import type { Schema } from '../../contract';
import type { ProductRow, PublicProductRow } from './prod.repository';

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

function publicProductFields({ id, name, referencePrice, category, showroom }: PublicProductRow) {
  return {
    id,
    name,
    // The public product queries exclude null prices, but Prisma keeps the field nullable.
    referencePrice: referencePrice as number,
    category,
    showroom: {
      id: showroom.id,
      name: showroom.name,
      ...(showroom.slug !== null ? { slug: showroom.slug } : {}),
    },
  };
}

export function toProductCard(
  product: PublicProductRow,
  thumbnail?: Schema<'ImageRef'>,
): Schema<'ProductCard'> {
  return {
    ...publicProductFields(product),
    ...(thumbnail !== undefined ? { thumbnail } : {}),
  };
}

export function toProductPublic(
  product: PublicProductRow,
  images: Schema<'ImageRef'>[],
): Schema<'ProductPublic'> {
  const { description, material, dimensions } = product;
  return {
    ...publicProductFields(product),
    ...(description ? { description } : {}),
    ...(material ? { material } : {}),
    ...(dimensions ? { dimensions } : {}),
    images,
    // TODO(TASK-QR-02): lô gần đây (FR-QR-05)
    recentBatches: [],
  };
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
