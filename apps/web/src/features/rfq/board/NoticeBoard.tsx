import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatCalendarDate, formatThousands } from '../../../shared/lib/format';
import { StatusBadge, cn } from '../../../shared/ui';
import { IncenseCountdown } from '../visual/IncenseCountdown';
import { RequestStatusFan } from '../visual/RequestStatusFan';
import { SealedEnvelopes } from '../visual/SealedEnvelopes';
import { BIG_ORDER, noticeAge, noticeMark, tilt } from './boardLogic';
import './board.css';

// "Bảng cáo thị" (SCR-10): the board of the village communal house where notices were pasted.
// Each request is a sheet of dó paper pinned with bamboo pegs; it yellows and curls as its bid
// deadline nears, gets a red stamp when closing, a torn corner once closed. Big orders get a
// double-width sheet.

const MARK_LABEL = { new: 'Mới dán', closing: 'Sắp hết hạn', closed: 'Đã ngừng nhận' } as const;

/**
 * One sheet on the board. `preview` is the buyer's own unpublished request on the editor page:
 * the title is plain text (there is no page to open yet) and the sheet never spans two columns.
 */
export function Notice({
  item,
  now,
  preview,
  previewDescription,
}: {
  item: Schemas['QuoteRequestSummary'];
  now: number;
  preview?: boolean;
  previewDescription?: string;
}) {
  const age = preview ? 0 : noticeAge(item, now);
  const mark = preview ? null : noticeMark(item, now);
  const big = !preview && item.quantity >= BIG_ORDER;
  const Tag = preview ? 'div' : 'li';
  const style = {
    '--age': age.toFixed(3),
    '--tilt': `${tilt(item.id).toFixed(2)}deg`,
  } as CSSProperties;
  return (
    <Tag
      className={cn('vc-notice', big && 'is-big', mark && `is-${mark}`)}
      style={style}
      data-mark={mark ?? undefined}
    >
      <span className="vc-peg is-left" aria-hidden="true" />
      <span className="vc-peg is-right" aria-hidden="true" />
      {mark && (
        <span className={cn('vc-notice-stamp', `is-${mark}`)} aria-hidden="true">
          {MARK_LABEL[mark]}
        </span>
      )}
      <div className="flex items-center gap-1">
        <RequestStatusFan status={item.status} size="sm" />
        <StatusBadge kind="quoteRequest" status={item.status} />
      </div>
      {preview ? (
        <>
          <p className="vc-notice-title min-w-0 break-words font-display font-semibold leading-snug text-ink">
            {item.title || 'Chưa nhập tiêu đề'}
          </p>
          <p className="line-clamp-3 break-words text-sm text-ink-muted">
            {previewDescription?.trim() || 'Chưa nhập mô tả'}
          </p>
        </>
      ) : (
        <Link
          to={`/san-yeu-cau/${encodeURIComponent(item.id)}`}
          className="vc-notice-title inline-flex min-h-touch min-w-0 items-center break-words font-display font-semibold leading-snug text-ink hover:text-accent"
        >
          {item.title}
          {mark && <span className="sr-only"> ({MARK_LABEL[mark]})</span>}
        </Link>
      )}
      <p className="vc-notice-qty">
        {preview && item.quantity <= 0 ? (
          <strong>Chưa nhập số lượng</strong>
        ) : (
          <>
            <strong>{formatThousands(item.quantity)}</strong> chiếc
          </>
        )}
        <span className="text-ink-muted">
          {' · '}
          {item.category?.name ?? (preview ? 'Chưa chọn danh mục' : 'Chưa phân loại')}
        </span>
      </p>
      <dl className="grid gap-2 text-sm">
        <div>
          <dt className="inline text-ink-muted">Hạn nhận báo giá: </dt>
          <dd className="inline font-medium">
            {preview && !item.bidDeadline
              ? 'Chưa chọn hạn nhận báo giá'
              : formatCalendarDate(item.bidDeadline)}
          </dd>
          {item.isAcceptingBids && (
            <dd className="mt-1.5 pl-4">
              <IncenseCountdown bidDeadline={item.bidDeadline} postedAt={item.postedAt} size="sm" />
            </dd>
          )}
        </div>
        <div>
          <dt className="sr-only">Báo giá hiệu lực</dt>
          <dd>
            <SealedEnvelopes count={item.bidCount} compact />
          </dd>
        </div>
      </dl>
      {(item.isMatch || item.hasMyBid) && (
        <div className="mt-auto flex flex-wrap gap-2 text-xs font-semibold">
          {item.isMatch && <span className="vc-match-seal">Hợp nghề xưởng bạn</span>}
          {item.hasMyBid && (
            <span className="rounded-pill bg-brand-100 px-2.5 py-1 text-brand-800">
              Bạn đã báo giá
            </span>
          )}
        </div>
      )}
    </Tag>
  );
}

export function NoticeBoard({
  items,
  now,
}: {
  items: Schemas['QuoteRequestSummary'][];
  now: number;
}) {
  return (
    <div className="vc-board">
      <div className="vc-board-roof" aria-hidden="true">
        <span className="vc-board-plaque">Cáo thị · Đặt làm sỉ</span>
      </div>
      <div className="vc-board-wood">
        <ul className="vc-board-grid">
          {items.map((item) => (
            <Notice key={item.id} item={item} now={now} />
          ))}
        </ul>
      </div>
    </div>
  );
}
