// SCR-15 Trang lỗi: không tìm thấy / không có quyền / mất kết nối / sự cố, có đường về trang phù hợp (NFR-19.3).
// Tranh đặt trong khung in mộc Đông Hồ. 404 = chiếc quạt rách giữa đang chờ nghệ nhân dán lại; 403 = quạt gấp buộc dây đỏ.
import { useEffect, useRef, type ReactNode } from 'react';
import { isRouteErrorResponse, useRouteError } from 'react-router-dom';
import { Button, ButtonLink } from '../ui';
import { routeErrorKind } from './routeErrorKind';
import { WoodblockFrame } from '../ui/themes/frames';
import { ThemeStrip } from '../ui/themes/ThemedHero';
import './errorPages.css';
import { usePageTitle } from '../lib/pageTitle';

function ErrorLayout({
  art,
  title,
  message,
  reload = false,
}: {
  art: ReactNode;
  title: string;
  message: string;
  /** Offer a full reload first (the page's code or data could not be fetched). */
  reload?: boolean;
}) {
  return (
    <>
      <ThemeStrip theme="dongho" />
      <section className="mx-auto grid max-w-xl justify-items-center px-4 py-10 text-center sm:py-14">
        <WoodblockFrame className="px-8 sm:px-12">{art}</WoodblockFrame>
        <h1 className="mt-6 font-display text-3xl font-semibold text-brand-dark">{title}</h1>
        <p className="mt-3 text-ink-muted">{message}</p>
        <div className="mt-8 flex flex-wrap justify-center gap-3">
          {reload && <Button onClick={() => window.location.reload()}>Tải lại trang</Button>}
          <ButtonLink to="/" variant={reload ? 'secondary' : 'primary'}>
            Về trang chủ
          </ButtonLink>
          {!reload && (
            <ButtonLink to="/showroom" variant="secondary">
              Xem các hộ làm nghề
            </ButtonLink>
          )}
        </div>
      </section>
    </>
  );
}

const RIBS = 11;
const SPREAD = 150;

function polar(angle: number, radius: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return [radius * Math.cos(rad), radius * Math.sin(rad)] as const;
}

/** Paper of the fan face between two rib angles (degrees, `from` < `to`). */
function face(from: number, to: number) {
  const [ox0, oy0] = polar(from, 118);
  const [ox1, oy1] = polar(to, 118);
  const [ix0, iy0] = polar(from, 46);
  const [ix1, iy1] = polar(to, 46);
  return `M${ix0} ${iy0}L${ox0} ${oy0}A118 118 0 0 1 ${ox1} ${oy1}L${ix1} ${iy1}A46 46 0 0 0 ${ix0} ${iy0}Z`;
}

/** Ragged tear from hub to rim; each half is clipped on its side of it, so both end in torn paper. */
const TEAR = 'M0 -40L-5 -52L4 -63L-3 -74L6 -86L-4 -97L3 -108L-2 -122';

