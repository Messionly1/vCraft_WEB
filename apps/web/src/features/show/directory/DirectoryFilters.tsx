// Bộ lọc danh bạ: danh mục là các chip, công đoạn là một cây tre nằm ngang, mỗi đốt một công đoạn.
// Cả hai là radiogroup thật: phím mũi tên đổi lựa chọn, Home / End nhảy đầu / cuối (WAI-ARIA radio).
import { useRef, type KeyboardEvent } from 'react';
import { cn } from '../../../shared/ui';
import { radioKey } from './directoryLogic';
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

/**
 * Process stages as one bamboo culm lying flat: each internode is a stage, in production order.
 * The chosen internode is lacquered vermilion and the ones before it fade as "already done".
 * The whole culm is the radiogroup ("Tất cả" sits at its root); it scrolls sideways when narrow.
 */
export function StageBamboo({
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
  const checkedIndex = options.findIndex(({ id }) => id === value);
  return (
    <div
      role="radiogroup"
      aria-label="Công đoạn"
      onKeyDown={keys.onKeyDown}
      className="-mx-4 flex items-start gap-3 overflow-x-auto px-4 pb-2 pt-1 sm:mx-0 sm:px-0"
    >
      <button
        ref={keys.ref('')}
        type="button"
        role="radio"
        aria-checked={value === ''}
        tabIndex={value === '' ? 0 : -1}
        onClick={() => onChange('')}
        className={cn(
          'min-h-touch shrink-0 rounded-pill border px-4 text-sm font-semibold transition-colors duration-fast',
          value === ''
            ? 'border-accent bg-accent text-paper-light shadow-card'
            : 'border-paper-edge bg-paper-light text-ink hover:border-brand-light',
        )}
      >
        {ALL.name}
      </button>
      <div className="vc-bamboo flex min-w-max flex-1 lg:min-w-0">
        {options.map((option, index) => {
          const checked = option.id === value;
          return (
            <button
              key={option.id}
              ref={keys.ref(option.id)}
              type="button"
              role="radio"
              aria-checked={checked}
              tabIndex={checked ? 0 : -1}
              onClick={() => onChange(option.id)}
              className={cn(
                'vc-bamboo-seg group flex w-[6.5rem] shrink-0 flex-col items-stretch pt-2 text-center lg:w-auto lg:min-w-0 lg:flex-1 lg:shrink',
                checked && 'is-checked',
                checkedIndex > index && 'is-past',
              )}
            >
              <span aria-hidden="true" className="vc-bamboo-bar">
                {index + 1}
              </span>
              <span
                className={cn(
                  'mt-2 px-1.5 text-xs leading-snug sm:text-sm',
                  checked ? 'font-semibold text-accent-dark' : 'text-ink group-hover:text-brand-dark',
                )}
              >
                {option.name}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
