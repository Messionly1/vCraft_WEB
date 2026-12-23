// "Thư báo giá" (đợt UX 40, SCR-28): bản xem trước báo giá viết như một lá thư đặt trên phong bì, cập
// nhật ngay khi nhập. Thước ngân sách cho thấy đơn giá đứng đâu so với ngân sách / chiếc của người mua.
// Chỉ đọc từ form; nút gửi vẫn ở form. Chữ trong thư là nội dung thật (không aria-hidden).
import type { CSSProperties } from 'react';
import { formatCalendarDate, formatThousands, formatVnd } from '../../shared/lib/format';
import { vndInWords } from '../../shared/lib/inputAssist';
import { cn } from '../../shared/ui/cn';
import { budgetFit, shareOfRequest } from './budgetFit';
import './bidLetter.css';

export function BidLetter({
  requestTitle,
  requestQuantity,
  budget,
  unitPrice,
  quantity,
  completionDate,
  deadline,
  version,
}: {
  requestTitle: string;
  requestQuantity: number;
  budget?: number | null;
  unitPrice: number;
  quantity: number;
  completionDate: string;
  deadline?: string;
  /** Version this letter will become when saved (revisions are immutable new versions, BRULE-21). */
  version?: number;
}) {
  const total = unitPrice > 0 && quantity > 0 ? unitPrice * quantity : 0;
  const fit = budgetFit(unitPrice, budget, requestQuantity);
  const share = shareOfRequest(quantity, requestQuantity);
  const late = Boolean(deadline && completionDate && completionDate > deadline.slice(0, 10));
  const blank = <span className="vc-bidletter-blank">…</span>;
  return (
    <section aria-label="Xem trước thư báo giá" className="vc-bidletter">
      <div aria-hidden="true" className="vc-bidletter-flap" />
      <div className="vc-bidletter-paper">
        <p className="vc-bidletter-eyebrow">
          Thư báo giá{version ? ` · phiên bản ${version}` : ''}
        </p>
        <p className="vc-bidletter-to">
          Kính gửi người đặt <q>{requestTitle}</q>
        </p>
        <dl className="vc-bidletter-lines">
          <div>
            <dt>Xưởng xin nhận</dt>
            <dd>
              {quantity > 0 ? `${formatThousands(quantity)} chiếc` : blank}
              {share > 0 && <small> · {share}% đơn</small>}
            </dd>
          </div>
          <div>
            <dt>Đơn giá</dt>
            <dd>{unitPrice > 0 ? `${formatVnd(unitPrice)}/chiếc` : blank}</dd>
          </div>
          <div>
            <dt>Thành tiền</dt>
            <dd>
              <strong>{total > 0 ? formatVnd(total) : blank}</strong>
              {total > 0 && <small className="block">{vndInWords(total)}</small>}
            </dd>
          </div>
          <div>
            <dt>Hoàn thành</dt>
            <dd className={cn(late && 'is-late')}>
              {completionDate ? formatCalendarDate(completionDate) : blank}
              {late && <small className="block">Sau hạn giao của người mua</small>}
            </dd>
          </div>
        </dl>
        {fit && (
          <div className="vc-bidletter-ruler">
            <div
              className="vc-bidletter-track"
              aria-hidden="true"
              style={{ '--mark': fit.marker } as CSSProperties}
            >
              <span className="vc-bidletter-budget" />
              <span className={cn('vc-bidletter-mark', `is-${fit.tone}`)} />
            </div>
            <p className={cn('vc-bidletter-fit', `is-${fit.tone}`)}>
              {fit.label}
              <small> · ngân sách ≈ {formatVnd(fit.perPiece)}/chiếc</small>
            </p>
          </div>
        )}
        <p className="vc-bidletter-note">
          Báo giá kín: chỉ người mua thấy. Sửa sau khi gửi sẽ thành phiên bản mới, người mua thấy đủ
          các phiên bản.
        </p>
        <span aria-hidden="true" className="vc-bidletter-seal">
          Kín
        </span>
      </div>
    </section>
  );
}
