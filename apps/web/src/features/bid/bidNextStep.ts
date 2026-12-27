// "Việc tiếp theo" on each card of SCR-27 (Báo giá của tôi): what the workshop does now, from the
// bid's state and its request's state. Mirrors nextStep() on the buyer's SCR-32 cards.
// Rules: FR-BID-02, 03 (revise or withdraw while Submitted), FR-BID-04 (a withdrawn bid can be
// sent again while the request still takes bids); an accepted bid carries its allotment id.
import type { Schemas } from '../../shared/api/client';

export interface BidNextStep {
  text: string;
  cta?: { label: string; to: string };
  /** `act`: the workshop has something to do; `wait`: the buyer moves next; `done`: closed. */
  tone: 'act' | 'wait' | 'done';
}

const OPEN_REQUEST = new Set<Schemas['QuoteRequestStatus']>(['SENT', 'BIDDING']);

export function bidNextStep(bid: Schemas['MyBidItem']): BidNextStep {
  const request = bid.quoteRequest.status;
  const edit = `/xuong/bao-gia/${bid.id}/sua`;
  switch (bid.status) {
    case 'SUBMITTED':
      return OPEN_REQUEST.has(request)
        ? {
            text: 'Bên mua đang so sánh báo giá. Bạn vẫn sửa được giá, số lượng và ngày xong.',
            cta: { label: 'Sửa hoặc rút', to: edit },
            tone: 'wait',
          }
        : { text: 'Yêu cầu đã đóng, báo giá không còn sửa được.', tone: 'done' };
    case 'WITHDRAWN':
      return OPEN_REQUEST.has(request)
        ? {
            text: 'Bạn đã rút báo giá này. Yêu cầu vẫn nhận báo giá nên còn gửi lại được.',
            cta: { label: 'Sửa và gửi lại', to: edit },
            tone: 'act',
          }
        : { text: 'Bạn đã rút báo giá; yêu cầu không còn nhận báo giá.', tone: 'done' };
    case 'ACCEPTED': {
      const allotment = bid.allotmentId
        ? `/xuong/phan-viec/${encodeURIComponent(bid.allotmentId)}`
        : undefined;
      if (request === 'DELIVERED')
        return {
          text: 'Bên mua đã nhận đủ hàng. Phần việc này đã xong.',
          cta: allotment ? { label: 'Xem phần việc', to: allotment } : undefined,
          tone: 'done',
        };
      if (request === 'CANCELLED')
        return { text: 'Báo giá đã được chọn nhưng yêu cầu sau đó bị hủy.', tone: 'done' };
      return {
        text: 'Bên mua đã chọn báo giá này. Làm theo phần việc và báo tiến độ ở đó.',
        cta: allotment ? { label: 'Mở phần việc', to: allotment } : undefined,
        tone: 'act',
      };
    }
    case 'REJECTED':
      return { text: 'Bên mua đã chốt với hộ khác.', tone: 'done' };
    case 'VOID':
      return {
        text:
          request === 'EXPIRED'
            ? 'Yêu cầu hết hạn mà chưa chốt, báo giá hết hiệu lực.'
            : 'Yêu cầu đã bị hủy, báo giá hết hiệu lực.',
        tone: 'done',
      };
  }
}
