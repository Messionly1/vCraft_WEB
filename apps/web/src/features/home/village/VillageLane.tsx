import { useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatThousands } from '../../../shared/lib/format';
import { cn, EmptyState, Skeleton } from '../../../shared/ui';
import { BrushHeading, Lantern, NightSparks, TileRoof, useSvgId } from './villageArt';
import { cordDrop, fanShape, fansPerShowroom, hangDrop, tiltFor } from './villageData';

// SCR-01 "Ngõ làng" (FR-SHOW-11), dusk after the hero's red sun: the newest fans are pegged open on a
// drying cord strung between bamboo poles, against the glow over the village roofs; below, the featured
// workshops stand along the lane with their doors lit. Pointing at a house sways its fans on the cord.

type Showroom = Schemas['ShowroomCard'];
type Product = Schemas['ProductCard'];

const SAG = 30;
const FAN = fanShape(14, 140, 30, 96, 100);

// ---- Skyline: far roofs, the communal hall, bamboo and areca palms, drawn once ----------------------
const GROUND = 220;

function house(x: number, w: number, h: number): string {
  // Low curved roofs: the wall is a little over half the height, eaves sweep out and curl up.
  const wall = GROUND - h * 0.5;
  const top = GROUND - h;
  return (
    `M${x} ${GROUND} V${wall} H${x - 14} C ${x - 2} ${wall - 2} ${x + w * 0.14} ${top + h * 0.16} ` +
    `${x + w * 0.22} ${top} H${x + w * 0.78} C ${x + w * 0.86} ${top + h * 0.16} ${x + w + 2} ${wall - 2} ` +
    `${x + w + 14} ${wall} H${x + w} V${GROUND} Z`
  );
}

function eaveCurls(x: number, w: number, h: number): string {
  const wall = GROUND - h * 0.5;
  return `M${x - 14} ${wall} c -6 -1 -8 -9 -2 -13 M${x + w + 14} ${wall} c 6 -1 8 -9 2 -13`;
}

/** A bamboo clump: culms leaning out from one root, each with a few drooping leaf strokes. */
function bamboo(x: number, h: number): string {
  const culms = [-3, -2, -1, 0, 1, 2, 3].map((k) => {
    const tipX = x + k * 16;
    const tipY = GROUND - h * (1 - Math.abs(k) * 0.09);
    const midX = x + k * 5;
    const leaves = [0.55, 0.75, 0.95]
      .map((f) => {
        const lx = x + (tipX - x) * f;
        const ly = GROUND - (GROUND - tipY) * f;
        const dir = k === 0 ? (f > 0.7 ? 1 : -1) : Math.sign(k);
        return `M${lx} ${ly} q ${dir * 8} -2 ${dir * 15} 6 M${lx} ${ly} q ${-dir * 6} -1 ${-dir * 10} 5`;
      })
      .join(' ');
    return `M${x} ${GROUND} Q ${midX} ${GROUND - h * 0.5} ${tipX} ${tipY} ${leaves}`;
  });
  return culms.join(' ');
}

function palm(x: number, h: number): string {
  const tx = x + 4;
  const ty = GROUND - h;
  const fronds = [
    [-34, 14],
    [-26, 22],
    [-14, 26],
    [14, 26],
    [26, 20],
    [34, 12],
    [-6, -14],
    [8, -12],
  ]
    .map(([dx, dy]) => `M${tx} ${ty} q ${dx! * 0.5} ${-10} ${dx} ${dy}`)
    .join(' ');
  return `M${x} ${GROUND} Q ${x + 7} ${GROUND - h / 2} ${tx} ${ty} ${fronds}`;
}

const HOUSES: Array<[number, number, number]> = [
  [60, 130, 64],
  [400, 150, 74],
  [650, 300, 104],
  [710, 180, 150],
  [1210, 140, 70],
  [1390, 160, 82],
];
const SKY_FILL = HOUSES.map(([x, w, h]) => house(x, w, h)).join(' ');
const SKY_STROKES = [
  ...HOUSES.map(([x, w, h]) => eaveCurls(x, w, h)),
  bamboo(270, 150),
  bamboo(1060, 170),
  bamboo(1580, 130),
  palm(560, 170),
  palm(600, 150),
  palm(1160, 186),
  palm(330, 140),
].join(' ');

