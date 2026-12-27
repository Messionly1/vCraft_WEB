import {
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type DragEvent,
} from 'react';
import { Link, useViewTransitionState } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatVnd } from '../../../shared/lib/format';
import { usePrefetch, warm } from '../../../shared/lib/prefetch';
import { sampleFromCard, type Sample } from '../../../shared/lib/sampleBook';
import { mediaName, mediaStyle, type MediaHandoff } from '../../../shared/lib/viewTransition';
import { ImageFrame, buttonClasses, cn } from '../../../shared/ui';
import { useDecorLive } from '../../../shared/ui/themes/useDecorLive';
import { getProduct, productKey } from '../api';
import { knownCutout, loadCutout, type Cutout } from './cutout';
import { SAMPLE_MIME, SampleButton, SampleToggle } from './SampleBook';
import { FAN_CLIP, FRAME_CLIP, LEAF, fanPolygon, leafFrame, leafTop, ribAngles } from './fanShape';
import type { Swatch } from './swatch';
import { useWind } from './wind';
import './fanWall.css';

// "Bức tường quạt" (SCR-04 Danh sách sản phẩm): products hang from bamboo rails like the fan walls of the
// Chàng Sơn workshops. Each photo is cut to a fan; hovering (or, on touch screens, scrolling it to
// the middle) opens it out into the full photo. Fans sway on their strings and swing when the
// pointer passes quickly ("wind"). One list, rails drawn per cell, so re-sorting never remounts.

const path = '/san-pham';

/** Per-product variety from its id, so the wall looks hand-hung but stays the same on reload. */
function variety(id: string) {
  let h = 2166136261;
  for (let i = 0; i < id.length; i += 1) h = Math.imul(h ^ id.charCodeAt(i), 16777619);
  const r = (shift: number) => ((h >>> shift) & 0xff) / 255;
  return {
    drop: 14 + Math.round(r(0) * 22),
    swayDur: 5.5 + r(8) * 3,
    swayDelay: -r(16) * 6,
    tagTilt: (r(24) - 0.5) * 5,
    give: 0.7 + r(4) * 0.6,
  };
}

const W = 150;
const H = W / LEAF.aspect;

/** Bamboo ribs, pleats and rivet drawn over the clipped photo (fade out when the fan opens). */
function FanRibs() {
  const { pivot, radius } = leafFrame();
  const px = pivot.x * W;
  const py = pivot.y * W;
  const r = radius * W;
  const at = (a: number, k: number) =>
    [px + k * r * Math.sin(a), py - k * r * Math.cos(a)] as const;
  const angles = ribAngles();
  const outer = fanPolygon()
    .slice(0, LEAF.outerSteps)
    .map(([x, y]) => `${(x / 100) * W},${(y / 100) * H}`)
    .join(' ');
  return (
    <svg className="vc-leaf-ribs" viewBox={`0 0 ${W} ${H}`} aria-hidden="true">
      {angles.slice(1, -1).map((a, i) => {
        const [x1, y1] = at(a, LEAF.inner);
        const [x2, y2] = at(a, 1);
        return (
          <line
            key={i}
            x1={x1}
            y1={y1}
            x2={x2}
            y2={y2}
            className={i % 2 ? 'is-valley' : 'is-ridge'}
          />
        );
      })}
      {angles.map((a, i) => {
        const [x, y] = at(a, LEAF.inner);
        return <line key={`b${i}`} x1={px} y1={py} x2={x} y2={y} className="is-bamboo" />;
      })}
      <polyline points={outer} className="is-edge" />
      {[angles[0]!, angles[angles.length - 1]!].map((a, i) => {
        const [x, y] = at(a, 1.02);
        return <line key={`g${i}`} x1={px} y1={py} x2={x} y2={y} className="is-guard" />;
      })}
      <circle cx={px} cy={py} r={2.4} className="is-rivet" />
    </svg>
  );
}

