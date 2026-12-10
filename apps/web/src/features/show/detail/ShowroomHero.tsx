import { useEffect, useState } from 'react';
import type { Schemas } from '../../../shared/api/client';
import { isOpenNow, todayHoursLabel } from '../../../shared/lib/openingHours';
import { mediaName, mediaStyle } from '../../../shared/lib/viewTransition';
import { ImageFrame } from '../../../shared/ui';
import { ShowroomTags } from '../showroomUi';

/** Open/closed by Vietnam time, recomputed every minute (same rule as the map, FR-MAP-03). */
function useOpenNow(showroom: Schemas['ShowroomPublic']) {
  const hasHours = showroom.openingHours.length > 0;
  const [now, setNow] = useState(() => new Date());
  useEffect(() => {
    if (!hasHours) return;
    const timer = window.setInterval(() => setNow(new Date()), 60_000);
    return () => window.clearInterval(timer);
  }, [hasHours]);
  if (!hasHours) return { open: showroom.isOpenNow, today: undefined };
  return {
    open: isOpenNow(showroom.openingHours, now),
    today: todayHoursLabel(showroom.openingHours, now),
  };
}

const chip = 'inline-flex min-h-8 items-center gap-1.5 rounded-pill px-3 text-xs font-semibold';

export function ShowroomHero({ showroom }: { showroom: Schemas['ShowroomPublic'] }) {
  const { open, today } = useOpenNow(showroom);
  return (
    <div className="relative isolate overflow-hidden rounded-card bg-ink">
      <div style={mediaStyle(mediaName('showroom', showroom.slug))}>
        <ImageFrame
          image={showroom.coverImage}
          alt={showroom.name}
          variant="large"
          ratio="16/9"
          priority
          sizes="(min-width: 1152px) 1120px, 100vw"
          className="rounded-card"
        />
      </div>
      {/* From sm up the title sits on the photo; a dark gradient keeps white text ≥ 4,5:1. */}
      <div className="pointer-events-none absolute inset-0 hidden bg-gradient-to-t from-ink/90 via-ink/45 to-transparent sm:block" />
      <div className="relative space-y-3 bg-ink p-4 text-paper-light sm:absolute sm:inset-x-0 sm:bottom-0 sm:bg-transparent sm:p-8">
        <div className="flex flex-wrap gap-2">
          <span
            className={`${chip} ${open ? 'bg-success-soft text-success' : 'bg-paper-dark text-ink'}`}
          >
            <span
              aria-hidden="true"
              className={`h-2 w-2 rounded-pill ${open ? 'animate-pulse bg-success motion-reduce:animate-none' : 'bg-ink-muted'}`}
            />
            {open ? 'Đang mở cửa' : 'Đã đóng cửa'}
            {today && today !== 'Chưa cập nhật' && (
              <span className="font-normal">· Hôm nay {today.replace('Hôm nay ', '')}</span>
            )}
          </span>
          {showroom.acceptsVisitors && (
            <span className={`${chip} bg-paper-light text-brand-dark`}>Nhận khách tham quan</span>
          )}
        </div>
        <h1 className="break-words text-paper-light font-display text-3xl font-bold leading-tight sm:text-5xl [text-shadow:0_2px_12px_rgb(0_0_0/0.35)]">
          {showroom.name}
        </h1>
        <div className="[&_span]:border-paper-light/40 [&_span]:bg-paper-light/90 [&_span]:text-ink">
          <ShowroomTags categories={showroom.categories} stages={showroom.stages} />
        </div>
      </div>
    </div>
  );
}
