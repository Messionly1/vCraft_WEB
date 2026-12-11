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

  it('ends the thread for a workshop whose bid was not chosen (NTF-07)', () => {
    const [rejected] = groupThreads([item('NTF_07', 'q1'), item('NTF_02', 'q1', true)]);
    expect(rejected!.ending).toBe('rejected');
    expect(threadStatus(rejected!)).toBe('Báo giá không được chọn');
  });

  it('calls a matching new request "Yêu cầu mới" for the artisan (NTF-01)', () => {
    const [fresh] = groupThreads([item('NTF_01', 'q1')]);
    expect(threadStatus(fresh!)).toBe('Yêu cầu mới');
  });

  it('describes only the newest notification when the list is partial', () => {
    // Unread filter after NTF-09 was read: the furthest stage left is not the current status.
    const [thread] = groupThreads([item('NTF_02', 'q1')]);
    expect(threadStatus(thread!, true)).toBe('Thông báo mới nhất: chặng báo giá');
    const [ended] = groupThreads([item('NTF_09', 'q2'), item('NTF_02', 'q2')]);
    expect(threadStatus(ended!, true)).toBe('Thông báo mới nhất: yêu cầu đã hủy');
    expect(threadStatus(groupThreads([item('NTF_16')])[0]!, true)).toBe('Hồ sơ và tài khoản');
    const [message] = groupThreads([item('NTF_05', 'q3'), item('NTF_11', 'q3', true)]);
    expect(threadStatus(message!, true)).toBe('Thông báo mới nhất: tin nhắn mới');
  });
});