export function FanLeaf({
  image,
  alt,
  priority,
  mediaId,
  variant = 'thumb',
}: {
  image?: Schemas['ImageRef'] | null;
  alt: string;
  priority?: boolean;
  /** Product id whose image takes part in the page transition to its detail page. */
  mediaId?: string | false;
  variant?: 'thumb' | 'medium';
}) {
  const { ref, cut } = useCutout(image, priority);
  const media = mediaStyle(mediaId && mediaName('product', mediaId));
  if (cut && image) {
    // One whole fan on a plain background: hang the fan itself, no leaf clip, no painted ribs.
    const { placement: p, mask } = cut;
    const maskUrl = `url("${mask}")`;
    return (
      <div
        ref={ref}
        className="vc-leaf is-cutout"
        style={{ '--tie': `${(p.tie * 100 + 1).toFixed(2)}%` } as CSSProperties}
      >
        <div className="vc-leaf-photo" style={media}>
          <img
            className="vc-leaf-cut"
            src={image.urls[variant === 'medium' ? 'large' : 'medium']}
            alt={image.alt?.trim() || alt}
            width={image.width}
            height={image.height}
            draggable={false}
            decoding="async"
            style={{
              width: `${(p.width * 100).toFixed(3)}cqw`,
              left: `${(p.left * 100).toFixed(3)}cqw`,
              top: `${(p.top * 100).toFixed(3)}cqw`,
              maskImage: maskUrl,
              WebkitMaskImage: maskUrl,
            }}
          />
        </div>
      </div>
    );
  }
  return (
    <div ref={ref} className={cn('vc-leaf', cut === undefined && 'is-reading')}>
      <div className="vc-leaf-photo" style={media}>
        <ImageFrame image={image} alt={alt} variant={variant} ratio="3/2" priority={priority} />
      </div>
      <FanRibs />
    </div>
  );
}

/**
 * Whether the photo is one whole fan on a plain background (then it hangs cut out), read once the
 * leaf is near the viewport. `undefined` while reading: the leaf stays hidden so a cut-out fan never
 * flashes as a fan inside a fan.
 */
function useCutout(image: Schemas['ImageRef'] | null | undefined, eager?: boolean) {
  const url = image && !image.isPrivate ? image.urls.thumb : undefined;
  const ref = useRef<HTMLDivElement>(null);
  const [result, setResult] = useState<{ url: string; cut: Cutout | null }>();
  const cached = url ? knownCutout(url) : null;
  useEffect(() => {
    if (!url || cached !== undefined) return;
    let live = true;
    const read = () =>
      void loadCutout(url, LEAF.aspect).then((cut) => live && setResult({ url, cut }));
    const node = ref.current;
    if (eager || !node || typeof IntersectionObserver === 'undefined') {
      read();
      return () => {
        live = false;
      };
    }
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        observer.disconnect();
        read();
      },
      { rootMargin: '300px' },
    );
    observer.observe(node);
    return () => {
      live = false;
      observer.disconnect();
    };
  }, [url, cached, eager]);
  const cut = !url
    ? null
    : cached !== undefined
      ? cached
      : result?.url === url
        ? result.cut
        : undefined;
  return { ref, cut };
}

function dragSample(event: DragEvent, sample: Sample) {
  event.dataTransfer.setData(SAMPLE_MIME, JSON.stringify(sample));
  event.dataTransfer.effectAllowed = 'copyLink';
  const leaf = (event.currentTarget as HTMLElement).querySelector('.vc-leaf');
  if (leaf) event.dataTransfer.setDragImage(leaf, leaf.clientWidth / 2, leaf.clientHeight / 2);
}

