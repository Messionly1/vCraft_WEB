// Nhãn và màu thống nhất cho MỌI trạng thái nghiệp vụ (FR-MEDIA-09: "mỗi trạng thái nghiệp vụ có một nhãn màu
// thống nhất trên toàn hệ thống"). Nhãn tiếng Việt theo BRD §9.5 và SRS §5. Kiểu lấy từ openapi.yaml.
import type { Schemas } from '../api/client';

/** Tông màu: neutral (chưa bắt đầu / nháp) · info (đang diễn ra) · warning (cần chú ý) ·
 * success (hoàn tất tốt) · danger (kết thúc không thành) · brand (được chọn / nổi bật) */
export type StatusTone = 'neutral' | 'info' | 'warning' | 'success' | 'danger' | 'brand';

export interface StatusInfo {
  label: string;
  tone: StatusTone;
}

type Table<T extends string> = Record<T, StatusInfo>;

export const STATUS = {
  quoteRequest: {
    DRAFT: { label: 'Nháp', tone: 'neutral' },
    SENT: { label: 'Đã đăng lên sàn', tone: 'info' },
    BIDDING: { label: 'Đang nhận báo giá', tone: 'info' },
    ACCEPTED: { label: 'Đã chốt', tone: 'brand' },
    IN_PRODUCTION: { label: 'Đang sản xuất', tone: 'warning' },
    DELIVERED: { label: 'Đã giao', tone: 'success' },
    CANCELLED: { label: 'Đã hủy', tone: 'danger' },
    EXPIRED: { label: 'Hết hạn', tone: 'neutral' },
  } satisfies Table<Schemas['QuoteRequestStatus']>,
  bid: {
    SUBMITTED: { label: 'Đang hiệu lực', tone: 'info' },
    WITHDRAWN: { label: 'Đã rút', tone: 'neutral' },
    ACCEPTED: { label: 'Được chọn', tone: 'success' },
    REJECTED: { label: 'Không được chọn', tone: 'danger' },
    VOID: { label: 'Vô hiệu', tone: 'neutral' },
  } satisfies Table<Schemas['BidStatus']>,
  allotment: {
    AWARDED: { label: 'Đã giao việc', tone: 'brand' },
    IN_PRODUCTION: { label: 'Đang sản xuất', tone: 'warning' },
    HANDED_OVER: { label: 'Hộ đã bàn giao', tone: 'info' },
    DELIVERED: { label: 'Buyer đã nhận', tone: 'success' },
  } satisfies Table<Schemas['AllotmentStatus']>,
  product: {
    DRAFT: { label: 'Nháp', tone: 'neutral' },
    PUBLIC: { label: 'Công khai', tone: 'success' },
    HIDDEN: { label: 'Ẩn', tone: 'warning' },
  } satisfies Table<Schemas['ProductStatus']>,
  batch: {
    IN_PRODUCTION: { label: 'Đang sản xuất', tone: 'warning' },
    COMPLETED: { label: 'Hoàn thành', tone: 'success' },
  } satisfies Table<Schemas['BatchStatus']>,
  showroom: {
    DRAFT: { label: 'Nháp', tone: 'neutral' },
    PUBLISHED: { label: 'Công khai', tone: 'success' },
  } satisfies Table<Schemas['ShowroomStatus']>,
  artisanProfile: {
    PENDING: { label: 'Chờ duyệt', tone: 'warning' },
    APPROVED: { label: 'Đã duyệt', tone: 'success' },
    REJECTED: { label: 'Từ chối', tone: 'danger' },
  } satisfies Table<Schemas['ArtisanProfileStatus']>,
  account: {
    ACTIVE: { label: 'Đang hoạt động', tone: 'success' },
    LOCKED: { label: 'Bị khóa', tone: 'danger' },
  } satisfies Table<Schemas['AccountStatus']>,
  news: {
    DRAFT: { label: 'Nháp', tone: 'neutral' },
    PUBLISHED: { label: 'Đã đăng', tone: 'success' },
  } satisfies Table<Schemas['NewsStatus']>,
} as const;

export type StatusKind = keyof typeof STATUS;
export type StatusOf<K extends StatusKind> = keyof (typeof STATUS)[K];

/** Nhãn + tông của một trạng thái; giá trị lạ (hợp đồng đổi mà web chưa cập nhật) hiện nguyên văn, tông neutral */
export function statusInfo<K extends StatusKind>(
  kind: K,
  status: StatusOf<K> | string,
): StatusInfo {
  const table = STATUS[kind] as Record<string, StatusInfo>;
  return table[status as string] ?? { label: String(status), tone: 'neutral' };
}

export const TONE_CLASSES: Record<StatusTone, string> = {
  neutral: 'bg-paper-dark text-ink-muted',
  info: 'bg-info-soft text-info',
  warning: 'bg-warning-soft text-warning',
  success: 'bg-success-soft text-success',
  danger: 'bg-danger-soft text-danger',
  brand: 'bg-brand-100 text-brand-800',
};
