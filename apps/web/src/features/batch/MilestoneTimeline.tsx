import type { ReactNode } from 'react';
import type { Schemas } from '../../shared/api/client';
import { formatCalendarDate } from '../../shared/lib/format';
import { Card, CardBody, ImageFrame, Skeleton, SkeletonText, cn } from '../../shared/ui';

type Milestone = Schemas['Milestone'];
const timelineClass = 'grid gap-4 border-l border-paper-edge pl-4 sm:pl-6';
const evidenceGrid = 'grid gap-2 sm:grid-cols-2 lg:grid-cols-3';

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
}: {
  milestones: Milestone[];
  actions?: (milestone: Milestone) => ReactNode;
  /** Receives each item element, e.g. to follow scroll progress (QR trace fan). */
  itemRef?: (index: number, element: HTMLLIElement | null) => void;
  /** Milestone currently in focus while scrolling; highlighted. */
  activeIndex?: number;
}) {
  return (
    <ol className={timelineClass}>
      {milestones.map((milestone, index) => (
        <li
          key={milestone.id}
          ref={itemRef && ((element) => itemRef(index, element))}
          className="relative min-w-0"
        >
          <span
            aria-hidden="true"
            className={cn(
              'absolute -left-4 top-6 h-2 w-2 -translate-x-1/2 rounded-pill bg-brand transition-transform duration-base sm:-left-6',
              index === activeIndex && 'scale-150 bg-accent',
            )}
          />
          <Card
            className={cn(
              'transition-shadow duration-base',
              index === activeIndex && 'shadow-raised ring-1 ring-brand-300',
            )}
          >
            <CardBody className="grid gap-3">
              <header>
                <time dateTime={milestone.performedDate} className="text-sm text-ink-muted">
                  {formatCalendarDate(milestone.performedDate)}
                </time>
                <h3 className="break-words text-lg font-semibold">{milestone.stageName}</h3>
              </header>
              <p className="whitespace-pre-wrap break-words">{milestone.description}</p>
              <div className={evidenceGrid}>
                {milestone.images.length === 0 && (
                  <ImageFrame image={null} variant="medium" ratio="1/1" alt={milestone.stageName} />
                )}
                {milestone.images.map((image, index) => {
                  const alt = image.alt || `${milestone.stageName} – ảnh ${index + 1}`;
                  return image.isPrivate ? (
                    <ImageFrame
                      key={image.id}
                      image={image}
                      variant="medium"
                      alt={alt}
                      ratio="1/1"
                    />
                  ) : (
                    <a
                      key={image.id}
                      href={image.urls.large}
                      target="_blank"
                      rel="noreferrer"
                      aria-label={`Xem ảnh lớn: ${alt}`}
                      className="block min-h-touch min-w-touch overflow-hidden rounded-control"
                    >
                      <ImageFrame image={image} variant="medium" ratio="1/1" alt={alt} />
                    </a>
                  );
                })}
              </div>
              {actions && <div className="flex flex-wrap gap-2">{actions(milestone)}</div>}
            </CardBody>
          </Card>
        </li>
      ))}
    </ol>
  );
}
