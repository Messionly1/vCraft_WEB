import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../shared/api/client';
import { groupThreads, threadStatus } from './threads';

let n = 0;
const item = (
  type: Schemas['Notification']['type'],
  quoteRequestId?: string,
  read = false,
): Schemas['Notification'] => ({
  id: `n${n++}`,
  type,
  summary: 's',
  createdAt: '2026-12-11T00:00:00Z',
  readAt: read ? '2026-12-11T01:00:00Z' : null,
  ...(quoteRequestId
    ? { target: { type: 'BID', id: `b${n}`, quoteRequestId } }
    : { target: { type: 'ARTISAN_PROFILE', id: 'p' } }),
});

describe('notification threads', () => {
  it('groups by quote request, newest thread first, with the furthest stage', () => {
    const threads = groupThreads([
      item('NTF_11', 'q1'),
      item('NTF_02', 'q2', true),
      item('NTF_02', 'q1', true),
      item('NTF_16'),
      item('NTF_06', 'q1'),
    ]);
    expect(threads.map(({ key }) => key)).toEqual(['q1', 'q2', 'other']);
    expect(threads[0]).toMatchObject({ stage: 3, unread: 2 });
    expect(threadStatus(threads[0]!)).toBe('Đã tới chặng Sản xuất');
    expect(threadStatus(threads[1]!)).toBe('Đã tới chặng Báo giá');
    expect(threadStatus(threads[2]!)).toBe('Hồ sơ và tài khoản');
  });

  it('marks cancelled and expired requests', () => {
    const [cancelled] = groupThreads([item('NTF_08', 'q1'), item('NTF_02', 'q1')]);
    expect(threadStatus(cancelled!)).toBe('Yêu cầu đã hủy');
    const [expired] = groupThreads([item('NTF_10', 'q2')]);
    expect(threadStatus(expired!)).toBe('Yêu cầu đã hết hạn');
  });
});
