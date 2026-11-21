import { Prisma } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import { prisma } from '../../shared/db/prisma';
import { listOwnProducts } from './prod.repository';

vi.mock('../../shared/db/prisma', () => ({
  prisma: {
    $transaction: vi.fn(),
    product: { count: vi.fn(), findMany: vi.fn() },
  },
}));

describe('listOwnProducts', () => {
  it.each([
    [24, 24],
    [Number.MAX_SAFE_INTEGER * 24, Number.MAX_SAFE_INTEGER],
  ])('reads the total and page at offset %s from the same snapshot', async (skip, querySkip) => {
    const where = { showroomId: 'showroom', status: 'DRAFT' };
    const count = vi.mocked(prisma.product.count).mockReset().mockResolvedValue(1);
    const findMany = vi.mocked(prisma.product.findMany).mockReset().mockResolvedValue([]);
    vi.mocked(prisma.$transaction).mockReset().mockResolvedValue([1, []]);

    await expect(listOwnProducts(where.showroomId, 'DRAFT', { skip, take: 24 })).resolves.toEqual({
      total: 1,
      rows: [],
    });

    expect(prisma.product.count).toHaveBeenCalledWith({ where });
    expect(prisma.product.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where, skip: querySkip, take: 24 }),
    );
    expect(prisma.$transaction).toHaveBeenCalledExactlyOnceWith(
      [count.mock.results[0]?.value, findMany.mock.results[0]?.value],
      { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
    );
  });
});
