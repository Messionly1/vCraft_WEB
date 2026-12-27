import type { ProductStatus } from '@prisma/client';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { Tx } from '../../shared/db/prisma';
import { lockRow, withTx } from '../../shared/db/tx';
import * as repository from './prod.repository';
import { canTransitionProduct, updateProduct } from './prod.service';

vi.mock('../../shared/db/tx', () => ({ lockRow: vi.fn(), withTx: vi.fn() }));
vi.mock('./prod.repository', () => ({
  findOwnProduct: vi.fn(),
  findShowroomSlug: vi.fn(),
  isActiveCategory: vi.fn(),
  updateProduct: vi.fn(),
}));

describe('product status transitions', () => {
  it.each<[ProductStatus, ProductStatus, boolean]>([
    ['DRAFT', 'DRAFT', true],
    ['DRAFT', 'PUBLIC', true],
    ['DRAFT', 'HIDDEN', false],
    ['PUBLIC', 'DRAFT', false],
    ['PUBLIC', 'PUBLIC', true],
    ['PUBLIC', 'HIDDEN', true],
    ['HIDDEN', 'DRAFT', false],
    ['HIDDEN', 'PUBLIC', true],
    ['HIDDEN', 'HIDDEN', true],
  ])('allows %s to %s: %s', (from, to, allowed) => {
    expect(canTransitionProduct(from, to)).toBe(allowed);
  });
});

describe('updateProduct', () => {
  const tx = {} as Tx;
  const artisan = { showroomId: 'showroom', uploaderId: 'artisan' };
  const existing = {
    id: 'product',
    showroomId: artisan.showroomId,
    name: 'Fan',
    nameNormalized: 'fan',
    categoryId: 'category',
    category: { id: 'category', name: 'Fans' },
    description: null,
    material: null,
    dimensions: null,
    referencePrice: 35_000,
    status: 'DRAFT',
    publishedAt: null,
    featuredOrder: null,
    collectionOrder: 1,
    version: 1,
    createdAt: new Date(0),
    updatedAt: new Date(0),
    _count: { batches: 0 },
  } satisfies repository.ProductRow;

  beforeEach(() => {
    vi.resetAllMocks();
    vi.mocked(withTx).mockImplementation((run) => run(tx));
    vi.mocked(lockRow).mockResolvedValue(true);
  });

  it.each(['DRAFT', 'PUBLIC', 'HIDDEN'] as const)(
    'rejects a PATCH resulting in PUBLIC from %s if its existing category is hidden',
    async (status) => {
      vi.mocked(repository.findOwnProduct).mockResolvedValue({ ...existing, status });
      vi.mocked(repository.isActiveCategory).mockResolvedValue(false);

      await expect(
        updateProduct(artisan, existing.id, {
          version: existing.version,
          status: status === 'PUBLIC' ? undefined : 'PUBLIC',
        }),
      ).rejects.toMatchObject({ code: 'ERR-PROD-05' });

      expect(repository.isActiveCategory).toHaveBeenCalledWith(tx, existing.categoryId);
      expect(repository.updateProduct).not.toHaveBeenCalled();
    },
  );

  it.each([
    { remaining: null, code: 'ERR-PROD-04' },
    { remaining: { ...existing, version: 2 }, code: 'ERR-SYS-04' },
  ])('returns $code when the versioned update matches no row', async ({ remaining, code }) => {
    vi.mocked(repository.findOwnProduct)
      .mockResolvedValueOnce(existing)
      .mockResolvedValueOnce(remaining);
    vi.mocked(repository.updateProduct).mockResolvedValue(null);

    await expect(
      updateProduct(artisan, existing.id, { version: existing.version }),
    ).rejects.toMatchObject({ code });

    expect(repository.findOwnProduct).toHaveBeenNthCalledWith(
      2,
      artisan.showroomId,
      existing.id,
      tx,
    );
  });
});
