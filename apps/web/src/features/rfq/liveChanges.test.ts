import { describe, expect, it } from 'vitest';
import { allotmentChanges, bidChanges, ownBidChange, requestStatusChange } from './liveChanges';

const bid = (id: string, status = 'SUBMITTED', currentVersion = 1) => ({
  id,
  status,
  currentVersion,
  artisan: { name: `Hộ ${id}` },
});

describe('liveChanges', () => {
  it('announces new, edited and withdrawn bids only', () => {
    expect(
      bidChanges([bid('a'), bid('b')], [bid('a', 'SUBMITTED', 2), bid('b', 'WITHDRAWN'), bid('c')]),
    ).toEqual([
      'Hộ a vừa sửa báo giá (phiên bản 2)',
      'Hộ b đã rút báo giá',
      'Hộ c vừa gửi báo giá mới',
    ]);
    expect(bidChanges([bid('a')], [bid('a')])).toEqual([]);
  });

  it('names the new request status', () => {
    expect(requestStatusChange('BIDDING', 'BIDDING')).toEqual([]);
    expect(requestStatusChange('BIDDING', 'ACCEPTED')).toEqual(['Yêu cầu chuyển sang "Đã chốt"']);
  });

  it('reports allotment steps and progress, not unknown rows', () => {
    const before = [
      { id: 'x', status: 'IN_PRODUCTION', progressPercent: 20, artisan: { name: 'Hộ x' } },
    ];
    expect(allotmentChanges(before, [{ ...before[0]!, progressPercent: 60 }])).toEqual([
      'Hộ x cập nhật tiến độ 60%',
    ]);
    expect(allotmentChanges(before, [{ ...before[0]!, status: 'HANDED_OVER' }])).toEqual([
      'Hộ x báo đã bàn giao hàng',
    ]);
    expect(allotmentChanges([], before)).toEqual([]);
  });

  it('tells a workshop the buyer decision', () => {
    expect(ownBidChange('SUBMITTED', 'ACCEPTED')).toEqual(['Người mua đã chọn báo giá của bạn']);
    expect(ownBidChange('SUBMITTED', 'SUBMITTED')).toEqual([]);
  });
});
