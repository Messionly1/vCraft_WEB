// SCR-19 "Lá đơn vào phường nghề" (đợt UX 41): hồ sơ nghệ nhân đi ba bước như một lá đơn ở làng:
// nộp đơn → làng xét → đóng triện (hoặc trả đơn kèm lý do). Người chờ biết mình đang ở đâu, việc gì có
// thể chuẩn bị trước, và bấm "Xem lại kết quả" thay vì tải lại trang.
import { formatDateTimeVN } from '../../shared/lib/format';
import { Button, cn } from '../../shared/ui';
import type { ProfileStatus } from './api';

type Step = { title: string; detail: string; state: 'done' | 'current' | 'todo' | 'returned' };

export function journeySteps(
  status: ProfileStatus,
  submittedAt: string,
  submissionCount: number,
  reviewedAt?: string,
): Step[] {
  const submitted: Step = {
    title: submissionCount > 1 ? `Nộp lại đơn (lần ${submissionCount})` : 'Nộp đơn',
    detail: formatDateTimeVN(submittedAt),
    state: 'done',
  };
  if (status === 'REJECTED')
    return [
      submitted,
      { title: 'Làng xét đơn', detail: 'Đã xét xong', state: 'done' },
      {
        title: 'Trả đơn để bổ sung',
        detail: reviewedAt ? formatDateTimeVN(reviewedAt) : 'Xem lý do bên dưới',
        state: 'returned',
      },
    ];
  if (status === 'APPROVED')
    return [
      submitted,
      { title: 'Làng xét đơn', detail: 'Đã xét xong', state: 'done' },
      { title: 'Đóng triện', detail: 'Xưởng đã vào phường nghề', state: 'done' },
    ];
  return [
    submitted,
    { title: 'Làng xét đơn', detail: 'Ban quản trị đang xem hồ sơ', state: 'current' },
    { title: 'Đóng triện', detail: 'Mở bàn xưởng và showroom Nháp', state: 'todo' },
  ];
}

const DOT = {
  done: 'border-brand bg-brand text-paper-light',
  current: 'border-accent bg-paper-light text-accent motion-safe:animate-pulse',
  todo: 'border-dashed border-ink-faint bg-paper-light text-ink-muted',
  returned: 'border-accent bg-accent text-paper-light',
} as const;

export function ApplicationJourney({
  status,
  submittedAt,
  submissionCount,
  reviewedAt,
  onCheck,
}: {
  status: ProfileStatus;
  submittedAt: string;
  submissionCount: number;
  reviewedAt?: string;
  onCheck: () => void;
}) {
  const steps = journeySteps(status, submittedAt, submissionCount, reviewedAt);
  return (
    <section
      aria-labelledby="vc-appl-title"
      className="grid gap-5 rounded-card border border-paper-edge bg-paper-light p-5 shadow-card sm:p-6"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h2 id="vc-appl-title" className="font-display text-xl font-bold text-brand-dark">
          Lá đơn vào phường nghề
        </h2>
        {status === 'PENDING' && (
          <Button variant="secondary" onClick={onCheck}>
            Xem lại kết quả
          </Button>
        )}
      </div>
      <ol className="grid gap-4 sm:grid-cols-3 sm:gap-2">
        {steps.map((step, index) => (
          <li
            key={step.title}
            className="relative grid grid-cols-[auto_minmax(0,1fr)] gap-3 sm:grid-cols-1 sm:justify-items-center sm:text-center"
          >
            {index < steps.length - 1 && (
              <span
                aria-hidden="true"
                className={cn(
                  'absolute left-[1.15rem] top-10 h-[calc(100%-1.5rem)] w-0.5 sm:left-[calc(50%+1.6rem)] sm:top-[1.15rem] sm:h-0.5 sm:w-[calc(100%-3.2rem)]',
                  step.state === 'done' ? 'bg-brand' : 'bg-paper-edge',
                )}
              />
            )}
            <span
              aria-hidden="true"
              className={cn(
                'grid h-[2.3rem] w-[2.3rem] place-items-center rounded-full border-2 font-display text-sm font-bold',
                DOT[step.state],
              )}
            >
              {step.state === 'done' ? '✓' : step.state === 'returned' ? '↩' : index + 1}
            </span>
            <div>
              <p className={cn('font-semibold', step.state === 'returned' && 'text-accent')}>
                {step.title}
                <span className="sr-only">
                  {step.state === 'current'
                    ? ' (đang ở bước này)'
                    : step.state === 'todo'
                      ? ' (chưa tới)'
                      : ''}
                </span>
              </p>
              <p className="text-sm text-ink-muted">{step.detail}</p>
            </div>
          </li>
        ))}
      </ol>
      {status === 'PENDING' && (
        <div className="rounded-control bg-cham-soft p-4 text-sm">
          <p className="font-semibold text-cham">Trong lúc chờ, xưởng có thể chuẩn bị sẵn:</p>
          <ul className="mt-1 list-disc pl-5 text-ink">
            <li>Ảnh bìa xưởng và vài ảnh quạt đẹp nhất (ảnh ngang, đủ sáng).</li>
            <li>Câu chuyện làm nghề của gia đình, vài dòng là đủ.</li>
            <li>Giờ mở cửa đón khách và vị trí xưởng để ghim lên bản đồ làng.</li>
          </ul>
          <p className="mt-1 text-ink-muted">
            Khi đơn được đóng triện, các mục này điền vào showroom Nháp là có thể công khai ngay.
          </p>
        </div>
      )}
    </section>
  );
}
