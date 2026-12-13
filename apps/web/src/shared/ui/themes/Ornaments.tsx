// Hoa văn dùng chung giữa các mục: đường phân cách (mây cuộn, sóng nước, hồi văn), tiêu đề mục có
// dấu son, và cảnh đêm làng nghề cho chân trang. Toàn bộ là trang trí (aria-hidden trừ chữ).
import type { ReactNode } from 'react';
import { cn } from '../cn';
import './themes.css';
import { useDecorLive } from './useDecorLive';

export type DividerKind = 'may' | 'song' | 'hoivan';

/** Mây cuộn (cloud scroll) unit, 60 × 24. */
const CLOUD =
  'M2 20 C 2 10 12 6 18 12 C 18 4 30 2 34 10 C 38 4 50 6 50 14 C 56 12 60 16 58 20 M18 12 C 22 14 22 18 18 18 C 15 18 15 15 17 14 M34 10 C 36 13 34 16 31 15';
/** Sóng nước scallops, 48 × 24. */
const WAVE =
  'M0 20 C 6 8 18 8 24 20 C 30 8 42 8 48 20 M8 20 C 10 14 14 14 16 20 M32 20 C 34 14 38 14 40 20';
/** Hồi văn (key fret), 32 × 24. */
const KEY = 'M0 20 H24 V6 H8 V14 H16 V10';

const UNIT: Record<DividerKind, { d: string; w: number }> = {
  may: { d: CLOUD, w: 60 },
  song: { d: WAVE, w: 48 },
  hoivan: { d: KEY, w: 32 },
};

export function OrnamentDivider({
  kind = 'may',
  className,
  tone = 'brand',
}: {
  kind?: DividerKind;
  className?: string;
  tone?: 'brand' | 'accent' | 'cham' | 'ink';
}) {
  const unit = UNIT[kind];
  const id = `vc-orn-${kind}`;
  return (
    <div
      className={cn('vc-th-divider flex items-center gap-3', `is-${tone}`, className)}
      aria-hidden="true"
    >
      <svg className="h-6 w-0 min-w-0 flex-1" preserveAspectRatio="none">
        <defs>
          <pattern id={`${id}-l`} width={unit.w} height="24" patternUnits="userSpaceOnUse">
            <path
              d={unit.d}
              fill="none"
              stroke="currentColor"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </pattern>
        </defs>
        <rect width="100%" height="24" fill={`url(#${id}-l)`} />
      </svg>
      <svg viewBox="-20 -20 40 40" className="h-9 w-9 flex-none">
        <path d="M0 14 L-15 -2 A 20 20 0 0 1 15 -2 Z" fill="currentColor" opacity="0.9" />
        <path
          d="M0 14 L-10 -9 M0 14 L-4 -12 M0 14 L4 -12 M0 14 L10 -9"
          stroke="#fcf9f2"
          strokeWidth="1"
          opacity="0.7"
        />
        <circle cy="14" r="2.6" fill="#b3261e" />
      </svg>
      <svg className="h-6 w-0 min-w-0 flex-1 -scale-x-100" preserveAspectRatio="none">
        <rect width="100%" height="24" fill={`url(#${id}-l)`} />
      </svg>
    </div>
  );
}

/** Section heading with a small vermilion seal carrying the first letter. */
export function SealHeading({
  children,
  kicker,
  as: Tag = 'h2',
}: {
  children: ReactNode;
  kicker?: string;
  as?: 'h2' | 'h3';
}) {
  const text = typeof children === 'string' ? children : '';
  return (
    <div className="vc-th-heading flex items-end gap-3">
      <span
        aria-hidden="true"
        className="vc-th-seal grid h-10 w-10 flex-none place-items-center rounded-[5px] font-display text-lg font-bold"
      >
        {text.trim().charAt(0) || '✦'}
      </span>
      <div>
        {kicker && (
          <p className="text-xs font-semibold uppercase tracking-[0.2em] text-accent">{kicker}</p>
        )}
        <Tag className="font-display text-2xl font-semibold leading-tight text-ink sm:text-3xl">
          {children}
        </Tag>
        <span aria-hidden="true" className="vc-th-brushline mt-1 block h-1.5 w-24" />
      </div>
    </div>
  );
}

