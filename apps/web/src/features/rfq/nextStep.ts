// "Việc tiếp theo" on each card of SCR-32: what the buyer should do now, from the request's state
// and dates. Rules: FR-RFQ-13 (accepting works before and after the bid deadline, only while
// Bidding) and ADR-04 (a Bidding request expires 7 days after its bid deadline, Vietnam calendar).
import type { Schemas } from '../../shared/api/client';
import { formatCalendarDate } from '../../shared/lib/format';
import { addDays } from '../../shared/lib/inputAssist';

export const AWARD_GRACE_DAYS = 7;

export interface NextStep {
  text: string;
  /** The call to action, when there is one. */
  cta?: { label: string; to: string };
  /** `urgent`: the buyer is the one holding things up and a date is close. */
  tone: 'act' | 'urgent' | 'wait' | 'done';
}

export function nextStep(item: Schemas['MyQuoteRequestItem'], today: string): NextStep {
  const detail = `/mua-si/yeu-cau/${item.id}`;
  switch (item.status) {
    case 'DRAFT':
      return {
        text: 'Bản nháp chưa đăng: các xưởng chưa thấy yêu cầu này.',
        cta: { label: 'Soạn tiếp và đăng', to: `${detail}/sua` },
        tone: 'act',
      };
    case 'SENT':
      return {
        text: item.bidDeadline
          ? `Đang chờ xưởng gửi báo giá, nhận đến hết ${formatCalendarDate(item.bidDeadline)}.`
          : 'Đang chờ xưởng gửi báo giá.',
        tone: 'wait',
      };
    case 'BIDDING': {
      const count = `${item.bidCount} báo giá`;
      if (item.bidDeadline && item.bidDeadline < today) {
        const lastDay = addDays(item.bidDeadline, AWARD_GRACE_DAYS);
        return {
          text: `Đã hết hạn nhận. Chốt ${count} trước hết ${formatCalendarDate(lastDay)}, sau đó yêu cầu tự hết hạn.`,
          cta: { label: 'So sánh và chốt', to: detail },
          tone: 'urgent',
        };
      }
      return {
        text: `Đã có ${count}. Bạn chốt được ngay, không cần chờ hết hạn nhận.`,
        cta: { label: 'So sánh báo giá', to: detail },
        tone: 'act',
      };
    }
    case 'ACCEPTED':
    case 'IN_PRODUCTION':
      return {
        // My-requests rows carry no allotment status, so this line must also fit a Handed Over
        // allotment that waits for the buyer's own confirmation (FR-RFQ-19).
        text: 'Theo dõi tiến độ; khi hộ báo đã bàn giao, xác nhận đã nhận hàng ở đây.',
        cta: { label: 'Theo dõi tiến độ', to: detail },
        tone: 'wait',
      };
    case 'DELIVERED':
      return { text: 'Đã nhận đủ hàng.', tone: 'done' };
    case 'EXPIRED':
      return {
        text: 'Hết hạn mà chưa chốt báo giá nào.',
        cta: { label: 'Tạo yêu cầu mới', to: '/mua-si/yeu-cau/moi' },
        tone: 'done',
      };
    case 'CANCELLED':
      return { text: 'Yêu cầu đã hủy.', tone: 'done' };
  }
}
