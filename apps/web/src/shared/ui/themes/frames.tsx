// Khung tranh theo chủ đề cho trang chi tiết (05-ui-spec §2.5): bình phong sơn mài cho showroom,
// tranh lụa treo có trục cuốn cho sản phẩm, khung in mộc Đông Hồ cho bài tin. Chỉ là trang trí
// quanh nội dung có sẵn: không đổi kích thước ảnh, không nhận thao tác trỏ.
import type { ReactNode } from 'react';
import { cn } from '../cn';
import './frames.css';
import { useDecorLive } from './useDecorLive';

/** Corner piece of crackled eggshell set in gold, rotated for each corner. */
function EggshellCorner({ className }: { className: string }) {
  return (
    <svg viewBox="0 0 40 40" className={cn('vc-thf-corner', className)} aria-hidden="true">
      <path d="M2 2 H38 L2 38Z" fill="#f4ead2" />
      <path
        d="M2 2 L14 10 L8 20 M14 10 L26 6 L22 16 M8 20 L16 24 L22 16 M2 28 L8 20 M26 6 L38 2"
        stroke="#8a6a3a"
        strokeWidth="0.8"
        fill="none"
      />
      <path d="M2 2 H38 L2 38Z" fill="none" stroke="#e9b94f" strokeWidth="2" />
    </svg>
  );
}

/** Lacquer screen: black-red lacquer border, double gold line, eggshell corners, a moving gloss. */
export function LacquerFrame({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('vc-thf-lacquer relative isolate rounded-card p-2 sm:p-3', className)}>
      <div className="relative overflow-hidden rounded-[10px]">{children}</div>
      <span aria-hidden="true" className="vc-thf-lacquer-line" />
      <span aria-hidden="true" className="vc-thf-lacquer-gloss" />
      <EggshellCorner className="left-0.5 top-0.5" />
      <EggshellCorner className="right-0.5 top-0.5 rotate-90" />
      <EggshellCorner className="bottom-0.5 right-0.5 rotate-180" />
      <EggshellCorner className="bottom-0.5 left-0.5 -rotate-90" />
    </div>
  );
}

/** One wooden roller of a hanging scroll, with turned knobs at both ends. */
function Roller({ at }: { at: 'top' | 'bottom' }) {
  return (
    <div aria-hidden="true" className={cn('vc-thf-roller', at === 'top' ? 'is-top' : 'is-bottom')}>
      <span className="vc-thf-knob is-left" />
      <span className="vc-thf-knob is-right" />
      {at === 'top' && <span className="vc-thf-cord" />}
    </div>
  );
}

/**
 * Silk hanging scroll: the content is mounted on patterned silk between two rollers. It stays still:
 * a transform here would trap the photo's "Soi đèn" layer under the page dimmer.
 */
export function SilkScroll({ children, className }: { children: ReactNode; className?: string }) {
  return (
    <div className={cn('vc-thf-scroll relative pt-6', className)}>
      <div>
        <Roller at="top" />
        <div className="vc-thf-silk px-3 pb-4 pt-3 sm:px-4 sm:pb-6 sm:pt-4">
          <div className="vc-thf-silk-inner">{children}</div>
        </div>
        <Roller at="bottom" />
      </div>
    </div>
  );
}

/** Đông Hồ woodblock frame: thick black line, coloured corner blocks, điệp paper behind. */
export function WoodblockFrame({
  children,
  className,
}: {
  children: ReactNode;
  className?: string;
}) {
  return (
    <div className={cn('vc-thf-woodblock relative', className)}>
      {(['tl', 'tr', 'br', 'bl'] as const).map((corner) => (
        <span key={corner} aria-hidden="true" className={`vc-thf-block is-${corner}`} />
      ))}
      <div className="relative">{children}</div>
    </div>
  );
}

/** A small carp cut as a woodblock, used as the end mark of a story. */
export function CarpMark({ className }: { className?: string }) {
  const decor = useDecorLive<SVGSVGElement>();
  return (
    <svg
      ref={decor}
      viewBox="0 0 120 40"
      className={cn('vc-thf-carp', className)}
      aria-hidden="true"
    >
      <path
        d="M6 30 C 20 10 50 4 78 14 C 90 18 98 20 106 16 L 112 24 L 104 30 C 96 26 88 28 78 30 C 50 38 22 38 6 30Z"
        fill="#e7a93a"
        stroke="#1d1a16"
        strokeWidth="2.2"
      />
      <path d="M6 30 L 0 20 L 2 36Z" fill="#c8402c" stroke="#1d1a16" strokeWidth="2" />
      <path d="M48 10 C 52 2 60 0 66 8" fill="#c8402c" stroke="#1d1a16" strokeWidth="2" />
      {[30, 42, 54, 66].map((x) => (
        <path key={x} d={`M${x} 16 q 6 6 0 12`} fill="none" stroke="#1d1a16" strokeWidth="1.6" />
      ))}
      <circle cx="96" cy="19" r="2.4" fill="#1d1a16" />
    </svg>
  );
}
