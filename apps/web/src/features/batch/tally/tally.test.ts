import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../../shared/api/client';
import { buildTally } from './tally';

const stages = ['Chọn tre', 'Chẻ nan', 'Phơi nan', 'Ghép khung', 'Bồi giấy'].map(
  (name, i): Schemas['ProcessStage'] => ({ id: `s${i}`, name, sortOrder: i + 1 }),
);
const milestone = (id: string, stageId?: string, stageName = 'x'): Schemas['Milestone'] => ({
  id,
  stageId,
  stageName,
  performedDate: '2026-12-01',
  description: 'mô tả mốc',
  images: [],
  createdAt: '2026-12-01T00:00:00Z',
});

describe('bamboo tally', () => {
  it('suggests the first stage on an empty log, with no gaps', () => {
    const tally = buildTally(stages, []);
    expect(tally.notches).toHaveLength(5);
    expect(tally.gaps).toEqual([]);
    expect(tally.next?.id).toBe('s0');
  });

  it('finds stages skipped in the middle and the next stage after the last carved one', () => {
    const tally = buildTally(stages, [milestone('a', 's0'), milestone('b', 's3')]);
    expect(tally.gaps.map(({ id }) => id)).toEqual(['s1', 's2']);
    expect(tally.gapFrom?.id).toBe('s0');
    expect(tally.next?.id).toBe('s4');
  });

  it('falls back to the first gap when the last stage is done', () => {
    const tally = buildTally(stages, [milestone('a', 's1'), milestone('b', 's4')]);
    expect(tally.gapFrom).toBeUndefined();
    expect(tally.next?.id).toBe('s0');
  });

  it('appends stages the workshop named itself and groups repeats', () => {
    const tally = buildTally(stages, [
      milestone('a', 's0'),
      milestone('b', 's0'),
      milestone('c', undefined, 'Sơn dầu'),
    ]);
    expect(tally.notches[0]!.milestones).toHaveLength(2);
    expect(tally.notches.at(-1)?.name).toBe('Sơn dầu');
    expect(tally.notches.at(-1)?.stage).toBeUndefined();
  });
});
