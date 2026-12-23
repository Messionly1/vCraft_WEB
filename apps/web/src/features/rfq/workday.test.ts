import { describe, expect, it } from 'vitest';
import { daysBetween, daysLeftLabel, deadlineSheets, todayTasks } from './workday';

const today = '2026-12-22';
const allot = (id: string, status: string, committedDate: string, isOverdue = false) => ({
  id,
  status,
  committedDate,
  isOverdue,
  quoteRequest: { title: `Việc ${id}` },
});

describe('workday', () => {
  it('counts calendar days and names them', () => {
    expect(daysBetween(today, '2026-12-22')).toBe(0);
    expect(daysBetween(today, '2027-01-01')).toBe(10);
    expect(daysLeftLabel(1)).toBe('Ngày mai');
    expect(daysLeftLabel(-2)).toBe('Quá hạn 2 ngày');
  });

  it('stacks deadlines soonest first, skipping bid-on, closed and handed-over ones', () => {
    const sheets = deadlineSheets(
      today,
      [
        { id: 'a', title: 'A', bidDeadline: '2026-12-25' },
        { id: 'b', title: 'B', bidDeadline: '2026-12-23', hasMyBid: true },
        { id: 'c', title: 'C', bidDeadline: '2026-12-20' },
      ],
      [allot('1', 'IN_PRODUCTION', '2026-12-20', true), allot('2', 'HANDED_OVER', '2026-12-23')],
    );
    expect(sheets.map((sheet) => sheet.key)).toEqual(['a-1', 'r-a']);
    expect(sheets[0]).toMatchObject({ overdue: true, daysLeft: -2 });
  });

  it('lists urgent work first and caps the list', () => {
    const tasks = todayTasks(today, {
      missingForPublish: 2,
      requests: [{ id: 'r', title: 'R', bidDeadline: '2026-12-23' }],
      allotments: [
        allot('1', 'IN_PRODUCTION', '2026-12-26'),
        allot('2', 'AWARDED', '2027-01-20'),
        allot('3', 'IN_PRODUCTION', '2026-12-01', true),
      ],
    });
    expect(tasks.map((task) => task.key)).toEqual([
      'start-2',
      'late-3',
      'bid-r',
      'soon-1',
      'showroom',
    ]);
    expect(tasks[2]!.to).toBe('/san-yeu-cau/r/bao-gia');
    expect(todayTasks(today, { missingForPublish: 1, requests: [], allotments: [] }, 0)).toEqual(
      [],
    );
  });
});
