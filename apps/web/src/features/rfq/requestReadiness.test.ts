import { describe, expect, it } from 'vitest';
import type { RequestFormState } from './requestForm';
import { helpfulExtras, publishReadiness } from './requestReadiness';

const empty: RequestFormState = {
  title: '',
  categoryId: '',
  referenceProductId: '',
  stageIds: [],
  quantity: '',
  description: '',
  budget: '',
  bidDeadline: '',
  deliveryDeadline: '',
};

const ready: RequestFormState = {
  ...empty,
  title: 'Quạt giấy in logo cho hội nghị',
  categoryId: 'c1',
  quantity: '2000',
  description: 'Quạt giấy dó, in logo hai mặt, nan tre chuốt mỏng, đóng hộp 50 chiếc.',
  bidDeadline: '2026-12-21',
  deliveryDeadline: '2027-01-20',
};

describe('publishReadiness', () => {
  it('lists every publish rule as open on an empty form', () => {
    const items = publishReadiness(empty, '2026-12-14');
    expect(items.map((item) => item.key)).toEqual([
      'title',
      'categoryId',
      'quantity',
      'description',
      'bidDeadline',
      'deliveryDeadline',
    ]);
    expect(items.every((item) => !item.done && item.problem)).toBe(true);
  });

  it('is all done when the form can be published', () => {
    expect(publishReadiness(ready, '2026-12-14').every((item) => item.done)).toBe(true);
  });

  it('explains a short title instead of only flagging it', () => {
    const title = publishReadiness({ ...ready, title: 'Quạt' }, '2026-12-14')[0];
    expect(title).toMatchObject({ done: false, section: 1 });
    expect(title?.problem).toContain('10 ký tự');
  });

  it('flags a delivery date before the bid deadline', () => {
    const items = publishReadiness({ ...ready, deliveryDeadline: '2026-12-20' }, '2026-12-14');
    expect(items.find((item) => item.key === 'deliveryDeadline')?.done).toBe(false);
  });
});

describe('helpfulExtras', () => {
  it('counts a reference product or an attachment as a sample', () => {
    expect(helpfulExtras(empty, 0)[2]?.done).toBe(false);
    expect(helpfulExtras(empty, 1)[2]?.done).toBe(true);
    expect(helpfulExtras({ ...empty, referenceProductId: 'p1' }, 0)[2]?.done).toBe(true);
  });
});
