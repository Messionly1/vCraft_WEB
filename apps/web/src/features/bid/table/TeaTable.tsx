// "Bàn trà": the bid conversation (SCR-29) as a lacquered tea table. The current quote is pinned on
// the table, each message is a sheet of dó paper laid on it, and each new version of the quote is a
// red slip that says what changed. Decoration is aria-hidden; the content stays a plain list.
import type { CSSProperties, ReactNode } from 'react';
import type { Schemas } from '../../../shared/api/client';
import { formatCalendarDate, formatThousands, formatVnd } from '../../../shared/lib/format';
import { useDecorLive } from '../../../shared/ui/themes/useDecorLive';
import { cn } from '../../../shared/ui';
import { tiltFor, type VersionChange } from './timeline';
import './teaTable.css';

type Bid = Schemas['BidDetail'];
type Version = Bid['versions'][number];
type Message = Schemas['Message'];

/** Teapot and two cups in the table's corner; the steam rises a little while the table is in view. */
function TeaSet() {
  return (
    <div className="vc-teatable-set" aria-hidden="true">
      <span className="vc-teatable-steam" />
      <span className="vc-teatable-steam is-2" />
      <span className="vc-teatable-steam is-3" />
      <svg viewBox="0 0 150 70">
        <ellipse cx="75" cy="64" rx="72" ry="5" fill="#000" opacity="0.28" />
        {/* teapot */}
        <path
          d="M36 30 C 24 28 18 34 20 42 C 22 48 30 48 34 46"
          fill="none"
          stroke="#e9dcc3"
          strokeWidth="4"
        />
        <path
          d="M84 36 C 96 34 102 26 108 20"
          fill="none"
          stroke="#e9dcc3"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path d="M34 30 C 34 20 84 20 84 30 L 82 54 C 80 62 38 62 36 54 Z" fill="#f2ead8" />
        <path
          d="M34 30 C 34 20 84 20 84 30 L 82 54 C 80 62 38 62 36 54 Z"
          fill="url(#vc-teatable-glaze)"
        />
        <path d="M42 40 C 50 44 68 44 76 40" fill="none" stroke="#2f5d8a" strokeWidth="1.6" />
        <path
          d="M48 48 q 4 -5 8 0 q 4 -5 8 0 q 4 -5 8 0"
          fill="none"
          stroke="#2f5d8a"
          strokeWidth="1.3"
        />
        <ellipse cx="59" cy="22" rx="16" ry="3.5" fill="#e3d6bc" />
        <circle cx="59" cy="17" r="3.5" fill="#e9dcc3" />
        {/* cups */}
        <path d="M100 46 h20 l-3 14 h-14 z" fill="#f2ead8" />
        <path d="M102 50 h16" stroke="#2f5d8a" strokeWidth="1.2" />
        <ellipse cx="110" cy="46" rx="10" ry="2.4" fill="#8a5a2b" />
        <path d="M126 48 h18 l-3 12 h-12 z" fill="#f2ead8" />
        <path d="M128 52 h14" stroke="#2f5d8a" strokeWidth="1.2" />
        <ellipse cx="135" cy="48" rx="9" ry="2.2" fill="#8a5a2b" />
        <defs>
          <linearGradient id="vc-teatable-glaze" x1="0" x2="1">
            <stop offset="0" stopColor="#fff" stopOpacity="0.55" />
            <stop offset="0.4" stopColor="#fff" stopOpacity="0" />
            <stop offset="1" stopColor="#000" stopOpacity="0.12" />
          </linearGradient>
        </defs>
      </svg>
    </div>
  );
}

const STAMP: Record<Bid['status'], { text: string; tone: string }> = {
  SUBMITTED: { text: 'Đang bàn', tone: 'is-open' },
  ACCEPTED: { text: 'Đã chốt', tone: 'is-sealed' },
  WITHDRAWN: { text: 'Đã rút', tone: 'is-faded' },
  REJECTED: { text: 'Không chọn', tone: 'is-faded' },
  VOID: { text: 'Đã hủy', tone: 'is-faded' },
};

/** The quote pinned on the table: current version, with a stack edge per earlier version. */
export function QuoteSlip({
  bid,
  current,
  actions,
}: {
  bid: Bid;
  current: Version;
  actions?: ReactNode;
}) {
  const stamp = STAMP[bid.status] ?? STAMP.SUBMITTED;
  const stack = Math.min(4, bid.versions.length - 1);
  return (
    <section
      className="vc-teatable-slip"
      style={{ '--vc-teatable-stack': stack } as CSSProperties}
      aria-label="Báo giá đang bàn"
    >
      <span className="vc-teatable-pin" aria-hidden="true" />
      <p className="vc-teatable-slip-kicker">
        Báo giá kín · phiên bản {current.versionNo}
        {bid.versions.length > 1 ? ` / ${bid.versions.length}` : ''}
      </p>
      <dl className="vc-teatable-slip-facts">
        <div>
          <dt>Số lượng</dt>
          <dd>{formatThousands(current.quantity)} chiếc</dd>
        </div>
        <div>
          <dt>Đơn giá</dt>
          <dd>{formatVnd(current.unitPrice)}</dd>
        </div>
        <div>
          <dt>Thành tiền</dt>
          <dd>{formatVnd(current.totalAmount)}</dd>
        </div>
        <div>
          <dt>Hoàn thành</dt>
          <dd>{formatCalendarDate(current.completionDate)}</dd>
        </div>
      </dl>
      {current.note && <p className="vc-teatable-slip-note">“{current.note}”</p>}
      <p className={cn('vc-teatable-stamp', stamp.tone)}>
        <span className="sr-only">Trạng thái báo giá: </span>
        {stamp.text}
      </p>
      {actions && <div className="vc-teatable-slip-actions">{actions}</div>}
    </section>
  );
}

