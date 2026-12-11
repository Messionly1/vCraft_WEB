// Mảnh ghép của trang tin kiểu báo làng: măng-sét tranh Đông Hồ, bài đinh, thẻ tin, quạt tiến độ đọc, ảnh dán sổ tay.
import { useEffect, useRef, useState, type RefObject } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatDateTimeVN } from '../../../shared/lib/format';
import { cn, ImageFrame, Lightbox, Skeleton, SkeletonText } from '../../../shared/ui';
import { HeroChip, ThemedHero } from '../../../shared/ui/themes/ThemedHero';
import { types } from '../api';
import { excerptText, issueDate } from './newsText';
import './news.css';

type Item = Schemas['NewsListItem'];

const day = (iso: string) => formatDateTimeVN(iso).slice(0, 10);

/** Măng-sét của trang tin: dải tranh Đông Hồ (05-ui-spec §2.4), ngày ra số in trên một chip. */
export function Masthead() {
  return (
    <ThemedHero
      theme="dongho"
      compact
      kicker="Bản tin cộng đồng làng nghề"
      title="Tin làng"
      tagline="Chuyện nghề, chuyện làng, chuyện phiên chợ"
      stamp="Chàng Sơn"
    >
      <HeroChip>Số ra ngày {issueDate()}</HeroChip>
      <HeroChip>Thạch Thất, Hà Nội</HeroChip>
    </ThemedHero>
  );
}

function Kicker({ item }: { item: Item }) {
  return (
    <p className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wider text-accent-dark">
      {item.isPinned && (
        <span className="rounded-pill bg-accent px-2 py-0.5 text-paper-light">Tin ghim</span>
      )}
      <span>{types[item.type]}</span>
      <span className="font-normal normal-case tracking-normal text-ink-muted">
        · {day(item.publishedAt)}
      </span>
    </p>
  );
}

function ReadSeal() {
  return (
    <span className="vc-read-seal" aria-label="Đã đọc">
      Đã
      <br />
      đọc
    </span>
  );
}

export function LeadStory({ item, read }: { item: Item; read: boolean }) {
  return (
    <article className="group relative grid gap-4 lg:grid-cols-[3fr_2fr] lg:items-center lg:gap-8">
      <div className="relative overflow-hidden rounded-card">
        {read && <ReadSeal />}
        <ImageFrame
          image={item.coverImage}
          alt={item.title}
          variant="medium"
          ratio="3/2"
          priority
        />
      </div>
      <div className="grid gap-3">
        <Kicker item={item} />
        <h2 className="font-display text-3xl font-bold leading-tight text-ink sm:text-4xl">
          <Link
            to={'/tin-tuc/' + item.id}
            className="after:absolute after:inset-0 group-hover:text-brand-dark"
          >
            {item.title}
          </Link>
        </h2>
        <p className="vc-dropcap break-words text-lg leading-relaxed text-ink-muted">
          {excerptText(item.excerpt)}
        </p>
        <span
          aria-hidden="true"
          className="text-sm font-semibold text-brand-dark group-hover:underline"
        >
          Đọc tiếp →
        </span>
      </div>
    </article>
  );
}

export function StoryCard({
  item,
  read,
  headingLevel: Heading = 'h2',
  className,
}: {
  item: Item;
  read: boolean;
  headingLevel?: 'h2' | 'h3';
  className?: string;
}) {
  return (
    <article
      className={cn('group relative grid content-start gap-3 border-t border-ink pt-4', className)}
    >
      <div className="relative overflow-hidden rounded-control">
        {read && <ReadSeal />}
        <ImageFrame
          image={item.coverImage}
          alt={item.title}
          variant="thumb"
          ratio="3/2"
          className="transition-transform duration-500 motion-safe:group-hover:scale-[1.03]"
        />
      </div>
      <Kicker item={item} />
      <Heading className="font-display text-xl font-semibold leading-snug text-ink">
        <Link
          to={'/tin-tuc/' + item.id}
          className="after:absolute after:inset-0 group-hover:text-brand-dark"
        >
          {item.title}
        </Link>
      </Heading>
      <p className="line-clamp-3 break-words text-sm leading-relaxed text-ink-muted">
        {excerptText(item.excerpt)}
      </p>
    </article>
  );
}

