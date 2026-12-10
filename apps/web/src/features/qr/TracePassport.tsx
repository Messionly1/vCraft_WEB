// "Hộ chiếu chiếc quạt" của trang truy xuất (SCR-QR): khung dính theo khi cuộn, chiếc quạt dựng dần
// theo các mốc đã đọc; cuối nhật ký là con dấu số kèm mã băm của nhật ký.
import { Suspense, lazy, useCallback, useEffect, useRef, useState } from 'react';
import type { Schemas } from '../../shared/api/client';
import { formatCalendarDate } from '../../shared/lib/format';
import { cn } from '../../shared/ui';
import type { FanBuild } from '../home/fan3d/layers';
import { groupHex, logFingerprint, passportAt } from './passport';
import { TraceFan } from './TraceFan';

const FanPassport3D = lazy(() => import('./FanPassport3D'));

// SCR-06 is the page a phone opens after scanning the QR (K2, NFR-01.2): it must not pull the three.js
// chunk (~160 KB gzip) or start WebGL. The SVG fan is the default; the 3D one only loads on a large
// screen with a mouse, once the page has finished loading and the browser is idle (ADR-16).
const WANTS_3D = '(min-width: 1024px) and (pointer: fine)';

function useIdle3D() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (typeof window.matchMedia !== 'function' || !window.matchMedia(WANTS_3D).matches) return;
    let idle: number | undefined;
    let timer: number | undefined;
    const start = () => {
      if (typeof window.requestIdleCallback === 'function') {
        idle = window.requestIdleCallback(() => setReady(true), { timeout: 3000 });
      } else {
        timer = window.setTimeout(() => setReady(true), 1500);
      }
    };
    if (document.readyState === 'complete') start();
    else window.addEventListener('load', start, { once: true });
    return () => {
      window.removeEventListener('load', start);
      if (idle !== undefined) window.cancelIdleCallback(idle);
      window.clearTimeout(timer);
    };
  }, []);
  return ready;
}

type Milestone = Schemas['Milestone'];

const LAYER_STEPS: { key: keyof FanBuild; label: string }[] = [
  { key: 'ribs', label: 'Nan tre' },
  { key: 'rivet', label: 'Đinh chốt' },
  { key: 'leaf', label: 'Giấy bồi' },
  { key: 'art', label: 'Tranh vẽ' },
];

/** Milestones read so far: a milestone counts once its centre passes the reading line. */
export function reachedOf(progress: number, count: number) {
  return Math.min(count, Math.max(0, Math.round(progress)));
}

export function TracePassport({
  milestones,
  completed,
  progress,
  workshop,
}: {
  milestones: Milestone[];
  completed: boolean;
  progress: number;
  workshop: string;
}) {
  const [flat, setFlat] = useState(false);
  const show3D = useIdle3D();
  const onFail = useCallback(() => setFlat(true), []);
  const reached = reachedOf(progress, milestones.length);
  // Opening the page shows at least the first step, so the fan is never an empty stage.
  const { build, focus } = passportAt(
    milestones.map((m) => m.stageName),
    Math.max(1, reached),
    completed,
  );
  const current = milestones[Math.max(1, reached) - 1];
  const flatFan = (
    <TraceFan milestones={milestones.length} completed={completed} progress={progress} />
  );
  return (
    <aside
      aria-label="Hộ chiếu chiếc quạt"
      className="sticky top-0 z-10 -mx-4 mb-4 border-b border-paper-edge bg-paper/95 backdrop-blur sm:top-16 sm:mx-0 sm:rounded-card sm:border lg:order-2 lg:top-20 lg:mb-0 lg:self-start lg:bg-paper-light"
    >
      <div className="flex items-center gap-3 px-4 py-2 lg:block lg:p-4">
        <div className="relative flex h-24 w-32 shrink-0 items-center sm:h-28 sm:w-40 lg:aspect-square lg:h-auto lg:w-full">
          {flat || !show3D ? (
            flatFan
          ) : (
            <Suspense fallback={flatFan}>
              <FanPassport3D build={build} focus={focus} onFail={onFail} />
            </Suspense>
          )}
        </div>
        <div className="min-w-0 text-sm lg:mt-3" aria-live="polite">
          <p className="font-semibold text-brand-dark">
            Mốc {Math.max(1, reached)} / {milestones.length}
            {current && (
              <span className="font-normal text-ink-muted">
                {' '}
                · {formatCalendarDate(current.performedDate)}
              </span>
            )}
          </p>
          <p className="truncate font-display text-base font-semibold lg:whitespace-normal lg:text-xl">
            {current?.stageName}
          </p>
          <p className="hidden truncate text-ink-muted sm:block lg:whitespace-normal">
            Ghi bởi {workshop}
          </p>
          <ol className="mt-2 hidden gap-1.5 lg:grid" aria-label="Các lớp của chiếc quạt">
            {LAYER_STEPS.map(({ key, label }) => {
              const value = build[key];
              return (
                <li key={key} className="grid grid-cols-[6rem_minmax(0,1fr)] items-center gap-2">
                  <span className={cn(value >= 1 ? 'text-ink' : 'text-ink-muted')}>
                    {value >= 1 ? '✓ ' : ''}
                    {label}
                  </span>
                  <span className="h-1.5 overflow-hidden rounded-pill bg-paper-dark">
                    <span
                      className="block h-full rounded-pill bg-brand transition-[width] duration-500"
                      style={{ width: `${Math.round(value * 100)}%` }}
                    />
                  </span>
                </li>
              );
            })}
          </ol>
          <p className="mt-3 hidden text-xs text-ink-muted lg:block">
            Cuộn nhật ký để xem chiếc quạt được dựng lên qua từng công đoạn đã ghi.
          </p>
        </div>
      </div>
    </aside>
  );
}

