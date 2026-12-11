import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatCalendarDate } from '../../../shared/lib/format';
import { ImageFrame, cn } from '../../../shared/ui';
import { buildTally } from './tally';
import './tally.css';

// "Thẻ tre khắc vạch" (SCR-25): a bamboo tally over the production log. Each of the 9 template
// stages is a notch; a logged stage is carved and links down to its milestone. Stages skipped in
// the middle are called out, because the public QR page (SCR-06) shows exactly this log.

export function BambooTally({
  stages,
  milestones,
  addPath,
}: {
  stages: Schemas['ProcessStage'][];
  milestones: Schemas['Milestone'][];
  /** Path of the "add milestone" form while the batch is in production; omitted when locked. */
  addPath?: string;
}) {
  const { notches, gaps, gapFrom, next } = buildTally(stages, milestones);
  const carved = notches.filter(({ milestones }) => milestones.length).length;
  const addTo = (stageId: string) => `${addPath}?congDoan=${encodeURIComponent(stageId)}`;
  return (
    <div className="grid gap-3">
      <div
        className="vc-tally"
        role="group"
        aria-label={`Thẻ tre: ${carved} trên ${notches.length} công đoạn đã ghi`}
      >
        <ol className="vc-tally-row">
          {notches.map((notch, index) => {
            const first = notch.milestones[0];
            const cover = first?.images.find((image) => !image.isPrivate) ?? first?.images[0];
            const isNext = !first && notch.stage && notch.stage.id === next?.id;
            return (
              <li
                key={notch.key}
                className={cn(
                  'vc-notch',
                  first && 'is-carved',
                  isNext && 'is-next',
                  !notch.stage && 'is-own',
                )}
              >
                <span className="vc-notch-cut" aria-hidden="true" />
                <span className="vc-notch-no" aria-hidden="true">
                  {notch.stage ? index + 1 : '+'}
                </span>
                {first ? (
                  <a href={`#moc-${first.id}`} className="vc-notch-body">
                    {cover && (
                      <span className="vc-notch-photo">
                        <ImageFrame image={cover} variant="thumb" ratio="1/1" alt="" />
                      </span>
                    )}
                    <span className="vc-notch-name">{notch.name}</span>
                    <time dateTime={first.performedDate} className="vc-notch-date">
                      {formatCalendarDate(first.performedDate)}
                      {notch.milestones.length > 1 && ` · ${notch.milestones.length} mốc`}
                    </time>
                  </a>
                ) : (
                  <span className="vc-notch-body">
                    <span className="vc-notch-name">{notch.name}</span>
                    {addPath && notch.stage ? (
                      <Link to={addTo(notch.stage.id)} className="vc-notch-add">
                        {isNext ? 'Ghi tiếp' : 'Ghi'}
                        <span className="sr-only"> công đoạn {notch.name}</span>
                      </Link>
                    ) : (
                      <span className="vc-notch-date">Chưa ghi</span>
                    )}
                  </span>
                )}
              </li>
            );
          })}
        </ol>
      </div>
      {addPath && gaps.length > 0 && (
        <p className="vc-tally-gap text-sm" role="note">
          <strong>Nhật ký đang bỏ trống giữa chừng:</strong>{' '}
          {gapFrom ? `sau “${gapFrom.name}” còn thiếu ` : 'còn thiếu '}
          {gaps.map(({ name }) => `“${name}”`).join(', ')}. Người mua quét QR sẽ thấy nhật ký nhảy
          bước. Bấm “Ghi” trên vạch tương ứng để bổ sung.
        </p>
      )}
    </div>
  );
}
