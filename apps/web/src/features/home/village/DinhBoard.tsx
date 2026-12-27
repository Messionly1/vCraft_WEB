import { useEffect, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { loadBrushFont } from '../../../shared/lib/brushFont';
import { formatCalendarDate, formatThousands } from '../../../shared/lib/format';
import { cn, Skeleton } from '../../../shared/ui';
import { types as newsTypes } from '../../news/api';
import { bidClosesAt, incenseLeft, remainingLabel } from '../../rfq/visual/rfqVisual';
import { Lantern, NightSparks } from './villageArt';
import { tiltFor } from './villageData';

// SCR-01 "Bảng tin đình làng" (FR-SHOW-11), the festival night: under the hall's curled roof and its
// lanterns, the latest news is nailed up on rice paper and open quote requests are posted as sealed
// notices (cáo thị) whose bidding time burns down like a stick of incense.

type News = Schemas['NewsListItem'];
type Request = Schemas['QuoteRequestSummary'];

const dayFormat = new Intl.DateTimeFormat('vi-VN', {
  day: '2-digit',
  month: '2-digit',
  year: 'numeric',
  timeZone: 'Asia/Ho_Chi_Minh',
});

/** Parallel sentences on the two pillars, one word a line as on a hall's lacquered couplet boards. */
const COUPLET: [string[], string[]] = [
  ['Gió', 'quạt', 'Chàng', 'Sơn', 'mát'],
  ['Tin', 'làng', 'khắp', 'bốn', 'phương'],
];

const TILES = Array.from({ length: 47 }, (_, i) => {
  const x = 130 + i * 12;
  const lean = (x - 410) * 0.1;
  return `M${x} 64 Q ${x + lean * 0.4} 96 ${x + lean} 126`;
}).join(' ');

function HallRoof() {
  return (
    <svg
      className="vc-dinh-roof"
      viewBox="0 0 820 150"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      {/* upper tier */}
      <path
        d="M250 34 H570 C 590 46 606 54 628 56 L 612 66 H208 L 192 56 C 214 54 230 46 250 34 Z"
        fill="#3a1610"
      />
      <path d="M244 28 H576 L 570 35 H250 Z" fill="#4d1d12" />
      {/* lower, sweeping tier */}
      <path
        d="M128 62 H692 C 724 96 762 116 812 118 C 800 130 784 136 764 138 H56 C 36 136 20 130 8 118 C 58 116 96 96 128 62 Z"
        fill="#3a1610"
      />
      <path d={TILES} fill="none" stroke="#24100b" strokeWidth="2" opacity="0.85" />
      <path
        d="M8 118 C 58 116 96 96 128 62 M692 62 C 724 96 762 116 812 118 M192 56 C 214 54 230 46 250 34 M570 34 C 590 46 606 54 628 56"
        fill="none"
        stroke="#d6a04e"
        strokeWidth="1.6"
        opacity="0.55"
      />
      <path d="M48 138 H772 L 764 148 H56 Z" fill="#24100b" />
      {/* dragon-tail eaves */}
      <path
        d="M10 119 C -4 110 -2 86 18 80 C 14 92 18 100 28 104"
        fill="none"
        stroke="#3a1610"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M810 119 C 824 110 822 86 802 80 C 806 92 802 100 792 104"
        fill="none"
        stroke="#3a1610"
        strokeWidth="7"
        strokeLinecap="round"
      />
      <path
        d="M194 57 C 184 50 186 38 196 36 M626 57 C 636 50 634 38 624 36"
        fill="none"
        stroke="#3a1610"
        strokeWidth="5"
        strokeLinecap="round"
      />
      {/* "two dragons facing the moon" on the ridge, reduced to curls and a pearl */}
      <path
        d="M300 28 C 320 10 350 14 368 22 M520 28 C 500 10 470 14 452 22"
        fill="none"
        stroke="#c9963f"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M288 28 c -6 -10 0 -18 8 -16 M532 28 c 6 -10 0 -18 -8 -16"
        fill="none"
        stroke="#c9963f"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="410" cy="18" r="9" fill="#e0452c" />
      <circle cx="407" cy="15" r="2.6" fill="#ffd6a0" />
      <path
        d="M396 26 c -8 -2 -10 -8 -6 -12 M424 26 c 8 -2 10 -8 6 -12"
        fill="none"
        stroke="#e8b04a"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

function Pillar({ words }: { words: string[] }) {
  return (
    <div className="vc-dinh-pillar" aria-hidden="true">
      <span className="vc-dinh-pillar-board">
        {words.map((word) => (
          <span key={word}>{word}</span>
        ))}
      </span>
    </div>
  );
}

function Note({ item }: { item: News }) {
  return (
    <li
      className="vc-dinh-pinned"
      style={{ '--vc-dinh-tilt': `${tiltFor(item.id, 1.4)}deg` } as CSSProperties}
    >
      <Link to={`/tin-tuc/${item.id}`} className="vc-dinh-note">
        <span className="vc-dinh-nail" aria-hidden="true" />
        {item.coverImage && (
          <span className="vc-dinh-photo" aria-hidden="true">
            <img
              src={item.coverImage.urls.thumb}
              alt=""
              loading="lazy"
              decoding="async"
              draggable={false}
            />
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

/** The time left to bid, as a stick of incense: unburnt length, glowing tip, a thread of smoke. */
function Incense({ share }: { share: number }) {
  const left = Math.max(0, Math.min(1, share));
  return (
    <span className="vc-dinh-joss" aria-hidden="true">
      <span className="vc-dinh-joss-holder" />
      <span
        className="vc-dinh-joss-stick"
        style={{ width: `${Math.max(left * 100, left > 0 ? 3 : 0)}%` }}
      >
        {left > 0 && (
          <>
            <span className="vc-dinh-joss-tip" />
            <svg className="vc-dinh-joss-smoke" viewBox="0 0 20 40" focusable="false">
              <path d="M10 40 C 4 32 16 26 9 18 C 3 11 14 7 10 0" fill="none" />
            </svg>
          </>
        )}
      </span>
    </span>
  );
}

function Notice({ item, now }: { item: Request; now: number }) {
  const closesAt = bidClosesAt(item.bidDeadline);
  const label = item.isAcceptingBids ? remainingLabel(closesAt - now) : null;
  const share = item.isAcceptingBids ? incenseLeft(closesAt, now, item.postedAt) : 0;
  return (
    <li
      className="vc-dinh-pinned"
      style={{ '--vc-dinh-tilt': `${tiltFor(item.id, 1.1)}deg` } as CSSProperties}
    >
      <Link to={`/san-yeu-cau/${item.id}`} className="vc-dinh-notice">
        <span className="vc-dinh-nail is-red" aria-hidden="true" />
        <span className="vc-dinh-notice-head">
          <span className="vc-dinh-notice-word">Cáo thị</span>
          <span className="vc-dinh-notice-cat">{item.category?.name ?? 'Đặt làm quạt'}</span>
        </span>
        <span className="vc-dinh-notice-body">
          <span className="vc-dinh-qty">
            <span className="vc-dinh-qty-num">{formatThousands(item.quantity)}</span>
            <span className="vc-dinh-qty-unit">chiếc</span>
          </span>
          <span className="vc-dinh-notice-title">{item.title}</span>
        </span>
        <span className={cn('vc-dinh-seal', !item.isAcceptingBids && 'is-closed')}>
          {item.isAcceptingBids ? (
            <>
              Đang
              <br />
              nhận
            </>
          ) : (
            <>
              Đã
              <br />
              đóng
            </>
          )}
        </span>
        <Incense share={share} />
        <span className="vc-dinh-notice-foot">
          <span>
            Hạn nhận <time dateTime={item.bidDeadline}>{formatCalendarDate(item.bidDeadline)}</time>
            {label && <span className="vc-dinh-left"> · {label.toLowerCase()}</span>}
          </span>
          <span className="vc-dinh-bids">
            {item.bidCount > 0 ? `${item.bidCount} báo giá kín` : 'Chưa có báo giá'}
          </span>
        </span>
      </Link>
    </li>
  );
}

const EAVE_LAMPS = [12, 30, 70, 88];

export function DinhBoard({
  loading,
  news,
  requests,
}: {
  loading: boolean;
  news: News[];
  requests: Request[];
}) {
  useEffect(() => void loadBrushFont(), []);
  // Both blocks are optional on SCR-01: with nothing to post the board is not put up at all.
  if (!loading && news.length === 0 && requests.length === 0) return null;
  const now = Date.now();
  return (
    <section className="vc-dinh" aria-labelledby="vc-dinh-title">
      <div className="vc-dinh-night" aria-hidden="true">
        <span className="vc-night-stars" />
      </div>
      <NightSparks mode="embers" className="vc-dinh-embers" />

      <div className="relative mx-auto w-full max-w-page px-2 sm:px-6">
        <div className="vc-dinh-hall">
          <HallRoof />
          <div className="vc-dinh-eave-lamps" aria-hidden="true">
            {EAVE_LAMPS.map((left, i) => (
              <span
                key={left}
                className={cn('vc-dinh-eave-lamp', i % 3 === 1 && 'is-long')}
                style={{ left: `${left}%` }}
              >
                <Lantern />
              </span>
            ))}
          </div>

          <div className="vc-dinh-plaque">
            <p className="vc-dinh-plaque-kicker">Việc làng · đêm hội</p>
            <h2 id="vc-dinh-title" className="vc-dinh-plaque-title">
              Bảng tin đình làng
            </h2>
          </div>

          <div className="vc-dinh-bay">
            <Pillar words={COUPLET[0]} />
            <div
              className={cn('vc-dinh-board', news.length > 0 && requests.length > 0 && 'has-both')}
            >
              {(loading || news.length > 0) && (
                <div className="vc-dinh-col">
                  <div className="vc-dinh-col-head">
                    <h3>Tin mới</h3>
                    <span>việc làng tuần này</span>
                  </div>
                  {loading ? (
                    <div className="space-y-3" role="status">
                      <span className="sr-only">Đang tải tin mới</span>
                      <Skeleton className="h-28 opacity-30" />
                      <Skeleton className="h-28 opacity-30" />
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
                <div className="vc-dinh-col">
                  <div className="vc-dinh-col-head">
                    <h3>Yêu cầu đang nhận báo giá</h3>
                    <span>cáo thị đặt làm quạt</span>
                  </div>
                  {loading ? (
                    <div className="space-y-3" role="status">
                      <span className="sr-only">Đang tải yêu cầu</span>
                      <Skeleton className="h-36 opacity-30" />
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
            <Pillar words={COUPLET[1]} />
          </div>
          <div className="vc-dinh-plinth" aria-hidden="true" />
        </div>
      </div>
    </section>
  );
}
