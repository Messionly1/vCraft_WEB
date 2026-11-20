import type { ProductStatus } from '@prisma/client';
import { describe, expect, it } from 'vitest';
import { canTransitionProduct } from './prod.service';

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