export function NewsListSkeleton({ front }: { front: boolean }) {
  return (
    <div role="status" aria-label="Đang tải tin tức" className="grid gap-8">
      {front && (
        <div className="grid gap-4 lg:grid-cols-[3fr_2fr] lg:items-center lg:gap-8">
          <Skeleton className="aspect-[3/2] w-full rounded-card" />
          <div className="grid gap-3">
            <Skeleton className="h-4 w-40" />
            <Skeleton className="h-10 w-full" />
            <SkeletonText lines={3} />
          </div>
        </div>
      )}
      <div className="grid gap-x-6 gap-y-8 sm:grid-cols-2 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, index) => (
          <div key={index} className="grid gap-3 border-t border-paper-edge pt-4">
            <Skeleton className="aspect-[3/2] w-full" />
            <Skeleton className="h-4 w-32" />
            <Skeleton className="h-6 w-4/5" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Scroll progress through `target` (0…1), rAF-throttled. */
function useReadProgress(target: RefObject<HTMLElement | null>) {
  const [progress, setProgress] = useState(0);
  useEffect(() => {
    let frame = 0;
    const measure = () => {
      frame = 0;
      const element = target.current;
      if (!element) return;
      const rect = element.getBoundingClientRect();
      const total = rect.height - window.innerHeight * 0.6;
      const read = -rect.top + window.innerHeight * 0.4;
      setProgress(total <= 0 ? 1 : Math.min(1, Math.max(0, read / total)));
    };
    const schedule = () => {
      if (!frame) frame = requestAnimationFrame(measure);
    };
    measure();
    window.addEventListener('scroll', schedule, { passive: true });
    window.addEventListener('resize', schedule);
    return () => {
      window.removeEventListener('scroll', schedule);
      window.removeEventListener('resize', schedule);
      if (frame) cancelAnimationFrame(frame);
    };
  }, [target]);
  return progress;
}

const RIBS = 9;

/** A small fan in the corner opens rib by rib as the article is read; a seal stamps it at the end. */
export function ReadingFan({
  target,
  onDone,
}: {
  target: RefObject<HTMLElement | null>;
  onDone: () => void;
}) {
  const progress = useReadProgress(target);
  const done = progress >= 0.98;
  const doneRef = useRef(false);
  useEffect(() => {
    if (done && !doneRef.current) {
      doneRef.current = true;
      onDone();
    }
  }, [done, onDone]);
  const open = 0.08 + progress * 0.92; // keep a sliver visible so it reads as a fan
  return (
    <svg
      viewBox="0 0 64 48"
      className={cn('vc-read-fan', done && 'is-done')}
      aria-hidden="true"
      focusable="false"
    >
      {Array.from({ length: RIBS }, (_, index) => {
        const angle = (index / (RIBS - 1) - 0.5) * 150 * open;
        return (
          <g key={index} className="rib" style={{ transform: `rotate(${angle}deg)` }}>
            <path
              d="M32 44L28.6 8A3.4 3.4 0 0 1 35.4 8Z"
              fill={index % 2 ? '#F2E6CF' : '#E4CBA0'}
              stroke="#A8733A"
              strokeWidth="0.6"
            />
          </g>
        );
      })}
      <circle cx="32" cy="44" r="2.6" fill="#3A2412" stroke="#D3AC72" strokeWidth="1" />
      <g className="vc-read-fan-seal">
        <rect
          x="38"
          y="6"
          width="17"
          height="17"
          rx="2"
          fill="#FCF9F2"
          stroke="#B3261E"
          strokeWidth="1.6"
          transform="rotate(-10 46 14)"
        />
        <text
          x="46.5"
          y="13"
          textAnchor="middle"
          fontSize="5.2"
          fontWeight="700"
          fill="#8C1C16"
          fontFamily="Lora, serif"
          transform="rotate(-10 46 14)"
        >
          <tspan x="46.5">Đã</tspan>
          <tspan x="46.5" dy="5.6">
            đọc
          </tspan>
        </text>
      </g>
    </svg>
  );
}

/** Article photos pasted into a notebook; click opens the shared lightbox. */
export function ScrapbookPhotos({
  images,
  title,
}: {
  images: Schemas['ImageRef'][];
  title: string;
}) {
  const [index, setIndex] = useState<number | null>(null);
  if (images.length === 0) return null;
  const items = images.map((image, i) => ({ image, alt: image.alt || `${title}, ảnh ${i + 1}` }));
  return (
    <>
      <ul className="grid gap-8 py-2 sm:grid-cols-2">
        {items.map((item, i) => (
          <li
            key={item.image.id}
            className={cn(images.length % 2 === 1 && i === 0 && 'sm:col-span-2')}
          >
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="vc-scrap block w-full cursor-zoom-in text-left"
              style={{ ['--tilt' as string]: `${i % 2 ? 1.2 : -1.2}deg` }}
              aria-label={`Xem ảnh lớn ${i + 1}: ${item.alt}`}
            >
              <ImageFrame image={item.image} alt={item.alt} variant="medium" ratio="auto" />
            </button>
          </li>
        ))}
      </ul>
      <Lightbox
        items={items}
        index={index}
        onIndexChange={setIndex}
        label={`Ảnh trong bài “${title}”`}
      />
    </>
  );
}

export function RelatedStories({ items, read }: { items: Item[]; read: Set<string> }) {
  if (items.length === 0) return null;
  return (
    <section
      aria-labelledby="related-heading"
      className="grid gap-4 border-t-4 border-double border-ink pt-6"
    >
      <h2 id="related-heading" className="font-display text-2xl font-bold text-ink">
        Tin cùng chuyên mục
      </h2>
      <div className="grid gap-x-6 gap-y-8 sm:grid-cols-3">
        {items.map((item) => (
          <StoryCard key={item.id} item={item} read={read.has(item.id)} headingLevel="h3" />
        ))}
      </div>
    </section>
  );
}
