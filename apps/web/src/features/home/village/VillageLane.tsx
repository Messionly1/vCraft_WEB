import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatThousands } from '../../../shared/lib/format';
import { cn, EmptyState, Skeleton } from '../../../shared/ui';
import { fansPerShowroom, hangDrop, tiltFor } from './villageData';

// SCR-01 "Ngõ làng" (FR-SHOW-11): the newest fans hang on a drying cord above a lane of featured
// workshops' gates. Pointing at a gate lifts that household's fans on the cord, and the other way round.

type Showroom = Schemas['ShowroomCard'];
type Product = Schemas['ProductCard'];

const SAG = 34;

function Roof() {
  return (
    <svg className="vc-lane-roof" viewBox="0 0 200 46" aria-hidden="true" preserveAspectRatio="none">
      <path d="M2 30 C 30 28 44 14 100 12 C 156 14 170 28 198 30 L 186 36 L 14 36 Z" fill="#5b3420" />
      <path d="M14 36 L 186 36 L 180 42 L 20 42 Z" fill="#3f2414" />
      <path
        d="M24 31 C 50 26 70 19 100 18 C 130 19 150 26 176 31"
        fill="none"
        stroke="#c1904f"
        strokeWidth="1.6"
        strokeDasharray="5 4"
      />
      <path d="M2 30 C 0 25 3 20 8 21" fill="none" stroke="#5b3420" strokeWidth="3" strokeLinecap="round" />
      <path d="M198 30 C 200 25 197 20 192 21" fill="none" stroke="#5b3420" strokeWidth="3" strokeLinecap="round" />
      <circle cx="100" cy="10" r="3.4" fill="#b3261e" />
    </svg>
  );
}

