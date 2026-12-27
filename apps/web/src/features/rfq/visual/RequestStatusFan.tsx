// Trạng thái yêu cầu vẽ thành một chiếc quạt đang thành hình: mỗi bước một nan, bước đã qua được dán giấy.
// Hủy = quạt rách, hết hạn = quạt gấp lại. Nghĩa luôn có chữ đi kèm (danh sách bước cho trình đọc màn hình).
import type { Schemas } from '../../../shared/api/client';
import { cn, statusInfo } from '../../../shared/ui';
import { FAN_STEPS, fanProgress } from './rfqVisual';
import './rfqVisual.css';

type Status = Schemas['QuoteRequestStatus'];

const SPREAD = 150; // degrees from the first to the last rib
const PANELS = FAN_STEPS.length;
const R = 100; // rib length in viewBox units
const HUB = 16;

function polar(angleDeg: number, radius: number) {
  const rad = ((angleDeg - 90) * Math.PI) / 180;
  return [radius * Math.cos(rad), radius * Math.sin(rad)] as const;
}

function panelPath(index: number, spread: number) {
  const step = spread / PANELS;
  const a0 = -spread / 2 + index * step;
  const a1 = a0 + step;
  const [x0, y0] = polar(a0, R);
  const [x1, y1] = polar(a1, R);
  const [i0x, i0y] = polar(a0, HUB + 14);
  const [i1x, i1y] = polar(a1, HUB + 14);
  return `M${i0x} ${i0y}L${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}L${i1x} ${i1y}A${HUB + 14} ${HUB + 14} 0 0 0 ${i0x} ${i0y}Z`;
}

function FanSvg({ status, className }: { status: Status; className?: string }) {
  const { papered, shape } = fanProgress(status);
  const spread = shape === 'folded' ? 18 : SPREAD;
  const step = spread / PANELS;
  return (
    <svg
      viewBox="-110 -110 220 124"
      className={cn('vc-sfan', `is-${shape}`, className)}
      aria-hidden="true"
      focusable="false"
    >
      <g className="vc-sfan-body">
        {FAN_STEPS.map((step_, index) => {
          const done = shape === 'torn' || index < papered;
          const current = shape === 'open' && index === papered - 1;
          return (
            <path
              key={step_}
              d={panelPath(index, spread)}
              className={cn(
                'vc-sfan-panel',
                done && 'is-done',
                current && 'is-current',
                shape === 'torn' && (index === 2 || index === 3) && 'is-torn',
              )}
              style={{ ['--i' as string]: index }}
            />
          );
        })}
        {Array.from({ length: PANELS + 1 }, (_, index) => {
          const [x, y] = polar(-spread / 2 + index * step, R + 4);
          return <line key={index} x1="0" y1="0" x2={x} y2={y} className="vc-sfan-rib" />;
        })}
        {shape === 'torn' && (
          <path className="vc-sfan-tear" d="M0 -30L-6 -46L5 -58L-4 -72L6 -86L-2 -101" />
        )}
        <circle r="7" className="vc-sfan-hub" />
      </g>
    </svg>
  );
}

export function RequestStatusFan({
  status,
  size = 'lg',
  className,
}: {
  status: Status;
  size?: 'sm' | 'lg';
  className?: string;
}) {
  const { papered, shape } = fanProgress(status);
  const label = statusInfo('quoteRequest', status).label;
  if (size === 'sm') {
    return (
      <span className={cn('inline-flex shrink-0', className)} title={label}>
        <FanSvg status={status} className="h-7 w-14" />
        <span className="sr-only">Tiến độ: {label}</span>
      </span>
    );
  }
  const caption =
    shape === 'open' ? `Bước ${papered} / ${PANELS} · ${label}` : `${label} · quạt dừng ở đây`;
  return (
    <figure className={cn('grid justify-items-center gap-1', className)}>
      <FanSvg status={status} className="h-auto w-full max-w-[18rem]" />
      <figcaption className="text-center text-sm font-semibold text-brand-dark">
        {caption}
      </figcaption>
      <ol className="sr-only">
        {FAN_STEPS.map((step, index) => (
          <li
            key={step}
            aria-current={shape === 'open' && index === papered - 1 ? 'step' : undefined}
          >
            {statusInfo('quoteRequest', step).label}
            {shape === 'open' && index < papered - 1 ? ' (đã qua)' : ''}
          </li>
        ))}
      </ol>
    </figure>
  );
}
