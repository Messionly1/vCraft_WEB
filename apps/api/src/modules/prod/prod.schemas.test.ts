import { describe, expect, it } from 'vitest';
import { productInput, productUpdateInput } from './prod.schemas';

const createInput = { categoryId: '10000000-0000-4000-8000-000000000000', status: 'DRAFT' };

describe('product names', () => {
  it.each(['   ', ' ab '])('rejects %j after trimming on create and update', (name) => {
    expect(productInput.safeParse({ ...createInput, name }).success).toBe(false);
    expect(productUpdateInput.safeParse({ version: 1, name }).success).toBe(false);
  });

  it('trims a valid name on create and update', () => {
    const name = '  Fan  ';
    expect(productInput.parse({ ...createInput, name }).name).toBe('Fan');
    expect(productUpdateInput.parse({ version: 1, name }).name).toBe('Fan');
  });
});
