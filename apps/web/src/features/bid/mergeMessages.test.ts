import { describe, expect, it } from 'vitest';
import { mergeMessages } from './mergeMessages';

const m = (id: string, minute: number) => ({
  id,
  createdAt: `2026-12-12T10:${String(minute).padStart(2, '0')}:00.000Z`,
});

describe('mergeMessages', () => {
  it('keeps older loaded messages and appends new ones once', () => {
    const shown = [m('a', 1), m('b', 2), m('c', 3)];
    const latest = [m('b', 2), m('c', 3), m('d', 4)];
    expect(mergeMessages(shown, latest).map(({ id }) => id)).toEqual(['a', 'b', 'c', 'd']);
  });
  it('starts from the fetched page when nothing is shown', () => {
    expect(mergeMessages([], [m('x', 5), m('y', 6)]).map(({ id }) => id)).toEqual(['x', 'y']);
  });
});
