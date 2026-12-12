import type { CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatCalendarDate, formatThousands } from '../../../shared/lib/format';
import { cn, Skeleton } from '../../../shared/ui';
import { types as newsTypes } from '../../news/api';
import { bidClosesAt, incenseLeft, remainingLabel } from '../../rfq/visual/rfqVisual';
import { tiltFor } from './villageData';

// SCR-01 "Bảng tin đình làng" (FR-SHOW-11): the latest news pinned as paper notes next to the open quote
// requests posted as sealed notices (cáo thị), on the wooden board of the village hall.

type News = Schemas['NewsListItem'];
type Request = Schemas['QuoteRequestSummary'];

const dayFormat = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

function HallRoof() {
  return (
    <svg className="vc-dinh-roof" viewBox="0 0 600 70" preserveAspectRatio="none" aria-hidden="true">
      <path
        d="M0 58 C 40 56 70 40 120 34 L 480 34 C 530 40 560 56 600 58 L 586 64 L 14 64 Z"
        fill="#4a2a18"
      />
      <path d="M120 34 C 200 16 400 16 480 34 Z" fill="#5b3420" />
      <path
        d="M40 54 C 80 46 110 38 150 34 M 560 54 C 520 46 490 38 450 34"
        fill="none"
        stroke="#c1904f"
        strokeWidth="2"
        strokeDasharray="7 5"
      />
      <path d="M0 58 C -4 48 4 40 14 44" fill="none" stroke="#4a2a18" strokeWidth="5" strokeLinecap="round" />
      <path d="M600 58 C 604 48 596 40 586 44" fill="none" stroke="#4a2a18" strokeWidth="5" strokeLinecap="round" />
      <circle cx="300" cy="22" r="7" fill="#b3261e" />
      <path d="M292 22 h16 M300 14 v16" stroke="#e4cba0" strokeWidth="1.6" />
    </svg>
  );
}

function Note({ item }: { item: News }) {
  return (
    <li className="vc-dinh-pinned" style={{ '--vc-dinh-tilt': `${tiltFor(item.id, 1.6)}deg` } as CSSProperties}>
      <Link to={`/tin-tuc/${item.id}`} className="vc-dinh-note">
        <span className="vc-dinh-pin" aria-hidden="true" />
        {item.coverImage && (
          <span className="vc-dinh-photo" aria-hidden="true">
            <img src={item.coverImage.urls.thumb} alt="" loading="lazy" decoding="async" draggable={false} />
          </span>
        )}
        <span className="vc-dinh-note-text">
          <span className="vc-dinh-kind">
            {newsTypes[item.type]}
            {item.isPinned && <span className="vc-dinh-hot">Ghim</span>}
          </span>
          <span className="vc-dinh-note-title">{item.title}</span>
          <span className="vc-dinh-note-excerpt">{item.excerpt}</span>
          <time className="vc-dinh-date" dateTime={item.publishedAt}>
            {dayFormat.format(new Date(item.publishedAt))}
          </time>
        </span>
      </Link>
    </li>
  );
}

function Notice({ item, now }: { item: Request; now: number }) {
  const closesAt = bidClosesAt(item.bidDeadline);
  const label = item.isAcceptingBids ? remainingLabel(closesAt - now) : null;
  const share = item.isAcceptingBids ? incenseLeft(closesAt, now, item.postedAt) : 0;
  return (
    <li className="vc-dinh-pinned" style={{ '--vc-dinh-tilt': `${tiltFor(item.id, 1.2)}deg` } as CSSProperties}>
      <Link to={`/san-yeu-cau/${item.id}`} className="vc-dinh-notice">
        <span className="vc-dinh-pin is-red" aria-hidden="true" />
        <span className="vc-dinh-notice-head">
          <span className="vc-dinh-notice-word">Cáo thị</span>
          <span className={cn('vc-dinh-seal', !item.isAcceptingBids && 'is-closed')}>
            {item.isAcceptingBids ? 'Đang nhận' : 'Đã đóng'}
          </span>
        </span>
        <span className="vc-dinh-qty">
          <span className="vc-dinh-qty-num">{formatThousands(item.quantity)}</span>
          <span className="vc-dinh-qty-unit">chiếc</span>
        </span>
        <span className="vc-dinh-notice-title">{item.title}</span>
        {item.category && <span className="vc-dinh-notice-cat">{item.category.name}</span>}
        <span className="vc-dinh-incense" aria-hidden="true">
          <span style={{ width: `${Math.max(share * 100, label ? 4 : 0)}%` }} />
        </span>
        <span className="vc-dinh-notice-foot">
          <span>
            Hạn nhận:{' '}
            <time dateTime={item.bidDeadline}>{formatCalendarDate(item.bidDeadline)}</time>
            {label && <span className="vc-dinh-left"> · {label.toLowerCase()}</span>}
          </span>
          <span>{item.bidCount > 0 ? `${item.bidCount} báo giá kín` : 'Chưa có báo giá'}</span>
        </span>
      </Link>
    </li>
  );
}

export function DinhBoard({
  loading,
  news,
  requests,
}: {
  loading: boolean;
  news: News[];
  requests: Request[];
}) {
  // Both blocks are optional on SCR-01: with nothing to post the board is not put up at all.
  if (!loading && news.length === 0 && requests.length === 0) return null;
  const now = Date.now();
  return (
    <section className="vc-dinh" aria-labelledby="vc-dinh-title">
      <div className="mx-auto w-full max-w-page px-4 sm:px-6">
        <div className="vc-dinh-frame">
          <HallRoof />
          <div className="vc-dinh-board">
            <h2 id="vc-dinh-title" className="vc-dinh-plaque">
              Bảng tin đình làng
            </h2>
            <div
              className={cn(
                'vc-dinh-cols',
                news.length > 0 && requests.length > 0 && 'has-both',
              )}
            >
              {(loading || news.length > 0) && (
                <div>
                  <div className="vc-dinh-col-head">
                    <h3>Tin mới</h3>
                    <span>việc làng tuần này</span>
                  </div>
                  {loading ? (
                    <div className="space-y-3" role="status">
                      <span className="sr-only">Đang tải tin mới</span>
                      <Skeleton className="h-28" />
                      <Skeleton className="h-28" />
                    </div>
                  ) : (
                    <ul className="vc-dinh-list">
                      {news.map((item) => (
                        <Note key={item.id} item={item} />
                      ))}
                    </ul>
                  )}
                  <Link to="/tin-tuc" className="vc-dinh-more">
                    Đọc thêm tin làng <span aria-hidden="true">→</span>
                  </Link>
                </div>
              )}
              {(loading || requests.length > 0) && (
                <div>
                  <div className="vc-dinh-col-head">
                    <h3>Yêu cầu đang nhận báo giá</h3>
                    <span>cáo thị đặt làm quạt</span>
                  </div>
                  {loading ? (
                    <div className="space-y-3" role="status">
                      <span className="sr-only">Đang tải yêu cầu</span>
                      <Skeleton className="h-36" />
                    </div>
                  ) : (
                    <ul className="vc-dinh-list">
                      {requests.map((item) => (
                        <Notice key={item.id} item={item} now={now} />
                      ))}
                    </ul>
                  )}
                  <Link to="/san-yeu-cau" className="vc-dinh-more">
                    Cả sàn yêu cầu <span aria-hidden="true">→</span>
                  </Link>
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