/** One change in words, e.g. "Đơn giá 45.000 → 44.000 đ (−1.000)". Also used on the version history of SCR-29 / SCR-35. */
export function changeText(change: VersionChange) {
  if (change.field === 'completionDate') {
    return `Hoàn thành ${formatCalendarDate(change.from)} → ${formatCalendarDate(change.to)}`;
  }
  const label = { unitPrice: 'Đơn giá', quantity: 'Số lượng', totalAmount: 'Thành tiền' }[
    change.field
  ];
  const unit = change.field === 'quantity' ? ' chiếc' : ' đ';
  const diff = change.to - change.from;
  return `${label} ${formatThousands(change.from)} → ${formatThousands(change.to)}${unit} (${diff > 0 ? '+' : '−'}${formatThousands(Math.abs(diff))})`;
}

/** A red slip in the flow: the workshop sent (or revised) its quote at this point of the talk. */
export function VersionSlip({
  version,
  changes,
  first,
  workshop,
}: {
  version: Version;
  changes: VersionChange[];
  first: boolean;
  workshop: string;
}) {
  return (
    <li className="vc-teatable-version">
      <p className="vc-teatable-version-head">
        <span className="vc-teatable-version-seal" aria-hidden="true">
          {version.versionNo}
        </span>
        {first
          ? `${workshop} gửi báo giá: ${formatThousands(version.quantity)} chiếc × ${formatVnd(version.unitPrice)}, hoàn thành ${formatCalendarDate(version.completionDate)}`
          : `${workshop} sửa báo giá thành phiên bản ${version.versionNo}`}
      </p>
      {changes.length > 0 && (
        <ul className="vc-teatable-changes">
          {changes.map((change) => (
            <li
              key={change.field}
              className={
                change.field !== 'completionDate' && change.to < change.from ? 'is-down' : 'is-up'
              }
            >
              {changeText(change)}
            </li>
          ))}
        </ul>
      )}
      {!first && changes.length === 0 && (
        <p className="vc-teatable-version-same">Giữ nguyên giá, số lượng và ngày hoàn thành.</p>
      )}
      {version.note && <p className="vc-teatable-version-note">“{version.note}”</p>}
      <time dateTime={version.createdAt} className="vc-teatable-time">
        {new Date(version.createdAt).toLocaleTimeString('vi-VN', {
          hour: '2-digit',
          minute: '2-digit',
          timeZone: 'Asia/Ho_Chi_Minh',
        })}
      </time>
    </li>
  );
}

const ROLE: Record<string, string> = { ARTISAN: 'Xưởng', BUYER: 'Người mua', ADMIN: 'Quản trị' };

/** One message: a sheet of dó paper; mine sit on my side of the table. */
export function PaperNote({
  message,
  mine,
  children,
}: {
  message: Message;
  mine: boolean;
  children?: ReactNode;
}) {
  return (
    <li
      className={cn('vc-teatable-note', mine && 'is-mine')}
      style={{ '--vc-teatable-tilt': `${tiltFor(message.id)}deg` } as CSSProperties}
    >
      <p className="vc-teatable-note-head">
        <b>{mine ? 'Bạn' : message.sender.displayName}</b>
        <span className="vc-teatable-role">{ROLE[message.sender.role] ?? message.sender.role}</span>
        <time dateTime={message.createdAt} className="vc-teatable-time">
          {new Date(message.createdAt).toLocaleTimeString('vi-VN', {
            hour: '2-digit',
            minute: '2-digit',
            timeZone: 'Asia/Ho_Chi_Minh',
          })}
        </time>
      </p>
      {message.content && <p className="vc-teatable-note-text">{message.content}</p>}
      {children}
    </li>
  );
}

export function DayMark({ label }: { label: string }) {
  return (
    <li className="vc-teatable-day" aria-label={label}>
      <span>{label}</span>
    </li>
  );
}

/** The table surface; the tea set's steam only moves while the table is on screen. */
export function TableTop({ children, footer }: { children: ReactNode; footer?: ReactNode }) {
  const decor = useDecorLive<HTMLDivElement>();
  return (
    <div ref={decor} className="vc-teatable">
      <TeaSet />
      {children}
      {footer}
    </div>
  );
}