function WallFan({
  product,
  priority,
  swatch,
  register,
  headingLevel: Heading = 'h2',
}: {
  product: Schemas['ProductCard'];
  headingLevel?: 'h2' | 'h3';
  priority: boolean;
  swatch?: Swatch | null;
  register: (element: HTMLElement | null, give?: number) => void;
}) {
  const v = variety(product.id);
  const to = `${path}/${encodeURIComponent(product.id)}`;
  const opening = useViewTransitionState(to);
  const prefetch = usePrefetch(to, () =>
    warm(productKey(product.id), () => getProduct(product.id)),
  );
  const style = {
    '--drop': `${v.drop}px`,
    '--sway-dur': `${v.swayDur.toFixed(2)}s`,
    '--sway-delay': `${v.swayDelay.toFixed(2)}s`,
    '--tag-tilt': `${v.tagTilt.toFixed(2)}deg`,
    '--vt': `vc-wall-${product.id.replace(/[^a-zA-Z0-9_-]/g, '_')}`,
  } as CSSProperties;
  return (
    <li className="vc-wall-item" style={style} data-fan>
      <div className="vc-hang">
        <div className="vc-gust" ref={(element) => register(element, v.give)}>
          <Link
            to={to}
            {...prefetch}
            viewTransition
            state={{ media: product.thumbnail } satisfies MediaHandoff}
            className="vc-wall-link"
            draggable
            onDragStart={(event) => dragSample(event, sampleFromCard(product))}
          >
            <FanLeaf
              image={product.thumbnail}
              alt={product.name}
              priority={priority}
              mediaId={opening && product.id}
            />
            <div className="vc-tag">
              <span className="vc-tag-hole" aria-hidden="true" />
              <Heading
                className="line-clamp-2 text-[0.95rem] font-semibold leading-5"
                title={product.name}
              >
                {product.name}
              </Heading>
              <span className="mt-1 block text-sm leading-5 text-ink-muted">
                <strong className="text-ink">{formatVnd(product.referencePrice)}</strong>
                {swatch && (
                  <span
                    className="vc-tag-swatch"
                    style={{ background: swatch.css }}
                    title="Màu chủ đạo"
                    aria-hidden="true"
                  />
                )}
              </span>
              <span
                className="block truncate pr-8 text-xs leading-5 text-ink-muted"
                title={product.showroom.name}
              >
                {product.showroom.name}
              </span>
            </div>
          </Link>
          <SampleToggle sample={sampleFromCard(product)} className="vc-tag-pin" />
        </div>
      </div>
    </li>
  );
}

/** Fans per rail from the wall's width (≥ 2 even at 360 px, the fans just get smaller). */
export function fansPerRail(width: number) {
  return Math.max(2, Math.min(6, Math.floor(width / 215)));
}

/** Touch screens have no hover: open the fan that is scrolled to the middle band of the screen. */
function useOpenNearCentre(root: React.RefObject<HTMLElement | null>, deps: unknown) {
  useEffect(() => {
    const node = root.current;
    if (!node || !window.matchMedia('(hover: none)').matches) return;
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) entry.target.classList.toggle('is-near', entry.isIntersecting);
      },
      { rootMargin: '-38% 0px -38% 0px' },
    );
    node.querySelectorAll('[data-fan]').forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, [root, deps]);
}

export interface FanWallProps {
  products: Schemas['ProductCard'][];
  swatches?: ReadonlyMap<string, Swatch | null>;
  /** Number of fans above the fold that load their photo at once (LCP). */
  priorityCount?: number;
  className?: string;
  /** Fan titles sit one level under the section title of the page that shows the wall. */
  headingLevel?: 'h2' | 'h3';
  wallRef?: React.RefObject<HTMLDivElement>;
}

