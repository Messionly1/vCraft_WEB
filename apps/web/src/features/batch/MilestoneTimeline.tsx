import { useEffect, useRef, type ReactNode } from 'react';
import type { Schemas } from '../../shared/api/client';
import { formatCalendarDate } from '../../shared/lib/format';
import { Card, CardBody, ImageFrame, Skeleton, SkeletonText, cn } from '../../shared/ui';

type Milestone = Schemas['Milestone'];
const timelineClass = 'grid gap-4 border-l border-paper-edge pl-4 sm:pl-6';
const evidenceGrid = 'grid gap-2 sm:grid-cols-2 lg:grid-cols-3';
// Workshop view: small proof photos beside the text, so nine milestones fit in a few screens.
const compactGrid = 'grid grid-cols-3 gap-2 sm:w-56 sm:shrink-0 sm:grid-cols-2';

/**
 * Milestones below the fold start lowered and transparent, then rise in once when scrolled to.
 * Hiding is added by JS after paint, so content never waits on it and stays visible without JS
 * or under reduced motion; items already on screen are never hidden.
 */
function useRevealOnScroll(enabled: boolean, count: number) {
  const list = useRef<HTMLOListElement>(null);
  useEffect(() => {
    const root = list.current;
    if (!enabled || !root || typeof IntersectionObserver === 'undefined') return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;
    const items = Array.from(root.querySelectorAll<HTMLElement>(':scope > li'));
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.removeAttribute('data-pending');
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -12% 0px' },
    );
    for (const item of items) {
      if (item.getBoundingClientRect().top < window.innerHeight) continue;
      item.setAttribute('data-pending', '');
      observer.observe(item);
    }
    return () => {
      observer.disconnect();
      for (const item of items) item.removeAttribute('data-pending');
    };
  }, [enabled, count]);
  return list;
}

export function MilestoneTimelineSkeleton() {
  return (
    <div className={timelineClass} aria-hidden="true">
      <Card padded className="grid gap-3">
        <SkeletonText lines={4} />
        <div className={evidenceGrid}>
          <Skeleton className="aspect-square" />
        </div>
      </Card>
    </div>
  );
}

export function MilestoneTimeline({
  milestones,
  actions,
  itemRef,
  activeIndex,
  onOpenPhoto,
  reveal = false,
  decorate,
  compact = false,
}: {
  milestones: Milestone[];
  actions?: (milestone: Milestone) => ReactNode;
  /** Receives each item element, e.g. to follow scroll progress (QR trace fan). */
  itemRef?: (index: number, element: HTMLLIElement | null) => void;
  /** Milestone currently in focus while scrolling; highlighted. */
  activeIndex?: number;
  /** Opens a viewer for a public photo; without it photos link to the large file as before. */
  onOpenPhoto?: (milestoneIndex: number, imageIndex: number) => void;
  /** Milestones rise in as they are scrolled to (public trace page). */
  reveal?: boolean;
  /** Decoration beside each milestone title, e.g. an ink scene on the public trace page. */
  decorate?: (milestone: Milestone) => ReactNode;
  /** Thumbnails beside the text instead of large photos below it (workshop batch page). */
  compact?: boolean;
}) {
  const photoVariant = compact ? 'thumb' : 'medium';
  const list = useRevealOnScroll(reveal, milestones.length);
  return (
    <ol ref={list} className={timelineClass}>
      {milestones.map((milestone, milestoneIndex) => (
        <li
          key={milestone.id}
          id={`moc-${milestone.id}`}
          ref={itemRef && ((element) => itemRef(milestoneIndex, element))}
          className="relative min-w-0 scroll-mt-24 transition duration-700 ease-out data-[pending]:translate-y-8 data-[pending]:opacity-0 motion-reduce:transition-none"
        >
          <span
            aria-hidden="true"
            className={cn(
              'absolute -left-4 top-6 h-2 w-2 -translate-x-1/2 rounded-pill bg-brand transition-transform duration-base sm:-left-6',
              milestoneIndex === activeIndex && 'scale-150 bg-accent',
            )}
          />
          <Card
            className={cn(
              'transition-shadow duration-base',
              milestoneIndex === activeIndex && 'shadow-raised ring-1 ring-brand-300',
            )}
          >
            <CardBody className="grid gap-3">
              <header className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <time dateTime={milestone.performedDate} className="text-sm text-ink-muted">
                    {formatCalendarDate(milestone.performedDate)}
                  </time>
                  <h3 className="break-words text-lg font-semibold">{milestone.stageName}</h3>
                </div>
                {decorate?.(milestone)}
              </header>
              <div
                className={cn(
                  compact ? 'grid gap-3 sm:flex sm:items-start sm:justify-between' : 'contents',
                )}
              >
                <p className="whitespace-pre-wrap break-words">{milestone.description}</p>
                <div className={compact ? compactGrid : evidenceGrid}>
                  {milestone.images.length === 0 && (
                    <ImageFrame
                      image={null}
                      variant={photoVariant}
                      ratio="1/1"
                      alt={milestone.stageName}
                    />
                  )}
                  {milestone.images.map((image, index) => {
                    const alt = image.alt || `${milestone.stageName} – ảnh ${index + 1}`;
                    return image.isPrivate ? (
                      <ImageFrame
                        key={image.id}
                        image={image}
                        variant={photoVariant}
                        alt={alt}
                        ratio="1/1"
                      />
                    ) : onOpenPhoto ? (
                      <button
                        key={image.id}
                        type="button"
                        onClick={() => onOpenPhoto(milestoneIndex, index)}
                        aria-label={`Xem ảnh lớn: ${alt}`}
                        className="group block min-h-touch min-w-touch overflow-hidden rounded-control"
                      >
                        <span className="block transition-transform duration-500 group-hover:scale-105 motion-reduce:transition-none motion-reduce:group-hover:scale-100">
                          <ImageFrame image={image} variant={photoVariant} ratio="1/1" alt={alt} />
                        </span>
                      </button>
                    ) : (
                      <a
                        key={image.id}
                        href={image.urls.large}
                        target="_blank"
                        rel="noreferrer"
                        aria-label={`Xem ảnh lớn: ${alt}`}
                        className="block min-h-touch min-w-touch overflow-hidden rounded-control"
                      >
                        <ImageFrame image={image} variant={photoVariant} ratio="1/1" alt={alt} />
                      </a>
                    );
                  })}
                </div>
              </div>
              {actions && <div className="flex flex-wrap gap-2">{actions(milestone)}</div>}
            </CardBody>
          </Card>
        </li>
      ))}
    </ol>
  );
}
