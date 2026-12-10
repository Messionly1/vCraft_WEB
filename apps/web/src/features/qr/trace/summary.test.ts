import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../../shared/api/client';
import { dateRangeLabel, tracePhotos, traceSummary } from './summary';

const image = (id: string) =>
  ({ id, isPrivate: false, urls: { thumb: id, medium: id, large: id } }) as Schemas['ImageRef'];

const milestone = (stageName: string, performedDate: string, images: Schemas['ImageRef'][]) => ({
  stageName,
  performedDate,
  images,
});

describe('traceSummary', () => {
  it('handles an empty log', () => {
    expect(traceSummary([])).toEqual({ stages: 0, photos: 0, from: undefined, to: undefined });
    expect(dateRangeLabel({})).toBe('');
  });

  it('uses one date when there is one milestone', () => {
    const summary = traceSummary([milestone('Chẻ nan', '2026-11-02', [image('a')])]);
    expect(summary).toEqual({ stages: 1, photos: 1, from: '2026-11-02', to: '2026-11-02' });
    expect(dateRangeLabel(summary)).toBe('02/11/2026');
  });

  it('finds the range in an unsorted log', () => {
    const summary = traceSummary([
      milestone('Dán giấy', '2026-11-20', []),
      milestone('Chẻ nan', '2026-11-02', [image('a'), image('b')]),
      milestone('Vẽ', '2026-11-25', [image('c')]),
    ]);
    expect(summary).toMatchObject({ stages: 3, photos: 3, from: '2026-11-02', to: '2026-11-25' });
    expect(dateRangeLabel(summary)).toBe('02/11/2026 – 25/11/2026');
  });
});

describe('tracePhotos', () => {
  it('flattens photos in log order and records where each milestone starts', () => {
    const { items, starts } = tracePhotos([
      milestone('Chẻ nan', '2026-11-02', [image('a'), image('b')]),
      milestone('Phơi', '2026-11-03', []),
      milestone('Vẽ', '2026-11-04', [image('c')]),
    ]);
    expect(items.map(({ image }) => image.id)).toEqual(['a', 'b', 'c']);
    expect(starts).toEqual([0, 2, 2]);
    expect(items[2]).toMatchObject({ alt: 'Vẽ – ảnh 1', caption: 'Vẽ · 04/11/2026' });
  });
});
