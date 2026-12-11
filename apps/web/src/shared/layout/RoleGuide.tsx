import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { CurrentUser } from '../api/client';
import { Button, Card } from '../ui';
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

  return (
    <section
      ref={root}
      aria-label="Hướng dẫn sử dụng"
      className="mx-auto w-full max-w-page scroll-mt-20 px-4 pt-4 sm:px-6"
    >
      <Card padded className="border-brand-300 bg-paper-light">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.17em] text-brand-dark">
              Thẻ dẫn đường · {index + 1}/{steps.length}
            </p>
            <h2 className="mt-1 font-display text-xl font-semibold">{step.title}</h2>
            <p className="mt-1 max-w-xl text-sm text-ink-muted">{step.detail}</p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-touch rounded-control px-3 text-sm font-semibold text-ink-muted hover:bg-paper-dark"
          >
            Bỏ qua
          </button>
        </div>
        <div className="mt-4 flex flex-wrap items-center gap-2">
          <Link
            to={step.to}
            onClick={onClose}
            className="inline-flex min-h-touch items-center rounded-control bg-brand px-4 text-sm font-semibold text-paper-light hover:bg-brand-dark"
          >
            {step.action}
          </Link>
          <Button
            variant="secondary"
            onClick={() => (index + 1 < steps.length ? setIndex(index + 1) : onClose())}
          >
            {index + 1 < steps.length ? 'Bước tiếp' : 'Hoàn tất'}
          </Button>
        </div>
      </Card>
    </section>
  );
}
