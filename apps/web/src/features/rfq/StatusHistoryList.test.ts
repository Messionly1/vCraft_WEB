import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../shared/api/client';
import { describeTransition } from './StatusHistoryList';

const item = (over: Partial<Schemas['StatusHistoryItem']>): Schemas['StatusHistoryItem'] => ({
  id: '1',
  entityType: 'QUOTE_REQUEST',
  entityId: 'r1',
  toStatus: 'SENT',
  transitionCode: 'ST-02',
  actorName: 'Buyer',
  createdAt: '2026-12-10T09:00:00Z',
  ...over,
});

describe('describeTransition', () => {
  it('names request statuses in Vietnamese, not as enums', () => {
    const text = describeTransition(item({ fromStatus: 'DRAFT', toStatus: 'SENT' }));
    expect(text).toMatch(/^Yêu cầu: /);
    expect(text).not.toMatch(/DRAFT|SENT/);
  });

  it('names the workshop of a bid and its version', () => {
    const names = new Map([['b1', 'Xưởng A']]);
    const text = describeTransition(
      item({
        entityType: 'BID',
        entityId: 'b1',
        fromStatus: 'SUBMITTED',
        toStatus: 'ACCEPTED',
        bidVersionNo: 2,
      }),
      names,
    );
    expect(text).toMatch(/^Báo giá Xưởng A: .+ → .+ \(phiên bản 2\)$/);
    expect(text).not.toMatch(/SUBMITTED|ACCEPTED/);
  });

  it('marks a new allotment as created', () => {
    expect(
      describeTransition(item({ entityType: 'ALLOTMENT', entityId: 'a1', toStatus: 'AWARDED' })),
    ).toMatch(/^Phần việc: tạo mới, /);
  });
});
