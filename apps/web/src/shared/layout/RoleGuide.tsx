import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CurrentUser } from '../api/client';
import { Button } from '../ui';
import { guideKey, guideSteps } from './guideContent';

export function RoleGuide({
  user,
  open,
  onClose,
  replayToken,
}: {
  user: CurrentUser | null;
  open: boolean;
  onClose: () => void;
  replayToken: number;
}) {
  const [index, setIndex] = useState(0);
  const root = useRef<HTMLElement>(null);
  const handledReplayToken = useRef(0);
  const key = guideKey(user);
  const steps = guideSteps(user);
  const step = steps[Math.min(index, steps.length - 1)];

  useEffect(() => setIndex(0), [key]);
  useEffect(() => {
    if (!open || replayToken === handledReplayToken.current) return;
    handledReplayToken.current = replayToken;
    setIndex(0);
    root.current?.scrollIntoView({
      behavior: window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth',
      block: 'start',
    });
  }, [open, replayToken]);
  if (!open || !step) return null;

  const last = index + 1 >= steps.length;
  return (
    <section
      ref={root}
      aria-label="Hướng dẫn sử dụng"
      className="mx-auto w-full max-w-page scroll-mt-20 px-4 pt-4 sm:px-6"
    >
      {/* Dải mảnh, không phải thẻ lớn: tiêu đề trang vẫn là thứ đầu tiên người dùng đọc. */}
      <div className="vc-paper relative flex flex-wrap items-center gap-x-4 gap-y-3 rounded-card border border-brand-300 bg-paper-light py-3 pl-3 pr-12 shadow-card sm:flex-nowrap">
        <span
          aria-hidden="true"
          className="grid size-11 shrink-0 -rotate-3 place-items-center rounded-[6px] border-2 border-accent font-display text-sm font-bold leading-none text-accent"
        >
          {index + 1}/{steps.length}
        </span>
        <div className="min-w-0 flex-1 basis-48">
          <p className="text-xs font-semibold uppercase tracking-[0.17em] text-brand-dark">
            Thẻ dẫn đường · bước {index + 1}/{steps.length}
          </p>
          <h2 className="font-display text-lg font-semibold leading-snug">{step.title}</h2>
          <p className="text-sm text-ink-muted">{step.detail}</p>
        </div>
        <div className="flex w-full flex-wrap items-center gap-2 sm:w-auto sm:shrink-0">
          <Link
            to={step.to}
            onClick={onClose}
            className="inline-flex min-h-touch items-center rounded-control bg-brand px-4 text-sm font-semibold text-paper-light hover:bg-brand-dark"
          >
            {step.action}
          </Link>
          <Button variant="secondary" onClick={() => (last ? onClose() : setIndex(index + 1))}>
            {last ? 'Hoàn tất' : 'Bước tiếp'}
          </Button>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Bỏ qua hướng dẫn"
          title="Bỏ qua hướng dẫn"
          className="absolute right-1 top-1 grid min-h-touch min-w-touch place-items-center rounded-control text-xl leading-none text-ink-muted hover:bg-paper-dark hover:text-ink"
        >
          <span aria-hidden="true">×</span>
        </button>
      </div>
    </section>
  );
}
