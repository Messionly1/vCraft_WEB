import { describe, expect, it } from 'vitest';
import {
  toCategory,
  toMyProduct,
  toMyProductListItem,
  toProcessStage,
  toProductCard,
  toProductPublic,
} from './prod.mapper';
import type { ProductRow, PublicProductRow } from './prod.repository';

const category = { id: 'c1', name: 'Quạt giấy', sortOrder: 1, status: 'ACTIVE' } as const;

describe('PROD reference data mappers', () => {
  it('omits a null category description', () => {
    expect('description' in toCategory({ ...category, description: null })).toBe(false);
  });

  it('keeps a present category description', () => {
    expect(toCategory({ ...category, description: 'Quạt thủ công' }).description).toBe(
      'Quạt thủ công',
    );
  });

  it('returns only the contract fields for a stage', () => {
    const stage = { id: 's1', name: 'Chọn tre / nứa', sortOrder: 1 };
    const row = { ...stage, internal: true };
    expect(toProcessStage(row)).toEqual(stage);
  });
});

describe('PROD management mappers', () => {
  const date = new Date('2026-11-20T00:00:00.000Z');
  const product: ProductRow = {
    id: 'product-id',
    showroomId: 'showroom-id',
    categoryId: category.id,
    category: { id: category.id, name: category.name },
    name: 'Quạt giấy',
    nameNormalized: 'quat giay',
    description: null,
    material: null,
    dimensions: null,
    referencePrice: null,
    status: 'DRAFT',
    publishedAt: null,
    featuredOrder: null,
    collectionOrder: 1,
    version: 2,
    createdAt: date,
    updatedAt: date,
    _count: { batches: 3 },
  };
  const listItem = {
    id: product.id,
    name: product.name,
    category: product.category,
    status: product.status,
    batchCount: 3,
    updatedAt: date.toISOString(),
  };
  const image = {
    id: 'image-id',
    isPrivate: false,
    urls: { thumb: '/thumb.webp', medium: '/medium.webp', large: '/large.webp' },
  };

  it('omits missing optional fields and internal fields', () => {
    expect(toMyProductListItem(product)).toStrictEqual(listItem);
    expect(toMyProduct(product, [])).toStrictEqual({
      ...listItem,
      images: [],
      version: 2,
      createdAt: date.toISOString(),
    });
  });

  it('includes the thumbnail in the list and the full image list in detail', () => {
    const details = { description: '', material: 'Giấy', dimensions: '25 cm', referencePrice: 100 };
    expect(toMyProductListItem({ ...product, ...details }, image)).toStrictEqual({
      ...listItem,
      referencePrice: 100,
      thumbnail: image,
    });
    expect(toMyProduct({ ...product, ...details }, [image])).toStrictEqual({
      ...listItem,
      ...details,
      images: [image],
      version: 2,
      createdAt: date.toISOString(),
    });
  });

  it('maps public fields and omits empty optional fields', () => {
    const showroom = { id: product.showroomId, name: 'Chàng Sơn', slug: 'chang-son' };
    const row: PublicProductRow = {
      ...product,
      showroom,
      status: 'PUBLIC',
      referencePrice: 35000,
      dimensions: '',
    };
    const card = {
      id: row.id,
      name: row.name,
      category: row.category,
      referencePrice: 35000,
      showroom,
    };
    expect(toProductCard(row)).toStrictEqual(card);
    expect(toProductCard(row, image)).toStrictEqual({ ...card, thumbnail: image });
    const secondImage = { ...image, id: 'second-image' };
    expect(toProductPublic({ ...row, material: 'Lụa' }, [secondImage, image], [])).toStrictEqual({
      ...card,
      material: 'Lụa',
      images: [secondImage, image],
      recentBatches: [],
    });
  });
});
