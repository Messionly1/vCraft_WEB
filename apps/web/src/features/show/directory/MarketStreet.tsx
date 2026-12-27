// Phiên chợ làng: mỗi hộ là một gian hàng mái ngói bên đường gạch, treo quạt thật của chính hộ trên dây,
// đèn lồng sáng khi xưởng đang mở cửa. Sau 18 giờ (giờ Việt Nam) cả dãy phố chuyển sang chợ đêm.
// Bộ lọc danh bạ (FR-SHOW-09) là hai biển gỗ dưới biển chợ.
import { useEffect, useMemo, useState, type CSSProperties, type ReactNode } from 'react';
import { Link, useViewTransitionState } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { todayHours } from '../../../shared/lib/openingHours';
import { usePrefetch, warm } from '../../../shared/lib/prefetch';
import { mediaName, mediaStyle, type MediaHandoff } from '../../../shared/lib/viewTransition';
import { cn } from '../../../shared/ui';
import { useDecorLive } from '../../../shared/ui/themes/useDecorLive';
import { listProducts } from '../../prod/api';
import { getShowroom, showroomKey } from '../api';
import {
  buntingSag,
  emptyPlots,
  isEvening,
  stallFans,
  type Pin,
  type StallFan,
} from './directoryLogic';
import './market.css';

type Showroom = Schemas['ShowroomCard'];
interface Wares {
  fans: StallFan[];
  total: number;
}

const FLAGS = 21;
const TILTS = [-7, 4, -3];