function TornFan() {
  const ref = useRef<SVGSVGElement>(null);
  // The two halves lean a little toward the pointer (hover devices, motion allowed).
  useEffect(() => {
    const svg = ref.current;
    const media = window.matchMedia('(hover: hover) and (prefers-reduced-motion: no-preference)');
    if (!svg || !media.matches) return;
    let frame = 0;
    const move = (event: PointerEvent) => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        const box = svg.getBoundingClientRect();
        const dx = (event.clientX - (box.left + box.width / 2)) / window.innerWidth;
        svg.style.setProperty('--lean', `${Math.max(-1, Math.min(1, dx * 2)) * 6}deg`);
      });
    };
    window.addEventListener('pointermove', move, { passive: true });
    return () => {
      window.removeEventListener('pointermove', move);
      if (frame) cancelAnimationFrame(frame);
    };
  }, []);

  const step = SPREAD / (RIBS - 1);
  const ribs = Array.from({ length: RIBS }, (_, index) => -SPREAD / 2 + index * step);
  const rib = (angle: number) => {
    const [x, y] = polar(angle, 122);
    return <line key={angle} x1="0" y1="0" x2={x} y2={y} className="vc-torn-rib" />;
  };
  return (
    <svg
      ref={ref}
      viewBox="-130 -132 272 150"
      className="vc-torn-fan w-full max-w-sm"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id="vc-tear-left">
          <path d={`${TEAR}L-140 -140L-140 20L0 20Z`} />
        </clipPath>
        <clipPath id="vc-tear-right">
          <path d={`${TEAR}L140 -140L140 20L0 20Z`} />
        </clipPath>
        <pattern
          id="vc-paper-fibre"
          width="8"
          height="8"
          patternUnits="userSpaceOnUse"
          patternTransform="rotate(20)"
        >
          <rect width="8" height="8" fill="#F2E6CF" />
          <path d="M0 4h8" stroke="#E4CBA0" strokeWidth="0.6" />
        </pattern>
      </defs>
      <g className="vc-torn-left">
        <path
          d={face(-SPREAD / 2, 12)}
          fill="url(#vc-paper-fibre)"
          stroke="#D3AC72"
          clipPath="url(#vc-tear-left)"
        />
        {ribs.filter((angle) => angle < 0).map(rib)}
      </g>
      <g className="vc-torn-right">
        <path
          d={face(-12, SPREAD / 2)}
          fill="url(#vc-paper-fibre)"
          stroke="#D3AC72"
          clipPath="url(#vc-tear-right)"
        />
        {ribs.filter((angle) => angle > 0).map(rib)}
      </g>
      {/* the snapped middle rib and the hub */}
      <line x1="0" y1="0" x2="0" y2="-58" className="vc-torn-rib" />
      <line x1="2" y1="-66" x2="9" y2="-104" className="vc-torn-rib is-snapped" />
      <circle r="8" fill="#3A2412" stroke="#D3AC72" strokeWidth="2.5" />
      {/* the glue brush waiting beside it */}
      <g transform="translate(122 2) rotate(-14)">
        <g className="vc-torn-brush">
          <rect x="-3" y="-34" width="6" height="30" rx="2" fill="#A8733A" />
          <path d="M-4 -4h8l-1 10q-3 4-6 0Z" fill="#2B2118" />
        </g>
      </g>
    </svg>
  );
}

function TiedFan() {
  return (
    <svg viewBox="-60 -132 120 150" className="w-36" aria-hidden="true" focusable="false">
      <path
        d="M0 8L-16 -118Q0 -128 16 -118Z"
        fill="#F2E6CF"
        stroke="#D3AC72"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path d="M0 8L-8 -122M0 8L0 -124M0 8L8 -122" stroke="#A8733A" strokeWidth="1.5" />
      <path
        d="M-15 -52Q0 -44 15 -52M-14 -44Q0 -36 14 -44"
        fill="none"
        stroke="#B3261E"
        strokeWidth="3.5"
        strokeLinecap="round"
      />
      <path
        d="M2 -42q14 4 20 22M2 -42q-4 16 6 30"
        fill="none"
        stroke="#B3261E"
        strokeWidth="2.5"
        strokeLinecap="round"
      />
      <circle cy="4" r="6" fill="#3A2412" stroke="#D3AC72" strokeWidth="2" />
    </svg>
  );
}

export function NotFoundPage() {
  usePageTitle('Không tìm thấy trang');
  return (
    <ErrorLayout
      art={<TornFan />}
      title="Không tìm thấy trang"
      message="Trang này đang chờ nghệ nhân dán lại. Nội dung bạn tìm không có hoặc đã được chuyển đi."
    />
  );
}

/**
 * errorElement of the router. A route whose code cannot be fetched (offline, a deploy replaced the
 * chunk) or that crashed is not "not found": say what happened and offer a reload.
 */
export function RouteErrorPage() {
  const error = useRouteError();
  const kind = routeErrorKind(
    error,
    isRouteErrorResponse(error) ? error.status : undefined,
    typeof navigator === 'undefined' || navigator.onLine,
  );
  if (kind === 'not-found') return <NotFoundPage />;
  if (kind === 'offline')
    return (
      <ErrorLayout
        art={<TornFan />}
        title="Mất kết nối"
        message="Chưa tải được trang này. Kiểm tra mạng rồi tải lại trang."
        reload
      />
    );
  return (
    <ErrorLayout
      art={<TornFan />}
      title="Trang gặp sự cố"
      message="Đã có lỗi khi hiển thị trang này. Tải lại trang hoặc quay về trang chủ."
      reload
    />
  );
}

export function ForbiddenPage() {
  return (
    <ErrorLayout
      art={<TiedFan />}
      title="Không có quyền"
      message="Bạn không có quyền thực hiện thao tác này."
    />
  );
}
