// Dải đầu trang theo chủ đề nghệ thuật của từng khu (05-ui-spec §2.4): cùng một bố cục với trang chủ
// (nhãn giãn chữ, tên thư pháp, câu dẫn in nghiêng, đoạn mô tả, nút) trên phông nền riêng của khu,
// có lớp "không khí" nhẹ (bụi vàng, cánh hoa, giấy hội, đốm đèn) và mép dưới chuyển sang nền giấy.
// Chuyển động chỉ dùng transform / opacity; "giảm chuyển động" thì đứng yên. Phông nền chỉ chuyển
// động khi hero đang trên màn hình và trang đã tải xong (useDecorLive).
import { useEffect, useMemo, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { loadBrushFont } from '../../lib/brushFont';
import { cn } from '../cn';
import {
  DinhBackdrop,
  DongHoBackdrop,
  HoaDangBackdrop,
  HoiLangBackdrop,
  LuaBackdrop,
  MuaSiBackdrop,
  SonMaiBackdrop,
  XuongBackdrop,
} from './backdrops';
import { seeded } from './random';
import { SeasonAir, SeasonLayer, useVillageSeason } from './SeasonLayer';
import { useDecorLive } from './useDecorLive';
import './themes.css';

export type ArtTheme =
  'sonmai' | 'lua' | 'hoilang' | 'dongho' | 'hoadang' | 'xuong' | 'muasi' | 'dinh';

type Air = 'gold' | 'petal' | 'confetti' | 'glow' | 'none';

const THEMES: Record<
  ArtTheme,
  { backdrop: () => ReactNode; dark: boolean; air: Air; label: string }
> = {
  sonmai: { backdrop: SonMaiBackdrop, dark: true, air: 'gold', label: 'Sơn mài' },
  lua: { backdrop: LuaBackdrop, dark: false, air: 'petal', label: 'Tranh lụa' },
  hoilang: { backdrop: HoiLangBackdrop, dark: true, air: 'confetti', label: 'Hội làng' },
  dongho: { backdrop: DongHoBackdrop, dark: false, air: 'none', label: 'Tranh Đông Hồ' },
  hoadang: { backdrop: HoaDangBackdrop, dark: true, air: 'glow', label: 'Hoa đăng' },
  xuong: { backdrop: XuongBackdrop, dark: true, air: 'none', label: 'Bàn xưởng' },
  muasi: { backdrop: MuaSiBackdrop, dark: true, air: 'none', label: 'Quầy buôn' },
  dinh: { backdrop: DinhBackdrop, dark: true, air: 'none', label: 'Đình làng' },
};

export const ART_THEMES = Object.entries(THEMES).map(([id, t]) => ({
  id: id as ArtTheme,
  label: t.label,
}));

/** Light, CSS-only motes: each is one span animated by transform and opacity. */
function Air({ kind }: { kind: Air }) {
  const motes = useMemo(() => {
    const rand = seeded(kind.length * 31);
    const count = kind === 'glow' ? 9 : kind === 'confetti' ? 22 : 26;
    return Array.from({ length: count }, (_, i) => ({
      left: rand() * 100,
      delay: -rand() * 14,
      duration: (kind === 'glow' ? 16 : 9) + rand() * 8,
      size: kind === 'glow' ? 6 + rand() * 8 : kind === 'gold' ? 2 + rand() * 3 : 6 + rand() * 6,
      drift: (rand() - 0.5) * 120,
      hue: i % 5,
    }));
  }, [kind]);
  if (kind === 'none') return null;
  return (
    <div className={`vc-th-air is-${kind}`} aria-hidden="true">
      {motes.map((m, i) => (
        <span
          key={i}
          className={`vc-th-mote is-h${m.hue}`}
          style={{
            left: `${m.left}%`,
            width: m.size,
            height: kind === 'confetti' ? m.size * 0.45 : m.size,
            animationDelay: `${m.delay}s`,
            animationDuration: `${m.duration}s`,
            ['--drift' as string]: `${m.drift}px`,
          }}
        />
      ))}
    </div>
  );
}

const EDGE_RULE: Record<'xuong' | 'muasi' | 'dinh', [string, string]> = {
  xuong: ['#3a220c', '#d3ac72'],
  muasi: ['#172742', '#e9dcc0'],
  dinh: ['#3e0f0b', '#e9b94f'],
};

/** Bottom edge into the page's paper, shaped for each theme. */
function Edge({ theme }: { theme: ArtTheme }) {
  const paper = '#F7F1E3';
  switch (theme) {
    case 'sonmai':
      return (
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="vc-th-edge"
          aria-hidden="true"
        >
          <path
            d="M0 50 C 240 20 480 70 720 44 C 960 18 1200 64 1440 36 L1440 80 L0 80Z"
            fill={paper}
          />
          <path
            d="M0 50 C 240 20 480 70 720 44 C 960 18 1200 64 1440 36"
            fill="none"
            stroke="#e9b94f"
            strokeWidth="2.5"
          />
        </svg>
      );
    case 'lua':
      return (
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="vc-th-edge"
          aria-hidden="true"
        >
          <path
            d="M0 60 C 120 52 200 66 330 58 C 470 50 560 64 700 56 C 860 48 980 66 1120 58 C 1260 50 1350 62 1440 56 L1440 80 L0 80Z"
            fill={paper}
          />
          <path
            d="M0 60 C 120 52 200 66 330 58 C 470 50 560 64 700 56 C 860 48 980 66 1120 58 C 1260 50 1350 62 1440 56"
            fill="none"
            stroke="#3b4a45"
            strokeWidth="1.2"
            opacity="0.35"
          />
        </svg>
      );
    case 'hoilang': {
      const teeth = Array.from({ length: 49 }, (_, i) => `L${i * 30} ${i % 2 ? 44 : 60}`).join('');
      return (
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="vc-th-edge"
          aria-hidden="true"
        >
          <path d={`M0 60 ${teeth} L1440 80 L0 80Z`} fill={paper} />
          <path d={`M0 60 ${teeth}`} fill="none" stroke="#f2b705" strokeWidth="3" />
        </svg>
      );
    }
    case 'dongho': {
      const scallop = Array.from({ length: 30 }, () => `a24 24 0 0 0 48 0`).join(' ');
      return (
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="vc-th-edge"
          aria-hidden="true"
        >
          <path d={`M0 52 ${scallop} L1440 80 L0 80Z`} fill={paper} />
          <path d={`M0 52 ${scallop}`} fill="none" stroke="#1d1a16" strokeWidth="4" />
        </svg>
      );
    }
    case 'xuong':
    case 'muasi':
    case 'dinh':
      return (
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="vc-th-edge"
          aria-hidden="true"
        >
          <path d="M0 50 H1440 V80 H0Z" fill={paper} />
          {/* Mép bàn: gỗ ở bàn xưởng, viền khăn chàm ở quầy buôn, chỉ vàng ở xà đình */}
          <path d="M0 50 H1440" stroke={EDGE_RULE[theme][0]} strokeWidth="5" />
          <path d="M0 56 H1440" stroke={EDGE_RULE[theme][1]} strokeWidth="1.5" opacity="0.7" />
        </svg>
      );
    case 'hoadang':
      return (
        <svg
          viewBox="0 0 1440 80"
          preserveAspectRatio="none"
          className="vc-th-edge"
          aria-hidden="true"
        >
          <path d="M0 46 Q 360 30 720 46 T 1440 46 L1440 80 L0 80Z" fill={paper} />
          <path
            d="M0 46 Q 360 30 720 46 T 1440 46"
            fill="none"
            stroke="#ffb54a"
            strokeWidth="2"
            opacity="0.8"
          />
        </svg>
      );
  }
}

export function ThemedHero({
  theme,
  kicker,
  title,
  tagline,
  lead,
  stamp,
  children,
  compact = false,
  className,
}: {
  theme: ArtTheme;
  /** Small spaced-out line above the title. */
  kicker: string;
  /** Written with the brush (Water Brush). */
  title: string;
  /** One italic line under the title. */
  tagline?: string;
  lead?: ReactNode;
  /** Short text on a vermilion seal next to the title. */
  stamp?: string;
  /** Actions or chips under the lead. */
  children?: ReactNode;
  /** Shorter band for working pages, so the list or map below comes up sooner. */
  compact?: boolean;
  className?: string;
}) {
  useEffect(() => void loadBrushFont(), []);
  const decor = useDecorLive<HTMLElement>();
  const t = THEMES[theme];
  const Backdrop = t.backdrop;
  const season = useVillageSeason();
  return (
    <section
      ref={decor}
      className={cn(
        'vc-th-hero relative isolate overflow-hidden',
        `is-${theme}`,
        t.dark ? 'is-dark' : 'is-light',
        compact && 'is-compact',
        className,
      )}
    >
      <div className="vc-th-backdrop" aria-hidden="true">
        <Backdrop />
        <SeasonLayer phase={season.phase} festival={season.festival} />
        {theme === 'dongho' && <div className="vc-th-sheen" />}
        {theme === 'sonmai' && <div className="vc-th-gloss" />}
      </div>
      <div className="vc-th-scrim" aria-hidden="true" />
      <Air kind={t.air} />
      <SeasonAir festival={season.festival} />
      <div
        className={cn(
          'relative z-10 mx-auto max-w-page px-4 sm:px-6',
          compact
            ? 'pb-20 pt-8 sm:pb-24 sm:pt-10'
            : 'pb-24 pt-10 sm:pb-28 sm:pt-14 lg:pb-32 lg:pt-16',
        )}
      >
        <div className="max-w-xl">
          <p className="vc-th-kicker vc-th-in text-xs font-semibold uppercase tracking-[0.24em] sm:text-sm">
            {kicker}
          </p>
          <h1 className="relative mt-2 inline-block">
            <span
              className={cn(
                'vc-th-title vc-th-write inline-block pb-1 pr-4 leading-[0.95] sm:block',
                compact
                  ? 'text-[3rem] sm:text-[4.2rem] lg:text-[4.8rem]'
                  : 'text-[3.4rem] sm:text-[5.2rem] lg:text-[6rem]',
              )}
            >
              {title}
            </span>
            {stamp && (
              <span
                aria-hidden="true"
                className="vc-th-stamp relative ml-1 inline-grid align-top sm:absolute sm:-right-10 sm:-top-2 sm:ml-0 h-12 w-12 place-items-center rounded-[6px] text-center font-display text-[0.6rem] font-bold leading-tight sm:-right-10 sm:h-14 sm:w-14 sm:text-[0.7rem]"
              >
                {stamp}
              </span>
            )}
          </h1>
          {tagline && (
            <p className="vc-th-tagline vc-th-in mt-2 font-display text-xl italic [animation-delay:200ms] sm:text-2xl">
              {tagline}
            </p>
          )}
          {lead && (
            <div className="vc-th-lead vc-th-in mt-3 max-w-md leading-relaxed [animation-delay:320ms]">
              {lead}
            </div>
          )}
          {children && (
            <div className="vc-th-in mt-5 flex flex-wrap items-center gap-3 [animation-delay:440ms]">
              {children}
            </div>
          )}
        </div>
      </div>
      <Edge theme={theme} />
    </section>
  );
}

/** Chip in the hero (short facts), styled for the theme. */
export function HeroChip({ children }: { children: ReactNode }) {
  return (
    <span className="vc-th-chip inline-flex items-center gap-2 rounded-pill px-3 py-1.5 text-xs sm:text-sm">
      <span aria-hidden="true" className="vc-th-chip-dot h-1.5 w-1.5 rotate-45" />
      {children}
    </span>
  );
}

/** Main call to action in the hero, styled for the theme. */
export function HeroAction({ children, to }: { children: ReactNode; to: string }) {
  return (
    <Link
      to={to}
      className="vc-th-action inline-flex min-h-touch items-center rounded-control px-5 text-sm font-semibold shadow-raised transition-transform duration-fast hover:-translate-y-0.5"
    >
      {children}
    </Link>
  );
}

/**
 * A thin band of a theme's art under the navigation, for detail pages: it tells the visitor which
 * area they are in without the full hero. Decorative only.
 */
export function ThemeStrip({ theme, className }: { theme: ArtTheme; className?: string }) {
  const Backdrop = THEMES[theme].backdrop;
  const season = useVillageSeason();
  const decor = useDecorLive<HTMLDivElement>();
  return (
    <div
      ref={decor}
      aria-hidden="true"
      className={cn(
        'vc-th-hero vc-th-strip relative isolate overflow-hidden',
        `is-${theme}`,
        THEMES[theme].dark ? 'is-dark' : 'is-light',
        className,
      )}
    >
      <div className="vc-th-backdrop">
        <Backdrop />
        <SeasonLayer phase={season.phase} festival={season.festival} />
      </div>
      <Edge theme={theme} />
    </div>
  );
}
