import { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';

export type JourneyStage = 'sample' | 'request' | 'bid' | 'production' | 'handover' | 'trace';

const STAGES: { id: JourneyStage; label: string }[] = [
  { id: 'sample', label: 'Mẫu quạt' },
  { id: 'request', label: 'Yêu cầu sỉ' },
  { id: 'bid', label: 'Báo giá' },
  { id: 'production', label: 'Sản xuất' },
  { id: 'handover', label: 'Bàn giao' },
  { id: 'trace', label: 'Hộ chiếu QR' },
];

export function WholesaleJourney({
  current,
  links = {},
  note,
}: {
  current: JourneyStage;
  links?: Partial<Record<JourneyStage, string>>;
  note?: string;
}) {
  const listRef = useRef<HTMLOListElement>(null);
  const currentRef = useRef<HTMLLIElement>(null);

  useEffect(() => {
    const list = listRef.current;
    const item = currentRef.current;
    if (!list || !item || list.scrollWidth <= list.clientWidth) return;
    list.scrollLeft = item.offsetLeft - list.offsetLeft - (list.clientWidth - item.clientWidth) / 2;
  }, [current]);

  return (
    <nav
      aria-label="Hành trình mua sỉ"
      className="min-w-0 rounded-card border border-paper-edge bg-paper-light p-3 shadow-card sm:p-4"
    >
      <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-dark">
        Từ mẫu quạt đến tay người nhận
      </p>
      <ol ref={listRef} className="flex gap-2 overflow-x-auto pb-1 text-xs sm:text-sm">
        {STAGES.map(({ id, label }, index) => (
          <li
            ref={id === current ? currentRef : undefined}
            key={id}
            className="flex shrink-0 items-center gap-2"
          >
            {index > 0 && (
              <span aria-hidden="true" className="text-brand-300">
                ◆
              </span>
            )}
            {links[id] && id !== current ? (
              <Link
                to={links[id]}
                className="inline-flex min-h-touch items-center rounded-pill border border-paper-edge px-3 font-medium text-brand-dark hover:border-brand hover:bg-brand-50"
              >
                {label}
              </Link>
            ) : (
              <span
                aria-current={id === current ? 'step' : undefined}
                className={`inline-flex min-h-touch items-center rounded-pill px-3 ${id === current ? 'bg-brand text-paper-light font-semibold' : 'text-ink-muted'}`}
              >
                {label}
              </span>
            )}
          </li>
        ))}
      </ol>
      {note && <p className="mt-2 text-sm text-ink-muted">{note}</p>}
    </nav>
  );
}