function HangingFan({
  product,
  index,
  count,
  kin,
  dim,
  onPoint,
}: {
  product: Product;
  index: number;
  count: number;
  kin: boolean;
  dim: boolean;
  onPoint: (showroomId: string | null) => void;
}) {
  const style = {
    '--vc-lane-drop': `${hangDrop(index, count, SAG)}px`,
    '--vc-lane-tilt': `${tiltFor(product.id)}deg`,
  } as CSSProperties;
  return (
    <li className="vc-lane-hang" style={style}>
      <Link
        to={`/san-pham/${product.id}`}
        className={cn('vc-lane-fan', kin && 'is-kin', dim && 'is-dim')}
        onMouseEnter={() => onPoint(product.showroom.id)}
        onMouseLeave={() => onPoint(null)}
        onFocus={() => onPoint(product.showroom.id)}
        onBlur={() => onPoint(null)}
      >
        <span className="vc-lane-peg" aria-hidden="true" />
        <span className="vc-lane-swing">
          <span className="vc-lane-leaf" aria-hidden="true">
            {product.thumbnail ? (
              <img
                src={product.thumbnail.urls.thumb}
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            ) : (
              <span className="vc-lane-leaf-blank" />
            )}
            <span className="vc-lane-folds" />
          </span>
          <span className="vc-lane-ribs" aria-hidden="true" />
          <span className="vc-lane-tag">
            <span className="vc-lane-name">{product.name}</span>
            <span className="vc-lane-price">~{formatThousands(product.referencePrice)} đ</span>
            <span className="vc-lane-house">nhà {product.showroom.name}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}

function Gate({
  showroom,
  fans,
  kin,
  dim,
  onPoint,
}: {
  showroom: Showroom;
  fans: number;
  kin: boolean;
  dim: boolean;
  onPoint: (showroomId: string | null) => void;
}) {
  const cover = showroom.coverImage;
  const trades = showroom.categories.map(({ name }) => name).slice(0, 2);
  return (
    <li>
      <Link
        to={`/showroom/${showroom.slug}`}
        className={cn('vc-lane-gate', kin && 'is-kin', dim && 'is-dim')}
        onMouseEnter={() => onPoint(showroom.id)}
        onMouseLeave={() => onPoint(null)}
        onFocus={() => onPoint(showroom.id)}
        onBlur={() => onPoint(null)}
      >
        <Roof />
        <span className="vc-lane-portal">
          <span className="vc-lane-yard">
            {cover && (
              <img
                src={cover.urls.thumb}
                srcSet={`${cover.urls.thumb} 300w, ${cover.urls.medium} 800w`}
                sizes="(min-width: 1024px) 190px, 60vw"
                alt=""
                loading="lazy"
                decoding="async"
                draggable={false}
              />
            )}
          </span>
          <span
            className={cn('vc-lane-lamp', showroom.acceptsVisitors && 'is-lit')}
            aria-hidden="true"
          />
        </span>
        <span className="vc-lane-plaque">
          <span className="vc-lane-plaque-name">{showroom.name}</span>
        </span>
        <span className="vc-lane-meta">
          {showroom.acceptsVisitors ? 'Mở cổng đón khách' : 'Nhận đơn sỉ, không đón khách'}
          {trades.length > 0 && <span className="vc-lane-trades">{trades.join(' · ')}</span>}
          {fans > 0 && <span className="vc-lane-count">{fans} quạt mới trên dây</span>}
        </span>
      </Link>
    </li>
  );
}

export function VillageLane({
  loading,
  showrooms,
  products,
}: {
  loading: boolean;
  showrooms: Showroom[];
  products: Product[];
}) {
  const [pointed, setPointed] = useState<string | null>(null);
  const counts = fansPerShowroom(products);
  // Only dim the rest when the pointed household is both on the cord and in the lane.
  const pointedHasPair =
    pointed !== null && counts.has(pointed) && showrooms.some(({ id }) => id === pointed);

  return (
    <section className="vc-lane" aria-labelledby="vc-lane-title">
      <div className="mx-auto w-full max-w-page px-4 sm:px-6">
        <p className="text-xs font-semibold uppercase tracking-[0.18em] text-brand-dark sm:text-sm">
          Chương 03 · Làng hôm nay
        </p>
        <h2
          id="vc-lane-title"
          className="mt-3 font-display text-4xl font-semibold leading-tight text-ink sm:text-5xl"
        >
          Đi dọc ngõ làng
        </h2>
        <p className="mt-3 max-w-2xl text-ink-muted">
          Quạt mới ra lò phơi trên dây, dưới là cổng các xưởng tiêu biểu hôm nay. Trên máy tính, rê chuột vào một cổng
          để thấy quạt của nhà ấy.
        </p>
      </div>

      <div className="vc-lane-scene">
        <div className="mx-auto w-full max-w-page px-4 sm:px-6">
          <div className="vc-lane-row-head">
            <h3 className="vc-lane-label">Sản phẩm mới</h3>
            <Link to="/san-pham" className="vc-lane-sign">
              Cả sân phơi <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        {loading ? (
          <div className="mx-auto flex max-w-page gap-4 overflow-hidden px-4 sm:px-6" role="status">
            <span className="sr-only">Đang tải sản phẩm mới</span>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-44 w-36 shrink-0 rounded-t-full" />
            ))}
          </div>
        ) : products.length === 0 ? (
          <div className="mx-auto max-w-page px-4 sm:px-6">
            <EmptyState title="Chưa có sản phẩm mới" />
          </div>
        ) : (
          <div className="vc-lane-scroll">
            <div className="vc-lane-line" style={{ '--vc-lane-n': products.length } as CSSProperties}>
              <svg className="vc-lane-cord" viewBox="0 0 1000 80" preserveAspectRatio="none" aria-hidden="true">
                <path d={`M0 6 Q 500 ${6 + 2 * SAG} 1000 6`} fill="none" />
              </svg>
              <ul className="vc-lane-fans">
                {products.map((product, index) => (
                  <HangingFan
                    key={product.id}
                    product={product}
                    index={index}
                    count={products.length}
                    kin={pointed === product.showroom.id}
                    dim={pointedHasPair && pointed !== product.showroom.id}
                    onPoint={setPointed}
                  />
                ))}
              </ul>
            </div>
          </div>
        )}

        <div className="mx-auto mt-8 w-full max-w-page px-4 sm:px-6">
          <div className="vc-lane-row-head">
            <h3 className="vc-lane-label">Hộ tiêu biểu</h3>
            <Link to="/showroom" className="vc-lane-sign">
              Cả làng <span aria-hidden="true">→</span>
            </Link>
          </div>
        </div>
        {loading ? (
          <div className="mx-auto flex max-w-page gap-4 overflow-hidden px-4 sm:px-6" role="status">
            <span className="sr-only">Đang tải hộ tiêu biểu</span>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-64 w-48 shrink-0" />
            ))}
          </div>
        ) : showrooms.length === 0 ? (
          <div className="mx-auto max-w-page px-4 sm:px-6">
            <EmptyState title="Chưa có hộ tiêu biểu" />
          </div>
        ) : (
          <div className="vc-lane-scroll">
            <ul
              className="vc-lane-gates"
              style={{ '--vc-lane-gate-count': Math.max(showrooms.length, 4) } as CSSProperties}
            >
              {showrooms.map((showroom) => (
                <Gate
                  key={showroom.id}
                  showroom={showroom}
                  fans={counts.get(showroom.id) ?? 0}
                  kin={pointed === showroom.id}
                  dim={pointedHasPair && pointed !== showroom.id}
                  onPoint={setPointed}
                />
              ))}
            </ul>
            <div className="vc-lane-street" aria-hidden="true" />
          </div>
        )}
      </div>
    </section>
  );
}