function Skyline() {
  return (
    <svg
      className="vc-lane-skyline"
      viewBox="0 0 1600 220"
      preserveAspectRatio="xMidYMax slice"
      aria-hidden="true"
      focusable="false"
    >
      <path d={SKY_FILL} fill="#2e110c" />
      <path d={SKY_STROKES} fill="none" stroke="#2e110c" strokeWidth="3.2" strokeLinecap="round" />
      {/* the hall's pearl, catching the last light */}
      <circle cx="800" cy="66" r="5" fill="#f08a48" opacity="0.8" />
    </svg>
  );
}

function Birds() {
  return (
    <svg className="vc-lane-birds" viewBox="0 0 200 60" aria-hidden="true" focusable="false">
      <path
        d="M10 30 q 7 -8 14 0 q 7 -8 14 0 M70 14 q 5 -6 10 0 q 5 -6 10 0 M120 40 q 6 -7 12 0 q 6 -7 12 0 M166 22 q 4 -5 8 0 q 4 -5 8 0"
        fill="none"
        stroke="#2b120c"
        strokeWidth="2.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

// ---- The drying cord ---------------------------------------------------------------------------------

function FanArt({ src }: { src?: string }) {
  const clip = useSvgId('vc-lane-leaf');
  return (
    <svg className="vc-lane-fanart" viewBox="-104 -2 208 108" aria-hidden="true" focusable="false">
      <defs>
        <clipPath id={clip}>
          <path d={FAN.leaf} />
        </clipPath>
      </defs>
      <path
        d={FAN.ribs.join(' ')}
        fill="none"
        stroke="#dcb978"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <g clipPath={`url(#${clip})`}>
        <rect x="-100" y="0" width="200" height="104" fill="#efe0bf" />
        {src && (
          <image
            href={src}
            x="-98"
            y="2"
            width="196"
            height="100"
            preserveAspectRatio="xMidYMid slice"
          />
        )}
        {FAN.pleats.map((d, i) => (
          <path key={i} d={d} fill={i % 2 ? 'rgba(40,12,4,0.2)' : 'rgba(255,246,222,0.16)'} />
        ))}
      </g>
      <path d={FAN.leaf} fill="none" stroke="#f6cf5a" strokeWidth="1.3" opacity="0.9" />
      <path
        d={FAN.guards.join(' ')}
        fill="none"
        stroke="#5a2e16"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <circle cx="0" cy="100" r="4.4" fill="#f6cf5a" stroke="#7a4a1c" strokeWidth="1.2" />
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
          <FanArt src={product.thumbnail?.urls.thumb} />
          <span className="vc-lane-thread" aria-hidden="true" />
          <span className="vc-lane-tag">
            <span className="vc-lane-name">{product.name}</span>
            <span className="vc-lane-price">~{formatThousands(product.referencePrice)} đ</span>
            <span className="vc-lane-house-of">nhà {product.showroom.name}</span>
          </span>
        </span>
      </Link>
    </li>
  );
}

// ---- The lane of houses -----------------------------------------------------------------------------

function House({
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
    <li className="vc-lane-lot">
      <Link
        to={`/showroom/${showroom.slug}`}
        className={cn('vc-lane-house', kin && 'is-kin', dim && 'is-dim')}
        onMouseEnter={() => onPoint(showroom.id)}
        onMouseLeave={() => onPoint(null)}
        onFocus={() => onPoint(showroom.id)}
        onBlur={() => onPoint(null)}
      >
        <span className="vc-lane-house-body" aria-hidden="true">
          <TileRoof className="vc-lane-house-roof" />
          <Lantern lit={showroom.acceptsVisitors} className="vc-lane-house-lamp" />
          <span className="vc-lane-house-wall">
            <span className="vc-lane-house-door">
              <span className="vc-lane-house-room">
                {cover && (
                  <img
                    src={cover.urls.thumb}
                    srcSet={`${cover.urls.thumb} 300w, ${cover.urls.medium} 800w`}
                    sizes="(min-width: 1024px) 180px, 50vw"
                    alt=""
                    loading="lazy"
                    decoding="async"
                    draggable={false}
                  />
                )}
              </span>
              <span className="vc-lane-house-leaf is-left" />
              <span className="vc-lane-house-leaf is-right" />
            </span>
          </span>
          <span className="vc-lane-house-step" />
        </span>
        <span className="vc-lane-house-pool" aria-hidden="true" />
        <span className="vc-lane-house-plaque">{showroom.name}</span>
        <span className="vc-lane-house-meta">
          <span className={cn('vc-lane-house-open', showroom.acceptsVisitors && 'is-open')}>
            {showroom.acceptsVisitors ? 'Mở cổng đón khách' : 'Nhận đơn sỉ, không đón khách'}
          </span>
          {trades.length > 0 && <span>{trades.join(' · ')}</span>}
          {fans > 0 && <span className="vc-lane-house-fans">{fans} quạt mới trên dây</span>}
        </span>
      </Link>
    </li>
  );
}

function RowHead({ title, to, cta }: { title: string; to: string; cta: string }) {
  return (
    <div className="mx-auto w-full max-w-page px-4 sm:px-6">
      <div className="vc-lane-row-head">
        <h3 className="vc-lane-label">{title}</h3>
        <Link to={to} className="vc-lane-sign">
          {cta} <span aria-hidden="true">→</span>
        </Link>
      </div>
    </div>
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
  // A lantern between every second pair of fans, never at the poles.
  const lanterns = Array.from(
    { length: Math.max(0, Math.ceil(products.length / 2) - 1) },
    (_, i) => {
      const t = (2 * (i + 1)) / products.length;
      return { t, drop: cordDrop(t, SAG) };
    },
  );

  return (
    <section className="vc-lane" aria-labelledby="vc-lane-title">
      <div className="vc-lane-sky">
        <span className="vc-lane-sun" aria-hidden="true" />
        <Birds />
        <Skyline />
        <NightSparks mode="fireflies" className="vc-lane-flies" />

        <div className="relative mx-auto w-full max-w-page px-4 pt-16 sm:px-6 sm:pt-24">
          <BrushHeading
            id="vc-lane-title"
            kicker="Làng hôm nay"
            title="Ngõ làng"
            sub="lúc đèn lồng vừa thắp"
          >
            <p className="vc-night-lead">
              Quạt mới ra lò phơi trên dây, dưới là cổng các xưởng tiêu biểu. Trên máy tính, rê
              chuột vào một nhà để thấy quạt của nhà ấy đung đưa trên dây.
            </p>
          </BrushHeading>
        </div>

        <div className="relative mt-10">
          <RowHead title="Sản phẩm mới" to="/san-pham" cta="Cả sân phơi" />
          {loading ? (
            <div
              className="mx-auto flex max-w-page gap-4 overflow-hidden px-4 pb-16 sm:px-6"
              role="status"
            >
              <span className="sr-only">Đang tải sản phẩm mới</span>
              {[0, 1, 2, 3].map((i) => (
                <Skeleton key={i} className="h-44 w-36 shrink-0 rounded-t-full opacity-30" />
              ))}
            </div>
          ) : products.length === 0 ? (
            <div className="mx-auto max-w-page px-4 pb-16 sm:px-6">
              <EmptyState title="Chưa có sản phẩm mới" />
            </div>
          ) : (
            <div className="vc-lane-scroll">
              <div
                className="vc-lane-line"
                style={{ '--vc-lane-n': products.length } as CSSProperties}
              >
                <svg
                  className="vc-lane-cord"
                  viewBox="0 0 1000 80"
                  preserveAspectRatio="none"
                  aria-hidden="true"
                >
                  <path d={`M0 6 Q 500 ${6 + 2 * SAG} 1000 6`} fill="none" />
                </svg>
                {lanterns.map(({ t, drop }) => (
                  <span
                    key={t}
                    className="vc-lane-cord-lamp"
                    style={{ left: `${t * 100}%`, top: `${6 + drop}px` } as CSSProperties}
                  >
                    <Lantern />
                  </span>
                ))}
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
        </div>
      </div>

      <div className="vc-lane-village">
        <RowHead title="Hộ tiêu biểu" to="/showroom" cta="Cả làng" />
        {loading ? (
          <div className="mx-auto flex max-w-page gap-4 overflow-hidden px-4 sm:px-6" role="status">
            <span className="sr-only">Đang tải hộ tiêu biểu</span>
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-64 w-48 shrink-0 opacity-30" />
            ))}
          </div>
        ) : showrooms.length === 0 ? (
          <div className="mx-auto max-w-page px-4 sm:px-6">
            <EmptyState title="Chưa có hộ tiêu biểu" />
          </div>
        ) : (
          <div className="vc-lane-scroll">
            <ul
              className="vc-lane-houses"
              style={{ '--vc-lane-house-count': Math.max(showrooms.length, 4) } as CSSProperties}
            >
              {showrooms.map((showroom) => (
                <House
                  key={showroom.id}
                  showroom={showroom}
                  fans={counts.get(showroom.id) ?? 0}
                  kin={pointed === showroom.id}
                  dim={pointedHasPair && pointed !== showroom.id}
                  onPoint={setPointed}
                />
              ))}
            </ul>
          </div>
        )}
        <div className="vc-lane-street" aria-hidden="true" />
      </div>
    </section>
  );
}
