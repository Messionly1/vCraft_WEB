// Bộ lọc danh bạ: danh mục là các chip, công đoạn là một chiếc quạt xòe, mỗi nan một công đoạn.
// Cả hai là radiogroup thật: phím mũi tên đổi lựa chọn, Home / End nhảy đầu / cuối (WAI-ARIA radio).
import { useRef, useState, type KeyboardEvent } from 'react';
import { cn } from '../../../shared/ui';
import { radioKey, ribAngle } from './directoryLogic';
import './directory.css';

interface Option {
  id: string;
  name: string;
}

function useRadioKeys(options: { id: string }[], value: string, onChange: (id: string) => void) {
  const refs = useRef(new Map<string, HTMLButtonElement>());
  function onKeyDown(event: KeyboardEvent) {
    const index = Math.max(0, options.findIndex(({ id }) => id === value));
    const next = radioKey(event.key, index, options.length);
    const target = next === null ? undefined : options[next];
    if (!target) return;
    event.preventDefault();
    onChange(target.id);
    refs.current.get(target.id)?.focus();
  }
  const ref = (id: string) => (element: HTMLButtonElement | null) => {
    if (element) refs.current.set(id, element);
    else refs.current.delete(id);
  };
  return { onKeyDown, ref };
}

const ALL: Option = { id: '', name: 'Tất cả' };

export function CategoryChips({
  options,
  value = '',
  onChange,
}: {
  options: Option[];
  value?: string;
  onChange: (id: string) => void;
}) {
  const all = [ALL, ...options];
  const keys = useRadioKeys(all, value, onChange);
  return (
    <div
      role="radiogroup"
      aria-label="Danh mục"
      className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0"
      onKeyDown={keys.onKeyDown}
    >
      {all.map((option) => {
        const checked = option.id === value;
        return (
          <button
            key={option.id || 'all'}
            ref={keys.ref(option.id)}
            type="button"
            role="radio"
            aria-checked={checked}
            tabIndex={checked ? 0 : -1}
            onClick={() => onChange(option.id)}
            className={cn(
              'min-h-touch shrink-0 rounded-pill border px-4 text-sm font-semibold transition-colors duration-fast',
              checked
                ? 'border-accent bg-accent text-paper-light shadow-card'
                : 'border-paper-edge bg-paper-light text-ink hover:border-brand-light',
            )}
          >
            {option.name}
          </button>
        );
      })}
    </div>
  );
}

const R = 100;
const HUB = 22;

function polar(angle: number, radius: number) {
  const rad = ((angle - 90) * Math.PI) / 180;
  return [radius * Math.cos(rad), radius * Math.sin(rad)] as const;
}

/**
 * Process stages as a half-open fan: one rib per stage, with full-name chips underneath that are the
 * real radiogroup. Hovering / choosing a chip lifts its rib and papers it vermilion; clicking a rib
 * (pointer only, decorative for assistive tech) chooses it too. Below `sm` only the chips show.
 */
export function StageFan({
  options,
  value = '',
  onChange,
}: {
  options: Option[];
  value?: string;
  onChange: (id: string) => void;
}) {
  const all = [ALL, ...options];
  const keys = useRadioKeys(all, value, onChange);
  const [hover, setHover] = useState<string | null>(null);
  const lit = hover ?? value;
  // Ribs are the stages only; "Tất cả" papers the whole fan.
  const half = 70 / Math.max(options.length - 1, 1);
  return (
    <div className="grid items-center gap-3 lg:grid-cols-[14rem_minmax(0,1fr)] lg:gap-6">
      <svg viewBox="-112 -112 224 122" className={cn('vc-stage-fan mx-auto hidden w-full max-w-[14rem] sm:block', lit === '' && 'is-all')} aria-hidden="true">
        {options.map((option, index) => {
          const angle = ribAngle(index, options.length);
          const on = option.id === lit;
          const [x0, y0] = polar(angle - half, R);
          const [x1, y1] = polar(angle + half, R);
          const [i0x, i0y] = polar(angle - half, HUB);
          const [i1x, i1y] = polar(angle + half, HUB);
          const [tx, ty] = polar(angle, R + 6);
          return (
            <g
              key={option.id}
              className={cn('vc-stage-rib', on && 'is-lit', option.id === value && 'is-checked')}
              style={{ ['--angle' as string]: `${angle}deg` }}
              onClick={() => onChange(option.id)}
              onPointerEnter={() => setHover(option.id)}
              onPointerLeave={() => setHover(null)}
            >
              <path
                className="vc-stage-paper"
                d={`M${i0x} ${i0y}L${x0} ${y0}A${R} ${R} 0 0 1 ${x1} ${y1}L${i1x} ${i1y}A${HUB} ${HUB} 0 0 0 ${i0x} ${i0y}Z`}
              />
              <line className="vc-stage-blade" x1="0" y1="0" x2={tx} y2={ty} />
            </g>
          );
        })}
        <circle r="7" className="vc-stage-hub" />
      </svg>
      <div
        role="radiogroup"
        aria-label="Công đoạn"
        onKeyDown={keys.onKeyDown}
        className="-mx-4 flex max-w-full gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 lg:justify-start"
      >
        {all.map((option, index) => {
          const checked = option.id === value;
          return (
            <button
              key={option.id || 'all'}
              ref={keys.ref(option.id)}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(option.id)}
              onPointerEnter={() => setHover(option.id)}
              onPointerLeave={() => setHover(null)}
              onFocus={() => setHover(option.id)}
              onBlur={() => setHover(null)}
              className={cn(
                'inline-flex min-h-touch shrink-0 items-center gap-2 rounded-pill border px-3 text-sm font-semibold transition-colors duration-fast',
                checked
                  ? 'border-accent bg-accent text-paper-light shadow-card'
                  : 'border-paper-edge bg-paper-light text-ink hover:border-brand-light',
              )}
            >
              {index > 0 && (
                <span
                  aria-hidden="true"
                  className={cn(
                    'grid size-5 place-items-center rounded-full text-xs',
                    checked ? 'bg-paper-light text-accent-dark' : 'bg-paper-dark text-ink-muted',
                  )}
                >
                  {index}
                </span>
              )}
              {option.name}
            </button>
          );
        })}
      </div>
    </div>
  );
}
