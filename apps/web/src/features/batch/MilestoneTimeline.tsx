import type { ReactNode } from 'react';
import type { Schemas } from '../../shared/api/client';
import { formatCalendarDate } from '../../shared/lib/format';
import { Card, CardBody, ImageFrame } from '../../shared/ui';

type Milestone = Schemas['Milestone'];

export function MilestoneTimeline({
  milestones,
  actions,
}: {
  milestones: Milestone[];
  actions?: (milestone: Milestone) => ReactNode;
}) {
  return (
    <ol className="grid gap-4 border-l border-paper-edge pl-4 sm:pl-6">
      {milestones.map((milestone) => (
        <li key={milestone.id} className="relative min-w-0">
          <span
            aria-hidden="true"
            className="absolute -left-[1.3rem] top-6 h-2 w-2 rounded-full bg-brand sm:-left-[1.8rem]"
          />
          <Card>
            <CardBody className="grid gap-3">
              <header>
                <time dateTime={milestone.performedDate} className="text-sm text-ink-muted">
                  {formatCalendarDate(milestone.performedDate)}
                </time>
                <h3 className="break-words text-lg font-semibold">{milestone.stageName}</h3>
              </header>
              <p className="whitespace-pre-wrap break-words">{milestone.description}</p>
              {milestone.images.length > 0 && (
                <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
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
                        className="block min-w-0 overflow-hidden rounded-control"
                      >
                        <ImageFrame image={image} variant="medium" ratio="1/1" alt={alt} />
                      </a>
                    );
                  })}
                </div>
              )}
              {actions && <div className="flex flex-wrap gap-2">{actions(milestone)}</div>}
            </CardBody>
          </Card>
        </li>
      ))}
    </ol>
  );
}
