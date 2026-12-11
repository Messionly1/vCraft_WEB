import { JOURNEY, threadStatus, type Thread } from './threads';
import './threads.css';

// Header of one thread on SCR-17: a small fan with one fold per journey stage, opened up to the
// furthest stage its notifications show; a cancelled, expired or lost request stays folded. When the
// list is partial (unread filter, paging) the fan is hidden: it could show a stage already passed.

const R = 22;
const R_IN = 7;
const SPAN = 140;

function polar(r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return [r * Math.sin(rad), -r * Math.cos(rad)] as const;
}

function fold(from: number, to: number) {
  const [x1, y1] = polar(R, from);
  const [x2, y2] = polar(R, to);
  const [x3, y3] = polar(R_IN, to);
  const [x4, y4] = polar(R_IN, from);
  const f = (v: number) => v.toFixed(2);
  return `M${f(x1)} ${f(y1)}A${R} ${R} 0 0 1 ${f(x2)} ${f(y2)}L${f(x3)} ${f(y3)}A${R_IN} ${R_IN} 0 0 0 ${f(x4)} ${f(y4)}Z`;
}

function ThreadFan({ thread }: { thread: Thread }) {
  const width = SPAN / JOURNEY.length;
  const start = -SPAN / 2;
  const opened = thread.ending ? 0 : thread.stage + 1;
  return (
    <svg viewBox="-26 -26 52 30" className="vc-thread-fan" aria-hidden="true">
      {JOURNEY.map((_, i) => (
        <path
          key={i}
          d={fold(start + width * i, start + width * (i + 1))}
          className={i < opened ? (i === opened - 1 ? 'is-now' : 'is-done') : 'is-wait'}
        />
      ))}
      <circle r="2.2" className="vc-thread-rivet" />
    </svg>
  );
}

export function ThreadHeader({ thread, partial = false }: { thread: Thread; partial?: boolean }) {
  const isRequest = thread.key !== 'other';
  return (
    <div className="vc-thread-head" data-ending={partial ? undefined : thread.ending}>
      {isRequest && !partial && <ThreadFan thread={thread} />}
      <p className="min-w-0 text-sm">
        <span className="font-semibold text-ink">{threadStatus(thread, partial)}</span>
        <span className="text-ink-muted">
          {' '}
          · {thread.items.length} thông báo
          {thread.unread > 0 && `, ${thread.unread} chưa đọc`}
        </span>
      </p>
    </div>
  );
}
