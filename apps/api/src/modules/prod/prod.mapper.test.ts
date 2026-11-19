import { describe, expect, it } from 'vitest';
import { toCategory, toProcessStage } from './prod.mapper';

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
