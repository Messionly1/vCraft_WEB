// Các mảnh giao diện của bản đồ làng (TASK-MAP-01, FR-MAP-03): thanh giờ "Xem làng lúc…",
// bưu thiếp ở từng điểm dừng, hộ chiếu con dấu, bưu thiếp tải về cuối hành trình.
import './village.css';
import { useEffect, useRef, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import { todayHoursLabel } from '../../../shared/lib/openingHours';
import { ImageFrame, cn } from '../../../shared/ui';
import { openStatus, type Pin } from '../VillageMap';
import { passport, sealTilt, sealWords, type Stamp } from './passport';
import { drawPostcard, type PostcardData } from './postcard';
import { formatClock, type Sky } from './timeOfDay';

/* ---------- Thanh giờ ---------- */

interface DialProps {
  /** Minutes shown on the map (live time or the preview). */
  minutes: number;
  preview: boolean;
  sky: Sky;
  openCount: number;
  total: number;
  lapsing: boolean;
  onChange: (minutes: number) => void;
  onLive: () => void;
  onLapse: () => void;
}

export function SkyDial({
  minutes,
  preview,
  sky,
  openCount,
  total,
  lapsing,
  onChange,
  onLive,
  onLapse,
}: DialProps) {
  const pos = `${(minutes / 1440) * 100}%`;
  return (
    <div className="vc-sky-dial rounded-card border border-paper-edge bg-paper-light px-4 py-3 shadow-card">
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2">
        <label htmlFor="vc-sky" className="text-sm font-semibold text-ink">
          Xem làng lúc
        </label>
        <output
          htmlFor="vc-sky"
          className="font-display text-2xl font-semibold tabular-nums leading-none text-ink"
        >
          {formatClock(minutes)}
        </output>
        <span className="text-sm text-ink-muted">
          {sky.label} · {openCount}/{total} xưởng {preview ? 'mở lúc này' : 'đang mở'}
        </span>
        <span className="ml-auto flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onLapse}
            aria-pressed={lapsing}
            className="inline-flex min-h-touch items-center gap-1.5 rounded-pill border border-paper-edge px-3 text-sm font-medium text-ink hover:border-brand"
          >
            <svg viewBox="0 0 20 20" width="16" height="16" aria-hidden="true" fill="currentColor">
              {lapsing ? (
                <path d="M5 4h3v12H5zM12 4h3v12h-3z" />
              ) : (
                <path d="M3 4l7 6-7 6zM10 4l7 6-7 6z" />
              )}
            </svg>
            {lapsing ? 'Dừng tua' : 'Tua một ngày'}
          </button>
          {preview && (
            <button
              type="button"
              onClick={onLive}
              className="inline-flex min-h-touch items-center rounded-pill bg-ink px-3 text-sm font-semibold text-paper-light"
            >
              Về bây giờ
            </button>
          )}
        </span>
      </div>
      <div className="relative mt-2">
        <span
          aria-hidden="true"
          className={cn('vc-sky-body', sky.night > 0.5 ? 'is-moon' : 'is-sun')}
          style={{ left: pos, '--glow': sky.glow } as CSSProperties}
        />
        <input
          id="vc-sky"
          type="range"
          min={0}
          max={1425}
          step={15}
          value={Math.min(1425, Math.round(minutes / 15) * 15)}
          onChange={(e) => onChange(Number(e.target.value))}
          aria-valuetext={`${formatClock(minutes)}, ${sky.label}, ${openCount} xưởng mở cửa`}
          className="vc-sky-range w-full"
        />
        <div
          aria-hidden="true"
          className="mt-1 flex justify-between text-[0.7rem] tabular-nums text-ink-faint"
        >
          <span>0h</span>
          <span>6h</span>
          <span>12h</span>
          <span>18h</span>
          <span>24h</span>
        </div>
      </div>
    </div>
  );
}

/* ---------- Con dấu ---------- */

export function Seal({
  stamp,
  size = 56,
  fresh = false,
}: {
  stamp: Pick<Stamp, 'showroomId' | 'name'>;
  size?: number;
  fresh?: boolean;
}) {
  const lines = sealWords(stamp.name);
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const font = Math.min(
    size * 0.34,
    (size * 0.74) / (longest * 0.66),
    (size * 0.66) / lines.length,
  );
  return (
    <span
      className={cn('vc-passport-seal', fresh && 'is-fresh')}
      style={
        { width: size, height: size, '--tilt': `${sealTilt(stamp.showroomId)}deg` } as CSSProperties
      }
      title={stamp.name}
    >
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <rect
          x="1"
          y="1"
          width={size - 2}
          height={size - 2}
          rx={size * 0.14}
          fill="#B3261E"
          filter="url(#vc-seal-ink)"
        />
        <rect
          x={size * 0.09}
          y={size * 0.09}
          width={size * 0.82}
          height={size * 0.82}
          rx={size * 0.1}
          fill="none"
          stroke="#FCF9F2"
          strokeWidth="1.3"
        />
        {lines.map((line, i) => (
          <text
            key={i}
            x={size / 2}
            y={size / 2 + (i - (lines.length - 1) / 2) * font * 1.1}
            textAnchor="middle"
            dominantBaseline="central"
            fontFamily="Lora, Georgia, serif"
            fontWeight="700"
            fontSize={font}
            fill="#FCF9F2"
          >
            {line}
          </text>
        ))}
      </svg>
    </span>
  );
}

/** One shared ink-texture filter for every seal on the page. */
export function SealInkFilter() {
  return (
    <svg aria-hidden="true" width="0" height="0" className="absolute">
      <filter id="vc-seal-ink">
        <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed="7" result="n" />
        <feColorMatrix in="n" values="0 0 0 0 0  0 0 0 0 0  0 0 0 0 0  -6 0 0 0 4.6" result="m" />
        <feComposite in="SourceGraphic" in2="m" operator="in" />
      </filter>
    </svg>
  );
}

/* ---------- Bưu thiếp ở điểm dừng ---------- */

export function StopPostcard({
  pin,
  index,
  total,
  now,
  stamped,
}: {
  pin: Pin;
  index: number;
  total: number;
  now: Date;
  stamped: boolean;
}) {
  return (
    <article
      className="vc-stop-card pointer-events-auto absolute bottom-3 right-3 z-[500] w-[14rem] rounded-card bg-paper-light p-2.5 text-sm text-ink shadow-raised sm:w-[17rem]"
      aria-live="polite"
    >
      <p className="text-xs font-semibold text-brand-dark sm:hidden">
        Điểm {index + 1}/{total}
      </p>
      <div className="relative hidden overflow-hidden rounded-control sm:block">
        <ImageFrame image={pin.coverImage} alt="" variant="thumb" ratio="16/9" />
        <span className="absolute left-2 top-2 rounded-pill bg-ink/80 px-2 py-0.5 text-xs font-semibold text-paper-light">
          Điểm {index + 1}/{total}
        </span>
      </div>
      <div className="relative pr-14 sm:mt-2">
        <h2 className="font-display text-base font-semibold leading-snug">{pin.name}</h2>
        <p className="mt-0.5 text-xs text-ink-muted">
          <span className={cn('font-semibold', pin.isOpenNow ? 'text-success' : 'text-ink-muted')}>
            {openStatus(pin.isOpenNow)}
          </span>{' '}
          · {todayHoursLabel(pin.openingHours, now)}
          {pin.acceptsVisitors && ' · Đón khách'}
        </p>
        <Link
          to={`/showroom/${encodeURIComponent(pin.slug)}`}
          className="mt-1 inline-flex min-h-touch items-center text-xs font-semibold text-brand-dark underline underline-offset-4 hover:text-accent"
        >
          Vào showroom
        </Link>
        <span className="absolute -top-1 right-0">
          {stamped ? (
            <Seal stamp={pin} size={52} fresh />
          ) : (
            <span
              aria-hidden="true"
              className="grid h-[52px] w-[52px] place-items-center rounded-control border-2 border-dashed border-brand-300 text-[0.6rem] font-semibold uppercase text-brand-dark"
            >
              Đóng dấu
            </span>
          )}
        </span>
      </div>
    </article>
  );
}

/* ---------- Hộ chiếu làng nghề ---------- */

export function PassportPanel({
  workshops,
  stamps,
  freshId,
  onPostcard,
}: {
  workshops: readonly Pin[];
  stamps: readonly Stamp[];
  freshId: string | undefined;
  onPostcard: () => void;
}) {
  const byId = new Map(stamps.map((s) => [s.showroomId, s]));
  const got = workshops.filter((w) => byId.has(w.showroomId)).length;
  const done = workshops.length > 0 && got === workshops.length;
  return (
    <section
      aria-labelledby="vc-passport-title"
      className="vc-passport rounded-card border border-brand-300/60 p-4 shadow-card"
    >
      <div className="flex items-baseline justify-between gap-2">
        <h2 id="vc-passport-title" className="font-display text-lg font-semibold text-ink">
          Hộ chiếu làng nghề
        </h2>
        <span className="text-sm font-semibold text-brand-dark">
          {got}/{workshops.length} con dấu
        </span>
      </div>
      <p className="mt-1 text-sm text-ink-muted">
        {done
          ? 'Bạn đã đi khắp làng. Tải bưu thiếp về làm kỷ niệm nhé.'
          : got
            ? 'Mỗi xưởng ghé qua trong hành trình được đóng một con dấu son.'
            : 'Bắt đầu hành trình để đóng con dấu đầu tiên.'}
      </p>
      <ul className="mt-3 grid grid-cols-4 gap-2" aria-label="Các con dấu">
        {workshops.map((w, i) => {
          const stamp = byId.get(w.showroomId);
          return (
            <li key={w.showroomId} className="grid place-items-center">
              {stamp ? (
                <Seal stamp={stamp} size={54} fresh={stamp.showroomId === freshId} />
              ) : (
                <span
                  className="grid h-[54px] w-[54px] place-items-center rounded-full border-2 border-dashed border-paper-edge text-sm font-semibold text-ink-faint"
                  title={`${w.name}: chưa ghé`}
                >
                  {i + 1}
                  <span className="sr-only">: {w.name}, chưa ghé</span>
                </span>
              )}
            </li>
          );
        })}
      </ul>
      <div className="mt-3 flex flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          disabled={!got}
          onClick={onPostcard}
          className="inline-flex min-h-touch items-center rounded-control bg-accent px-3 text-sm font-semibold text-paper-light disabled:opacity-40"
        >
          Xem bưu thiếp
        </button>
        {got > 0 && (
          <button
            type="button"
            onClick={() => passport.clear()}
            className="inline-flex min-h-touch items-center text-sm text-ink-muted underline-offset-4 hover:underline"
          >
            Làm lại hộ chiếu
          </button>
        )}
      </div>
    </section>
  );
}

/* ---------- Bưu thiếp tải về ---------- */

export function PostcardDialog({
  data,
  onClose,
}: {
  data: PostcardData | undefined;
  onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const el = dialog.current;
    if (!el) return;
    if (data && !el.open) el.showModal();
    if (!data && el.open) el.close();
  }, [data]);

  useEffect(() => {
    if (!data || !canvas.current) return;
    const target = canvas.current;
    // Draw once the web fonts are in, so the canvas text uses Lora and Be Vietnam Pro.
    let live = true;
    void document.fonts.ready.then(() => live && drawPostcard(target, data));
    drawPostcard(target, data);
    return () => {
      live = false;
    };
  }, [data]);

  function download() {
    const el = canvas.current;
    if (!el) return;
    const a = document.createElement('a');
    a.href = el.toDataURL('image/png');
    a.download = `buu-thiep-chang-son-${new Date().toISOString().slice(0, 10)}.png`;
    a.click();
  }

  return (
    <dialog
      ref={dialog}
      onClose={onClose}
      aria-labelledby="vc-postcard-title"
      className="vc-postcard-dialog w-[min(56rem,calc(100vw-2rem))] rounded-card bg-paper-light p-0 text-ink shadow-raised"
    >
      <div className="grid gap-3 p-4 sm:p-5">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h2 id="vc-postcard-title" className="font-display text-2xl font-semibold">
              Bưu thiếp từ Chàng Sơn
            </h2>
            <p className="text-sm text-ink-muted">
              Tuyến bạn đã đi và các con dấu trong hộ chiếu. Tải về để gửi bạn bè.
            </p>
          </div>
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full text-xl text-ink-muted hover:bg-paper-dark"
            aria-label="Đóng"
          >
            ×
          </button>
        </div>
        <canvas
          ref={canvas}
          className="vc-postcard-canvas h-auto w-full rounded-control shadow-card"
          role="img"
          aria-label={
            data
              ? `Bưu thiếp: đã ghé ${data.stamps.length} xưởng, ${data.distance} đường làng`
              : undefined
          }
        />
        <div className="flex flex-wrap justify-end gap-2">
          <button
            type="button"
            onClick={() => dialog.current?.close()}
            className="inline-flex min-h-touch items-center rounded-control border border-paper-edge px-4 text-sm font-medium"
          >
            Đóng
          </button>
          <button
            type="button"
            onClick={download}
            className="inline-flex min-h-touch items-center rounded-control bg-accent px-4 text-sm font-semibold text-paper-light"
          >
            Tải bưu thiếp (PNG)
          </button>
        </div>
      </div>
    </dialog>
  );
}