export function TraceSeal({
  batchCode,
  milestones,
  completed,
  completedDate,
  workshop,
}: {
  batchCode: string;
  milestones: Milestone[];
  completed: boolean;
  completedDate?: string;
  workshop: string;
}) {
  const [hash, setHash] = useState<string | null>(null);
  const [pressed, setPressed] = useState(false);
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    let live = true;
    void logFingerprint(batchCode, milestones)
      .then((value) => live && setHash(value))
      .catch(() => live && setHash(null));
    return () => {
      live = false;
    };
  }, [batchCode, milestones]);

  useEffect(() => {
    const el = ref.current;
    if (!el || pressed) return;
    const observer = new IntersectionObserver(
      ([entry]) => entry?.isIntersecting && setPressed(true),
      { threshold: 0.6 },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [pressed]);

  return (
    <section
      ref={ref}
      aria-label="Con dấu truy xuất"
      className="grid items-center gap-4 rounded-card border border-paper-edge bg-paper-light p-4 sm:grid-cols-[8.5rem_minmax(0,1fr)] sm:p-6"
    >
      <svg
        viewBox="-60 -60 120 120"
        className={cn(
          'vc-seal mx-auto h-32 w-32',
          completed ? 'text-accent' : 'text-ink-muted',
          pressed ? 'vc-seal-press' : 'opacity-0',
        )}
        role="img"
        aria-label={completed ? 'Đã truy xuất' : 'Đang sản xuất'}
      >
        <defs>
          <path id="vc-seal-ring" d="M-41 0a41 41 0 1 1 82 0a41 41 0 1 1 -82 0" />
        </defs>
        <circle r="56" fill="none" stroke="currentColor" strokeWidth="3.5" />
        <circle r="50" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <circle r="31" fill="none" stroke="currentColor" strokeWidth="1.2" />
        <text fill="currentColor" fontSize="8" fontWeight="700">
          {/* textLength spreads the words over the whole ring (2π·41 ≈ 257). */}
          <textPath href="#vc-seal-ring" textLength="250" lengthAdjust="spacing">
            VCRAFT · LÀNG QUẠT CHÀNG SƠN · NGUỒN GỐC ·
          </textPath>
        </text>
        <text
          y="-6"
          fill="currentColor"
          fontSize="10.5"
          fontWeight="800"
          textAnchor="middle"
          letterSpacing="0.6"
        >
          {completed ? 'ĐÃ' : 'ĐANG'}
        </text>
        <text
          y="8"
          fill="currentColor"
          fontSize="10.5"
          fontWeight="800"
          textAnchor="middle"
          letterSpacing="0.6"
        >
          {completed ? 'TRUY XUẤT' : 'SẢN XUẤT'}
        </text>
        <text y="21" fill="currentColor" fontSize="6.5" textAnchor="middle">
          {milestones.length} mốc
        </text>
      </svg>
      <div className="min-w-0 text-sm">
        <h2 className="font-display text-xl font-semibold">
          {completed ? 'Chiếc quạt này đã đi trọn hành trình' : 'Lô quạt còn đang được làm'}
        </h2>
        <p className="mt-1 text-ink-muted">
          {completed
            ? `${milestones.length} mốc sản xuất do ${workshop} ghi lại${completedDate ? `, hoàn thành ngày ${formatCalendarDate(completedDate)}` : ''}.`
            : `${workshop} đã ghi ${milestones.length} mốc. Quét lại mã sau để xem các công đoạn tiếp theo.`}
        </p>
        {hash && (
          <div className="mt-3">
            <p className="font-semibold">Dấu vân tay của nhật ký (SHA-256)</p>
            <p className="mt-1 break-all font-mono text-xs leading-relaxed text-ink">
              {groupHex(hash)}
            </p>
            <p className="mt-1 text-xs text-ink-muted">
              Tính ngay trên máy bạn từ toàn bộ nhật ký phía trên (lô {batchCode}). Chỉ cần một mốc
              bị sửa hay xóa, chuỗi này sẽ khác.{' '}
              {completed
                ? 'Lưu lại để đối chiếu ở lần quét sau.'
                : 'Lô còn đang sản xuất nên khi xưởng ghi thêm mốc mới, chuỗi cũng đổi; đó không phải dữ liệu bị sửa.'}
            </p>
          </div>
        )}
      </div>
    </section>
  );
}
