import type { Schemas } from '../../../shared/api/client';
import { formatCalendarDate } from '../../../shared/lib/format';
import type { LightboxItem } from '../../../shared/ui';

type Milestone = Pick<Schemas['Milestone'], 'stageName' | 'performedDate' | 'images'>;

export interface TraceSummary {
  stages: number;
  photos: number;
  /** Earliest and latest `performedDate` (YYYY-MM-DD), whatever order the log is in. */
  from?: string;
  to?: string;
}

/** Facts for the strip above the production log of SCR-06. */
export function traceSummary(milestones: readonly Milestone[]): TraceSummary {
  const dates = milestones.map(({ performedDate }) => performedDate).sort();
  return {
    stages: milestones.length,
    photos: milestones.reduce((sum, { images }) => sum + images.length, 0),
    from: dates[0],
    to: dates[dates.length - 1],
  };
}

/** "dd/mm/yyyy" or "dd/mm/yyyy – dd/mm/yyyy" for the summary strip. */
export function dateRangeLabel({ from, to }: Pick<TraceSummary, 'from' | 'to'>) {
  if (!from || !to) return '';
  return from === to
    ? formatCalendarDate(from)
    : `${formatCalendarDate(from)} – ${formatCalendarDate(to)}`;
}

/**
 * Every photo of the batch in log order, for one lightbox, plus where each milestone's photos start
 * in that list (`starts[milestoneIndex] + imageIndex` is the lightbox index).
 */
export function tracePhotos(milestones: readonly Milestone[]) {
  const items: LightboxItem[] = [];
  const starts: number[] = [];
  for (const milestone of milestones) {
    starts.push(items.length);
    milestone.images.forEach((image, index) => {
      items.push({
        image,
        alt: image.alt || `${milestone.stageName} – ảnh ${index + 1}`,
        caption: `${milestone.stageName} · ${formatCalendarDate(milestone.performedDate)}`,
      });
    });
  }
  return { items, starts };
}
