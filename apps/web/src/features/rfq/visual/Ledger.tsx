// Số liệu bảng làm việc xưởng viết như trang sổ cái: giấy kẻ dòng, lề son, chữ số kiểu viết tay.
import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { cn } from '../../../shared/ui';
import './rfqVisual.css';

export interface LedgerLine {
  label: string;
  value: string;
  to: string;
  seal?: ReactNode;
}

export function Ledger({
  title,
  lines,
  className,
}: {
  title: string;
  lines: LedgerLine[];
  className?: string;
}) {
  return (
    <section
      aria-label={title}
      className={cn('vc-ledger rounded-card border border-paper-edge shadow-card', className)}
    >
      <p className="pl-12 pr-4 pt-3 font-display text-sm font-semibold italic text-ink-muted">
        {title}
      </p>
      <dl className="grid sm:grid-cols-3">
        {lines.map((line) => (
          <div
            key={line.label}
            className="relative grid gap-2 py-4 pl-12 pr-4 focus-within:bg-brand-50/60 hover:bg-brand-50/60"
          >
            <dt className="text-sm text-ink-muted">
              <Link to={line.to} className="after:absolute after:inset-0 hover:text-brand-dark">
                {line.label}
              </Link>
            </dt>
            <dd className="flex items-center gap-3">
              <span className="font-display text-4xl font-semibold italic leading-none text-brand-dark sm:text-5xl">
                {line.value}
              </span>
              {line.seal}
            </dd>
          </div>
        ))}
      </dl>
    </section>
  );
}

export function MatchSeal() {
  return (
    <span className="vc-seal-stamp" title="Hợp với xưởng của bạn">
      Hợp
    </span>
  );
}
