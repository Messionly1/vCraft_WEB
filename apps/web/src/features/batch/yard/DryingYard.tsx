import { useEffect, useState, type CSSProperties } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatCalendarDate, formatThousands } from '../../../shared/lib/format';
import { Card, CardBody, StatusBadge } from '../../../shared/ui';
import { todayInVietnam } from '../BatchForm';
import { STAGE_COUNT, daysInYard, sunAt, vietnamClock } from './yard';
import { YardFan } from './YardFan';
import { useProductPhotos } from './useProductPhotos';
import './yard.css';

// "Sân phơi quạt" (SCR-24): in Chàng Sơn the finished fans are opened out to dry across brick
// yards. Here each batch stands on the yard opened as far as its log has come, so a glance shows
// which batch is behind. Shadows follow the sun at the current Vietnam time; after dark the yard
// is lit by the moon. Every fact of the old card list is still written on the tag under the fan.

function useVietnamMinutes() {
  const [minutes, setMinutes] = useState(() => vietnamClock(new Date()).minutes);
  useEffect(() => {
    const timer = window.setInterval(() => setMinutes(vietnamClock(new Date()).minutes), 60_000);
    return () => window.clearInterval(timer);
  }, []);
  return minutes;
}

const pad = (n: number) => String(n).padStart(2, '0');

export function DryingYard({
  items,
  basePath,
}: {
  items: Schemas['MyBatchListItem'][];
  basePath: string;
}) {
  const minutes = useVietnamMinutes();
  const photos = useProductPhotos();
  const sun = sunAt(minutes);
  const today = todayInVietnam();
  const style = {
    '--sun-skew': `${sun.skew}deg`,
    '--sun-len': sun.length,
    '--sun-x': `${Math.round(8 + sun.arc * 84)}%`,
  } as CSSProperties;
  const clock = `${pad(Math.floor(minutes / 60))}:${pad(minutes % 60)}`;
  return (
    <div className="vc-yard" data-night={sun.day ? undefined : ''} style={style}>
      <p className="vc-yard-legend text-sm">
        <span aria-hidden="true" className="vc-yard-orb" />
        {sun.day ? `Nắng lúc ${clock}` : `Trăng lúc ${clock}`} · Mỗi mốc nhật ký mở một nếp quạt,
        xòe trọn ở {STAGE_COUNT} mốc (bằng số công đoạn mẫu)
      </p>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((batch) => {
          const completed = batch.status === 'COMPLETED';
          const logged = Math.min(batch.milestoneCount, STAGE_COUNT);
          const days = daysInYard(batch.startDate, today);
          const to = `${basePath}/${batch.id}`;
          const photo = photos.get(batch.product.id);
          return (
            <li key={batch.id} className="min-w-0">
              <Card className="vc-yard-card h-full overflow-hidden">
                <Link to={to} tabIndex={-1} aria-hidden="true" className="vc-yard-plot">
                  <span className="vc-yard-shadow">
                    <YardFan
                      id={batch.id}
                      milestoneCount={batch.milestoneCount}
                      completed={completed}
                      shadow
                    />
                  </span>
                  <span className="vc-yard-stake" />
                  <span className="vc-yard-fan">
                    <YardFan
                      id={batch.id}
                      milestoneCount={batch.milestoneCount}
                      completed={completed}
                      photo={photo?.urls.medium}
                    />
                  </span>
                </Link>
                <CardBody className="grid gap-2">
                  <div className="flex flex-wrap items-baseline justify-between gap-2">
                    <h2 className="min-w-0 break-words font-mono font-semibold">
                      <Link to={to} className="rounded-control hover:text-brand hover:underline">
                        {batch.code}
                      </Link>
                    </h2>
                    <StatusBadge kind="batch" status={batch.status} />
                  </div>
                  <p className="flex min-w-0 items-center gap-2 font-medium">
                    {photo && (
                      <img
                        src={photo.urls.thumb}
                        alt=""
                        loading="lazy"
                        decoding="async"
                        className="h-9 w-9 shrink-0 rounded-control border border-paper-edge object-cover"
                      />
                    )}
                    <span className="min-w-0 break-words">{batch.product.name}</span>
                  </p>
                  <div
                    className="vc-yard-meter"
                    role="img"
                    aria-label={
                      completed
                        ? `Đã hoàn thành, ${batch.milestoneCount} mốc`
                        : `${batch.milestoneCount} mốc đã ghi, quạt mở ${logged} trên ${STAGE_COUNT} nếp`
                    }
                  >
                    {Array.from({ length: STAGE_COUNT }, (_, i) => (
                      <span key={i} data-on={completed || i < logged ? '' : undefined} />
                    ))}
                  </div>
                  <div className="text-sm text-ink-muted">
                    <p>
                      {formatThousands(batch.quantity)} chiếc · {batch.milestoneCount} mốc
                    </p>
                    <p>
                      Bắt đầu{' '}
                      <time dateTime={batch.startDate}>{formatCalendarDate(batch.startDate)}</time>
                      {!completed && ` · ngày thứ ${days + 1} trên sân`}
                    </p>
                  </div>
                  <div>
                    <StatusBadge
                      label={batch.isLinkedToAllotment ? 'Đã gắn phần việc' : 'Chưa gắn phần việc'}
                      tone={batch.isLinkedToAllotment ? 'info' : 'neutral'}
                    />
                  </div>
                </CardBody>
              </Card>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
