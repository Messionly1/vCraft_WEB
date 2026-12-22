// "Sân đình" (đợt UX 39): phần tính toán thuần của bảng làm việc Admin và hàng chờ duyệt.
import type { Schemas } from '../../shared/api/client';

export const AUDIT_ACTIONS: Record<Schemas['AuditAction'], string> = {
  PROFILE_APPROVE: 'Duyệt hồ sơ',
  PROFILE_REJECT: 'Từ chối hồ sơ',
  ARTISAN_CREATE: 'Tạo tài khoản hộ',
  ARTISAN_INITIAL_PASSWORD_CHANGE: 'Hộ đổi mật khẩu ban đầu',
  ACCOUNT_LOCK: 'Khóa tài khoản',
  ACCOUNT_UNLOCK: 'Mở khóa tài khoản',
  RFQ_CANCEL_VIOLATION: 'Hủy yêu cầu vi phạm',
  RFQ_VIEW_CLOSED_BIDS: 'Xem báo giá đã đóng',
  RFQ_VIEW_CONVERSATION: 'Xem kênh bàn bạc',
  NEWS_CREATE: 'Tạo tin',
  NEWS_UPDATE: 'Sửa tin',
  NEWS_DELETE: 'Xóa tin',
  NEWS_PIN: 'Ghim tin',
  NEWS_UNPIN: 'Bỏ ghim tin',
};

/** Tone of the seal drawn next to an audit line: approvals green, refusals and locks red. */
export function auditTone(action: Schemas['AuditAction']): 'good' | 'bad' | 'plain' {
  if (action === 'PROFILE_APPROVE' || action === 'ACCOUNT_UNLOCK' || action === 'ARTISAN_CREATE')
    return 'good';
  if (
    action === 'PROFILE_REJECT' ||
    action === 'ACCOUNT_LOCK' ||
    action === 'RFQ_CANCEL_VIOLATION' ||
    action === 'NEWS_DELETE'
  )
    return 'bad';
  return 'plain';
}

const VN = 7 * 3_600_000;
const DAY = 86_400_000;

/** Whole calendar days (Vietnam time) a profile has waited since it was submitted. */
export function waitingDays(submittedAt: string, now = new Date()): number {
  const day = (t: number) => Math.floor((t + VN) / DAY);
  return Math.max(0, day(now.getTime()) - day(new Date(submittedAt).getTime()));
}

/** "Nộp hôm nay", "Chờ 1 ngày", "Chờ 5 ngày". */
export function waitingLabel(days: number): string {
  return days === 0 ? 'Nộp hôm nay' : `Chờ ${days} ngày`;
}

/** A profile waiting this many days or more is flagged in the queue. */
export const LONG_WAIT_DAYS = 3;

/** Next row for J / K: stays inside the list; from "no row" J goes to the first, K to the last. */
export function stepRow(current: number, delta: 1 | -1, length: number): number {
  if (length === 0) return -1;
  if (current < 0) return delta === 1 ? 0 : length - 1;
  return Math.min(length - 1, Math.max(0, current + delta));
}

/** Keys typed into a field belong to the field, not to the shortcuts. */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as HTMLElement).tagName !== 'string') return false;
  const el = target as HTMLElement;
  return /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName) || el.isContentEditable === true;
}
