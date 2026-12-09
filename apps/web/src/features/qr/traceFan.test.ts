import { describe, expect, it } from 'vitest';
import { traceSlots } from './TraceFan';

describe('trace fan', () => {
  it('draws exactly the milestones of a completed batch', () => {
    expect(traceSlots(9, true)).toBe(9);
    expect(traceSlots(4, true)).toBe(4);
  });

  it('keeps waiting folds while the batch is in production', () => {
    expect(traceSlots(3, false)).toBe(9);
    expect(traceSlots(9, false)).toBe(10);
    expect(traceSlots(12, false)).toBe(13);
  });
});
