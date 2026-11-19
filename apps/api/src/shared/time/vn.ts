// Thời gian theo giờ Việt Nam (UTC+7, không có giờ mùa hè): AS-SRS-04, ADR-11, design §6.
// Ngày lịch là chuỗi 'YYYY-MM-DD'; thời điểm là Date (UTC).

const VN_OFFSET_MS = 7 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function assertDate(date: string): void {
  if (!DATE_RE.test(date) || Number.isNaN(Date.parse(`${date}T00:00:00Z`))) {
    throw new Error(`Ngày không hợp lệ: ${date}`);
  }
}

/** Ngày lịch Việt Nam của một thời điểm, dạng 'YYYY-MM-DD' */
export function vnDate(at: Date = new Date()): string {
  return new Date(at.getTime() + VN_OFFSET_MS).toISOString().slice(0, 10);
}

/** Thời điểm 00:00 giờ Việt Nam của ngày lịch `date` */
export function vnStartOfDay(date: string): Date {
  assertDate(date);
  return new Date(Date.parse(`${date}T00:00:00.000Z`) - VN_OFFSET_MS);
}

/** Cộng / trừ số ngày lịch */
export function addDays(date: string, days: number): string {
  assertDate(date);
  return new Date(Date.parse(`${date}T00:00:00.000Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Số ngày lịch từ `from` tới `to` (to − from) */
export function diffDays(from: string, to: string): number {
  assertDate(from);
  assertDate(to);
  return Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / DAY_MS);
}

/**
 * Hạn nhận báo giá có hiệu lực tới 23:59:59 giờ VN của ngày đó, nên thời điểm đóng là
 * 00:00 giờ VN của ngày kế tiếp (= bidDeadline 17:00 UTC). "Còn nhận báo giá" ⇔ now < bidClosesAt.
 */
export function bidClosesAt(bidDeadline: string): Date {
  return vnStartOfDay(addDays(bidDeadline, 1));
}

/** Thứ trong tuần theo giờ VN: 1 = Thứ Hai … 7 = Chủ nhật (ISO 8601) */
export function vnIsoWeekday(at: Date = new Date()): number {
  const d = new Date(at.getTime() + VN_OFFSET_MS).getUTCDay();
  return d === 0 ? 7 : d;
}

/** Giờ phút theo giờ VN, dạng 'HH:mm' */
export function vnTimeOfDay(at: Date = new Date()): string {
  return new Date(at.getTime() + VN_OFFSET_MS).toISOString().slice(11, 16);
}