export function FanWall({
  products,
  swatches,
  priorityCount = 2,
  className,
  headingLevel,
  wallRef,
}: FanWallProps) {
  const own = useRef<HTMLDivElement>(null);
  const root = wallRef ?? own;
  const [perRail, setPerRail] = useState(() =>
    typeof window === 'undefined' ? 4 : fansPerRail(Math.min(window.innerWidth, 1200) - 48),
  );
  useLayoutEffect(() => {
    const node = root.current;
    if (!node) return;
    const measure = () => setPerRail(fansPerRail(node.clientWidth));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => observer.disconnect();
  }, [root]);
  const register = useWind(root);
  // Idle sway only once the page has loaded, while the wall is on screen, for a while (CSS).
  const decor = useDecorLive<HTMLUListElement>();
  useOpenNearCentre(root, products);
  const style = {
    '--fan-clip': FAN_CLIP,
    '--frame-clip': FRAME_CLIP,
    '--tie': `${(leafTop() * LEAF.aspect).toFixed(2)}%`,
    '--per-rail': perRail,
  } as CSSProperties;
  return (
    <div ref={root} className={cn('vc-wall', className)} style={style}>
      <ul ref={decor} className="vc-wall-list">
        {products.map((product, index) => (
          <WallFan
            key={product.id}
            product={product}
            priority={index < priorityCount}
            swatch={swatches?.get(product.id)}
            register={register}
            headingLevel={headingLevel}
          />
        ))}
      </ul>
    </div>
  );
}

/** The newest fan, hung large at the top of the first page ("Mới treo lên sạp"). */
export function FeaturedFan({ product }: { product: Schemas['ProductCard'] }) {
  const to = `${path}/${encodeURIComponent(product.id)}`;
  const opening = useViewTransitionState(to);
  const prefetch = usePrefetch(to, () =>
    warm(productKey(product.id), () => getProduct(product.id)),
  );
  const decor = useDecorLive<HTMLElement>();
  const style = {
    '--fan-clip': FAN_CLIP,
    '--frame-clip': FRAME_CLIP,
    '--tie': `${(leafTop() * LEAF.aspect).toFixed(2)}%`,
    '--sway-dur': '7s',
    '--sway-delay': '0s',
  } as CSSProperties;
  return (
    <section ref={decor} className="vc-feature" style={style} aria-labelledby="vc-feature-title">
      <div className="vc-wall-item" data-fan>
        <div className="vc-hang">
          <Link
            to={to}
            {...prefetch}
            viewTransition
            state={{ media: product.thumbnail } satisfies MediaHandoff}
            className="vc-wall-link"
            draggable
            onDragStart={(event) => dragSample(event, sampleFromCard(product))}
            tabIndex={-1}
            aria-hidden="true"
          >
            <FanLeaf
              image={product.thumbnail}
              alt={product.name}
              priority
              variant="medium"
              mediaId={opening && product.id}
            />
          </Link>
        </div>
      </div>
      <div className="grid min-w-0 gap-3">
        <p className="text-sm font-semibold uppercase tracking-wider text-accent">
          Mới treo lên sạp
        </p>
        <h2
          id="vc-feature-title"
          className="break-words font-display text-3xl font-semibold leading-tight sm:text-4xl"
        >
          {product.name}
        </h2>
        <p className="text-ink-muted">
          {[product.category?.name, product.showroom.name].filter(Boolean).join(' · ')}
        </p>
        <p className="text-lg">
          Giá tham khảo <strong>{formatVnd(product.referencePrice)}</strong>
        </p>
        <div className="flex flex-wrap items-center gap-2">
          <Link
            to={to}
            {...prefetch}
            viewTransition
            state={{ media: product.thumbnail } satisfies MediaHandoff}
            className={buttonClasses()}
          >
            Xem chi tiết
          </Link>
          <SampleButton sample={sampleFromCard(product)} />
        </div>
        <p className="text-sm text-ink-muted">
          Rê chuột qua quạt để mở. Kéo quạt thả vào sổ mẫu ở góc màn hình để gom mẫu, so sánh và hỏi
          giá một lần.
        </p>
      </div>
    </section>
  );
}

/** Colour strip above the wall once it is sorted by colour: the palette of the stall today. */
export function WallPalette({ colours }: { colours: string[] }) {
  if (colours.length === 0) return null;
  return (
    <div className="vc-palette" aria-hidden="true">
      {colours.map((colour, i) => (
        <span key={i} style={{ background: colour }} />
      ))}
    </div>
  );
}