/** First page of each stall's public products, fetched together; a failed stall just hangs its cover. */
function useWares(showrooms: Showroom[]) {
  const [wares, setWares] = useState(() => new Map<string, Wares>());
  const key = showrooms.map(({ id }) => id).join(',');
  useEffect(() => {
    const controller = new AbortController();
    const stalls = showrooms;
    void Promise.all(
      stalls.map((showroom) =>
        listProducts({ showroomId: showroom.id }, controller.signal).then(
          (page) =>
            [
              showroom.id,
              {
                fans: stallFans(page.items, showroom.coverImage, showroom.name),
                total: page.meta.total,
              },
            ] as const,
          () =>
            [
              showroom.id,
              { fans: stallFans([], showroom.coverImage, showroom.name), total: -1 },
            ] as const,
        ),
      ),
    ).then((entries) => {
      if (!controller.signal.aborted) setWares(new Map(entries));
    });
    return () => controller.abort();
    // `key` stands for the list of stalls; the array itself is a fresh object each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);
  return wares;
}

function Bunting() {
  return (
    <div className="vc-bunting" aria-hidden="true">
      <svg viewBox="0 0 100 20" preserveAspectRatio="none" className="vc-bunting-string">
        <path d="M0 2 Q50 38 100 2" vectorEffect="non-scaling-stroke" />
      </svg>
      {Array.from({ length: FLAGS }, (_, index) => {
        const t = (index + 0.5) / FLAGS;
        return (
          <i
            key={index}
            style={
              {
                left: `${t * 100}%`,
                top: `${4 + buntingSag(t) * 2}px`,
                ['--k' as string]: index,
              } as CSSProperties
            }
          />
        );
      })}
    </div>
  );
}

function Lantern({ lit }: { lit: boolean }) {
  return (
    <span className={cn('vc-stall-lantern', lit && 'is-lit')} aria-hidden="true">
      <span className="vc-stall-lantern-body" />
      <span className="vc-stall-lantern-tassel" />
    </span>
  );
}

function Fan({ fan, index }: { fan: StallFan; index: number }) {
  return (
    <span
      className="vc-stall-hang"
      style={
        {
          ['--k' as string]: index,
          ['--tilt' as string]: `${TILTS[index % TILTS.length]}deg`,
        } as CSSProperties
      }
    >
      <span className="vc-stall-thread" />
      <span className="vc-fan">
        <span className="vc-fan-ribs" />
        <img src={fan.src} alt="" loading="lazy" decoding="async" className="vc-fan-leaf" />
        <span className="vc-fan-hub" />
      </span>
    </span>
  );
}

/** Open / today's hours; nothing when the workshop has not set its hours. */
function statusLine(open: boolean, hours: string | 'closed' | null | undefined) {
  if (open) return 'Đang mở hàng';
  if (hours === 'closed') return 'Hôm nay nghỉ';
  if (hours) return `Hôm nay ${hours}`;
  return null;
}

function Stall({
  showroom,
  index,
  wares,
  pin,
  open,
}: {
  showroom: Showroom;
  index: number;
  wares?: Wares;
  pin?: Pin;
  open: boolean;
}) {
  const to = `/showroom/${encodeURIComponent(showroom.slug)}`;
  const opening = useViewTransitionState(to);
  const prefetch = usePrefetch(to, () =>
    warm(showroomKey(showroom.slug), () => getShowroom(showroom.slug)),
  );
  const hours = pin ? todayHours(pin.openingHours) : undefined;
  const cover =
    showroom.coverImage && !showroom.coverImage.isPrivate ? showroom.coverImage : undefined;
  const fans = wares?.fans ?? [];
  const status = statusLine(open, hours);
  return (
    <li
      className={cn('vc-stall', open && 'is-open')}
      style={{ ['--i' as string]: index } as CSSProperties}
    >
      <Link
        to={to}
        {...prefetch}
        viewTransition
        state={{ media: showroom.coverImage } satisfies MediaHandoff}
        className="vc-stall-link group"
      >
        <span className="vc-stall-roof" aria-hidden="true">
          <span className="vc-stall-ridge" />
        </span>
        <div className="vc-stall-booth">
          {cover && (
            <img
              src={cover.urls.medium}
              alt=""
              loading="lazy"
              decoding="async"
              className="vc-stall-wall"
              style={mediaStyle(opening && mediaName('showroom', showroom.slug))}
            />
          )}
          <span className="vc-stall-post is-left" aria-hidden="true" />
          <span className="vc-stall-post is-right" aria-hidden="true" />
          <div className="vc-stall-sign">
            <h2 className="line-clamp-2 break-words font-display text-base font-semibold leading-snug text-paper-light sm:text-lg">
              {showroom.name}
            </h2>
          </div>
          <span className="vc-stall-line" aria-hidden="true" />
          <span className="vc-stall-fans" aria-hidden="true">
            {fans.map((fan, fanIndex) => (
              <Fan key={fan.src} fan={fan} index={fanIndex} />
            ))}
          </span>
          <Lantern lit={open} />
        </div>
        <span className="vc-stall-counter">
          <span
            className="block truncate text-sm font-semibold"
            title={showroom.categories.map(({ name }) => name).join(' · ')}
          >
            {showroom.categories.length
              ? showroom.categories.map(({ name }) => name).join(' · ')
              : 'Quạt thủ công'}
          </span>
          <span className="mt-1 flex flex-wrap gap-x-3 gap-y-0.5 text-xs">
            {status && <span className={cn(open && 'vc-stall-open')}>{status}</span>}
            {wares && wares.total >= 0 && <span>{wares.total} mẫu quạt</span>}
            {showroom.acceptsVisitors && <span>Đón khách xem xưởng</span>}
          </span>
          {fans.length > 0 && (
            <span className="sr-only">Bày bán: {fans.map(({ name }) => name).join(', ')}.</span>
          )}
        </span>
      </Link>
      <span className="vc-road" aria-hidden="true" />
    </li>
  );
}

function BambooPlot({ className }: { className: string }) {
  return (
    <li className={cn('vc-plot', className)} aria-hidden="true">
      <svg viewBox="0 0 120 200" className="vc-plot-bamboo" preserveAspectRatio="xMidYMax meet">
        {[18, 42, 64, 88, 104].map((x, stalk) => (
          <g
            key={x}
            className="vc-plot-stalk"
            style={{ ['--k' as string]: stalk } as CSSProperties}
          >
            <line x1={x} y1="200" x2={x + (stalk % 2 ? 6 : -5)} y2={30 + stalk * 14} />
            {[60, 100, 140, 175].map((y) => (
              <line
                key={y}
                className="vc-plot-node"
                x1={x - 3}
                y1={y + stalk * 3}
                x2={x + 3}
                y2={y + stalk * 3}
              />
            ))}
            <ellipse
              cx={x + 10}
              cy={40 + stalk * 14}
              rx="11"
              ry="3"
              transform={`rotate(-28 ${x + 10} ${40 + stalk * 14})`}
            />
            <ellipse
              cx={x - 9}
              cy={58 + stalk * 12}
              rx="10"
              ry="2.6"
              transform={`rotate(32 ${x - 9} ${58 + stalk * 12})`}
            />
          </g>
        ))}
      </svg>
      <span className="vc-road" />
    </li>
  );
}

type Option = { id: string; name: string };

/** FR-SHOW-09 filters as two wooden signposts: native selects, combined with AND. */
export function MarketFilters({
  categories,
  stages,
  categoryId,
  stageId,
  onChange,
}: {
  categories: Option[];
  stages: Option[];
  categoryId?: string;
  stageId?: string;
  onChange: (key: 'categoryId' | 'stageId', value: string) => void;
}) {
  return (
    <div className="vc-market-filters">
      <label className="vc-signpost">
        <span>Loại quạt</span>
        <select
          value={categoryId ?? ''}
          onChange={(event) => onChange('categoryId', event.target.value)}
        >
          <option value="">Tất cả</option>
          {categories.map(({ id, name }) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </select>
      </label>
      <label className="vc-signpost">
        <span>Công đoạn</span>
        <select value={stageId ?? ''} onChange={(event) => onChange('stageId', event.target.value)}>
          <option value="">Tất cả</option>
          {stages.map(({ id, name }, index) => (
            <option key={id} value={id}>
              {index + 1}. {name}
            </option>
          ))}
        </select>
      </label>
    </div>
  );
}

function summary(total: number, openCount: number, category?: string, stage?: string) {
  if (!category && !stage) {
    return `${total} gian hàng${openCount > 0 ? ` · ${openCount} gian đang mở hàng` : ''}`;
  }
  const parts = [category && `bán ${category}`, stage && `nhận công đoạn “${stage}”`].filter(
    Boolean,
  );
  return `${total} gian ${parts.join(', ')}`;
}

export function MarketStreet({
  showrooms,
  pins,
  openIds,
  total,
  category,
  stage,
  filters,
  notice,
  children,
}: {
  showrooms: Showroom[];
  pins: Map<string, Pin>;
  openIds: Set<string>;
  /** Households matching the filters (all pages); undefined while loading. */
  total?: number;
  category?: string;
  stage?: string;
  filters?: ReactNode;
  notice?: ReactNode;
  /** Shown in place of the street when it has no stalls (loading, error, empty). */
  children?: ReactNode;
}) {
  const wares = useWares(showrooms);
  // Bunting, bamboo and lantern glow sway for a while on screen, then rest (market.css).
  const decor = useDecorLive<HTMLDivElement>();
  const evening = useMemo(() => isEvening(new Date()), []);
  const openCount = showrooms.filter(({ id }) => openIds.has(id)).length;
  const fillLg = emptyPlots(showrooms.length, 3);
  const fillSm = emptyPlots(showrooms.length, 2);
  return (
    <div ref={decor} className={cn('vc-market', evening && 'is-evening')}>
      <Bunting />
      <div className="vc-market-sign">
        <p className="font-display text-xl font-semibold sm:text-2xl">
          {evening ? 'Chợ đêm quạt Chàng Sơn' : 'Phiên chợ quạt Chàng Sơn'}
        </p>
        <p role="status" className="text-xs sm:text-sm">
          {total === undefined ? (
            'Các gian đang dọn hàng…'
          ) : (
            <span key={`${total}|${category}|${stage}`} className="vc-market-count">
              {summary(total, openCount, category, stage)}
            </span>
          )}
        </p>
      </div>
      {filters}
      {notice && <div className="vc-market-notice">{notice}</div>}
      {showrooms.length > 0 ? (
        <ul className="vc-market-street">
          {showrooms.map((showroom, index) => (
            <Stall
              key={showroom.id}
              showroom={showroom}
              index={index}
              wares={wares.get(showroom.id)}
              pin={pins.get(showroom.id)}
              open={openIds.has(showroom.id)}
            />
          ))}
          {Array.from({ length: Math.max(fillLg, fillSm) }, (_, plot) => (
            <BambooPlot
              key={plot}
              className={cn(
                'hidden',
                plot < fillSm && 'sm:flex',
                plot < fillLg ? 'lg:flex' : 'lg:hidden',
              )}
            />
          ))}
        </ul>
      ) : (
        <div className="vc-market-empty">{children}</div>
      )}
    </div>
  );
}