/** Night village scene for the footer: tiled roofs, bamboo, hanging lanterns, stars. */
export function VillageNightScene({ children }: { children?: ReactNode }) {
  const decor = useDecorLive<HTMLElement>();
  return (
    <footer ref={decor} className="vc-th-night relative isolate overflow-hidden text-paper-light">
      <svg
        viewBox="0 0 1440 260"
        preserveAspectRatio="xMidYMax slice"
        className="absolute inset-0 -z-10 h-full w-full"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="vc-night-sky" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#1a0b08" />
            <stop offset="1" stopColor="#3b120c" />
          </linearGradient>
          <radialGradient id="vc-night-lamp" cx="50%" cy="50%" r="50%">
            <stop offset="0" stopColor="#ffb54a" stopOpacity="0.7" />
            <stop offset="1" stopColor="#ffb54a" stopOpacity="0" />
          </radialGradient>
        </defs>
        <rect width="1440" height="260" fill="url(#vc-night-sky)" />
        {Array.from({ length: 40 }, (_, i) => (
          <circle
            key={i}
            cx={(i * 367) % 1440}
            cy={(i * 53) % 120}
            r={(i % 3) * 0.5 + 0.6}
            fill="#fbe7a6"
            className="vc-th-twinkle"
            style={{ animationDelay: `${(i % 7) * 0.6}s` }}
          />
        ))}
        {/* Mái ngói cong đầu đao, nhà nối nhau dưới chân trời */}
        <path
          d="M0 214 C 300 206 600 220 900 210 C 1150 202 1300 214 1440 208 L1440 260 L0 260Z"
          fill="#0b0403"
        />
        <path
          d="M36 182 Q 60 180 72 174 Q 170.0 184 268 174 Q 280 180 304 182 L274 190 L274 266 L66 266 L66 190ZM446 156 Q 470 154 482 148 Q 620.0 158 758 148 Q 770 154 794 156 L764 164 L764 270 L476 270 L476 164ZM936 176 Q 960 174 972 168 Q 1080.0 178 1188 168 Q 1200 174 1224 176 L1194 184 L1194 270 L966 270 L966 184ZM1166 196 Q 1190 194 1202 188 Q 1250.0 198 1298 188 Q 1310 194 1334 196 L1304 204 L1304 270 L1196 270 L1196 204Z"
          fill="#120605"
        />
        <path
          d="M36 182 Q 60 180 72 174 Q 170.0 184 268 174 Q 280 180 304 182M446 156 Q 470 154 482 148 Q 620.0 158 758 148 Q 770 154 794 156M936 176 Q 960 174 972 168 Q 1080.0 178 1188 168 Q 1200 174 1224 176M1166 196 Q 1190 194 1202 188 Q 1250.0 198 1298 188 Q 1310 194 1334 196"
          fill="none"
          stroke="#e9b94f"
          strokeWidth="2.2"
          strokeLinecap="round"
          opacity="0.75"
        />
        {[
          [180, 196],
          [600, 172],
          [1060, 192],
        ].map(([x, y], i) => (
          <rect
            key={i}
            x={x}
            y={y}
            width="16"
            height="20"
            rx="2"
            fill="#ffb54a"
            opacity="0.55"
            className="vc-th-twinkle"
            style={{ animationDelay: `${i}s` }}
          />
        ))}
        {/* Khóm tre */}
        <g fill="#0b0403">
          <path d="M1300 260 C 1296 180 1302 120 1312 60 L1318 60 C 1310 120 1306 180 1310 260Z" />
          <path d="M1330 260 C 1330 190 1338 140 1352 90 L1358 92 C 1344 142 1338 190 1340 260Z" />
          {[
            [1312, 70, -30],
            [1316, 100, 200],
            [1352, 100, -20],
            [1350, 130, 210],
            [1306, 140, -40],
          ].map(([x, y, a], i) => (
            <path
              key={i}
              d="M0 0 C 14 -5 34 -5 54 0 C 34 5 14 5 0 0Z"
              transform={`translate(${x} ${y}) rotate(${a})`}
            />
          ))}
        </g>
        {/* Đèn lồng treo */}
        {[
          [620, 100],
          [700, 108],
          [220, 128],
          [1090, 132],
        ].map(([x, y], i) => (
          <g
            key={i}
            transform={`translate(${x} ${y})`}
            className="vc-th-lantern"
            style={{ animationDelay: `${i * 0.7}s` }}
          >
            <circle r="34" fill="url(#vc-night-lamp)" />
            <path d="M0 -40 V-14" stroke="#3a2412" strokeWidth="1.2" />
            <rect x="-6" y="-15" width="12" height="4" rx="1.5" fill="#f6cf5a" />
            <ellipse rx="12" ry="13" fill="#d9342b" />
            <path
              d="M-6 -11 Q -9 0 -6 11 M6 -11 Q 9 0 6 11 M0 -12 V12"
              stroke="#8e1b14"
              strokeWidth="1"
              fill="none"
            />
            <rect x="-6" y="11" width="12" height="4" rx="1.5" fill="#f6cf5a" />
            <path d="M0 15 V26" stroke="#f6cf5a" strokeWidth="2" />
          </g>
        ))}
      </svg>
      <div className="relative mx-auto max-w-page px-4 pb-8 pt-24 sm:px-6 sm:pt-28">{children}</div>
    </footer>
  );
}
