// Thanh trượt "góc mở quạt": một chiếc quạt nhỏ đi theo núm kéo và xòe rộng dần theo giá trị
// (gần min: gần như gập, max: mở gần nửa vòng). Núm kéo là khuy quạt. Vẫn là <input type="range">
// thật nên bàn phím, trình đọc màn hình và form hoạt động như cũ; quạt chỉ là trang trí (aria-hidden).
import type { CSSProperties, InputHTMLAttributes } from 'react';
import { cn } from './cn';
import { fanOpening, rangeShare } from './fanRangeMath';
import './fanRange.css';

const RIBS = 7;

export function FanRange({
  className,
  wrapperClassName,
  ...props
}: Omit<InputHTMLAttributes<HTMLInputElement>, 'type'> & { wrapperClassName?: string }) {
  const min = Number(props.min ?? 0);
  const max = Number(props.max ?? 100);
  const share = rangeShare(Number(props.value ?? min), min, max);
  const opening = fanOpening(share);
  return (
    <span
      className={cn('vc-fanrange', wrapperClassName)}
      style={{ '--share': share, '--open': `${opening}deg` } as CSSProperties}
    >
      <span aria-hidden="true" className="vc-fanrange-rider">
        <svg viewBox="-24 -24 48 28" width="48" height="28">
          {Array.from({ length: RIBS }, (_, i) => (
            <g
              key={i}
              className="vc-fanrange-rib"
              style={{ '--k': i / (RIBS - 1) - 0.5 } as CSSProperties}
            >
              <path d="M0 0L-3.6 -20.5A21 21 0 0 1 3.6 -20.5Z" className="vc-fanrange-paper" />
              <line x1="0" y1="2" x2="0" y2="-21" className="vc-fanrange-stick" />
            </g>
          ))}
          <circle r="2.6" className="vc-fanrange-hub" />
        </svg>
      </span>
      <input type="range" className={cn('vc-fanrange-input', className)} {...props} />
    </span>
  );
}
