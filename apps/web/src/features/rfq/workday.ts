// Bảng làm việc xưởng (SCR-20, đợt UX 36): gom các hạn chót thành tờ lịch xé và rút ra "Việc hôm nay"
// từ dữ liệu bảng làm việc đã tải (showroom, yêu cầu hợp xưởng, phần việc). Hàm thuần, để test.

export type DeadlineSheet = {
  key: string;
  date: string; // YYYY-MM-DD
  kind: 'bid' | 'allotment';
  title: string;
  to: string;
  daysLeft: number;
  overdue: boolean;
};

export type TodayTask = { key: string; text: string; to: string; tone: 'urgent' | 'normal' };

type Request = { id: string; title: string; bidDeadline: string; hasMyBid?: boolean };
type Allotment = {
  id: string;
  status: string;
  committedDate: string;
  isOverdue: boolean;
  quoteRequest: { title: string };
};

const DAY = 86_400_000;

/** Whole days from `today` to `date` (both YYYY-MM-DD, calendar days). */
export function daysBetween(today: string, date: string): number {
  const [a, b] = [today, date].map((iso) => {
    const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
    return Date.UTC(y!, m! - 1, d!);
  });
  return Math.round((b! - a!) / DAY);
}

/** "Hôm nay", "Ngày mai", "Còn 5 ngày", "Quá hạn 2 ngày". */
export function daysLeftLabel(days: number): string {
  if (days === 0) return 'Hôm nay';
  if (days === 1) return 'Ngày mai';
  if (days > 1) return `Còn ${days} ngày`;
  return `Quá hạn ${-days} ngày`;
}

/** Upcoming deadlines, soonest first; overdue allotments stay on top until they are delivered. */
export function deadlineSheets(
  today: string,
  requests: Request[],
  allotments: Allotment[],
  limit = 6,
): DeadlineSheet[] {
  const sheets: DeadlineSheet[] = [];
  for (const request of requests) {
    const daysLeft = daysBetween(today, request.bidDeadline);
    // Requests already bid on are the buyer's move now; past deadlines are closed.
    if (request.hasMyBid || daysLeft < 0) continue;
    sheets.push({
      key: `r-${request.id}`,
      date: request.bidDeadline,
      kind: 'bid',
      title: request.title,
      to: `/san-yeu-cau/${request.id}`,
      daysLeft,
      overdue: false,
    });
  }
  for (const allotment of allotments) {
    if (allotment.status === 'HANDED_OVER' || allotment.status === 'DELIVERED') continue;
    const daysLeft = daysBetween(today, allotment.committedDate);
    sheets.push({
      key: `a-${allotment.id}`,
      date: allotment.committedDate,
      kind: 'allotment',
      title: allotment.quoteRequest.title,
      to: `/xuong/phan-viec/${allotment.id}`,
      daysLeft,
      overdue: allotment.isOverdue || daysLeft < 0,
    });
  }
  return sheets
    .sort((a, b) => a.daysLeft - b.daysLeft || a.title.localeCompare(b.title, 'vi'))
    .slice(0, limit);
}

/** A short to-do list for today, most urgent first, at most `limit` lines. */
export function todayTasks(
  today: string,
  data: { missingForPublish: number; requests: Request[]; allotments: Allotment[] },
  limit = 5,
): TodayTask[] {
  const urgent: TodayTask[] = [];
  const normal: TodayTask[] = [];
  for (const allotment of data.allotments) {
    const to = `/xuong/phan-viec/${allotment.id}`;
    const title = allotment.quoteRequest.title;
    if (allotment.status === 'AWARDED')
      urgent.push({
        key: `start-${allotment.id}`,
        text: `Bắt đầu sản xuất “${title}”`,
        to,
        tone: 'urgent',
      });
    else if (allotment.status === 'IN_PRODUCTION' && allotment.isOverdue)
      urgent.push({
        key: `late-${allotment.id}`,
        text: `Trễ hạn: báo tiến độ “${title}”`,
        to,
        tone: 'urgent',
      });
    else if (
      allotment.status === 'IN_PRODUCTION' &&
      daysBetween(today, allotment.committedDate) <= 7
    )
      normal.push({
        key: `soon-${allotment.id}`,
        text: `Sắp đến hạn giao “${title}”: gắn lô, báo bàn giao`,
        to,
        tone: 'normal',
      });
  }
  for (const request of data.requests) {
    const days = daysBetween(today, request.bidDeadline);
    if (request.hasMyBid || days < 0 || days > 3) continue;
    (days <= 1 ? urgent : normal).push({
      key: `bid-${request.id}`,
      text: `Gửi báo giá “${request.title}” (${daysLeftLabel(days).toLowerCase()})`,
      to: `/san-yeu-cau/${request.id}/bao-gia`,
      tone: days <= 1 ? 'urgent' : 'normal',
    });
  }
  if (data.missingForPublish > 0)
    normal.push({
      key: 'showroom',
      text: `Hoàn thiện showroom: còn ${data.missingForPublish} mục để công khai`,
      to: '/xuong/showroom',
      tone: 'normal',
    });
  return [...urgent, ...normal].slice(0, limit);
}
