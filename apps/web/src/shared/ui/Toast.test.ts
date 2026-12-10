import { describe, expect, it } from 'vitest';
import { pushToast, TOAST_LIMIT, type ToastItem } from './Toast';

const toast = (id: number): ToastItem => ({ id, tone: 'success', message: `#${id}` });

describe('pushToast', () => {
  it('adds the newest toast last', () => {
    expect(pushToast([toast(1)], toast(2)).map(({ id }) => id)).toEqual([1, 2]);
  });
  it(`keeps at most ${TOAST_LIMIT} on screen, dropping the oldest`, () => {
    let list: ToastItem[] = [];
    for (let id = 1; id <= 5; id++) list = pushToast(list, toast(id));
    expect(list.map(({ id }) => id)).toEqual([3, 4, 5]);
  });
});
