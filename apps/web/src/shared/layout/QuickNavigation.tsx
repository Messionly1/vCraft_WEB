import { useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import type { CurrentUser } from '../api/client';
import { findDestinations, quickDestinations } from './quickDestinations';

export function QuickNavigation({ user }: { user: CurrentUser | null }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(0);
  const trigger = useRef<HTMLButtonElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();
  const destinations = useMemo(() => quickDestinations(user), [user]);
  const results = findDestinations(destinations, query);

  useEffect(() => {
    if (!open) return;
    const frame = requestAnimationFrame(() => {
      const container = list.current;
      const item = container?.children.item(selected);
      if (!(item instanceof HTMLElement) || !container) return;
      const bounds = item.getBoundingClientRect();
      const viewport = container.getBoundingClientRect();
      if (bounds.top < viewport.top) container.scrollTop += bounds.top - viewport.top;
      else if (bounds.bottom > viewport.bottom)
        container.scrollTop += bounds.bottom - viewport.bottom;
    });
    return () => cancelAnimationFrame(frame);
  }, [open, query, selected]);

  useEffect(() => setOpen(false), [location.key]);
  useEffect(() => {
    const element = dialog.current;
    if (!element) return;
    if (open && !element.open) {
      element.showModal();
      input.current?.focus();
    } else if (!open && element.open) element.close();
  }, [open]);
  useEffect(() => {
    function shortcut(event: KeyboardEvent) {
      if (event.key.toLowerCase() !== 'k' || !(event.ctrlKey || event.metaKey) || event.altKey)
        return;
      if (
        event.target instanceof HTMLElement &&
        event.target.closest('input, textarea, select, [contenteditable="true"]')
      )
        return;
      if (document.querySelector('dialog[open]')) return;
      event.preventDefault();
      setQuery('');
      setSelected(0);
      setOpen(true);
    }
    document.addEventListener('keydown', shortcut);
    return () => document.removeEventListener('keydown', shortcut);
  }, []);

  function close() {
    setOpen(false);
    trigger.current?.focus();
  }
  function choose(to: string) {
    setOpen(false);
    navigate(to);
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        onClick={() => {
          setQuery('');
          setSelected(0);
          setOpen(true);
        }}
        className="inline-flex min-h-touch min-w-touch items-center justify-center gap-1 rounded-control border border-paper-edge px-2 text-xs font-semibold text-brand-dark hover:bg-brand-50"
        aria-keyshortcuts="Control+K"
      >
        <span aria-hidden="true" className="text-base leading-none">
          ⌕
        </span>
        {/* The name is the visible words (WCAG 2.5.3); on phones only the icon shows. */}
        <span className="sr-only sm:hidden">Đi nhanh</span>
        <span className="hidden sm:inline">
          Đi nhanh{' '}
          <kbd className="ml-1 rounded border border-paper-edge px-1 font-sans text-[10px]">
            Ctrl K
          </kbd>
        </span>
      </button>
      <dialog
        ref={dialog}
        aria-label="Điều hướng nhanh"
        onCancel={(event) => {
          event.preventDefault();
          close();
        }}
        onClick={(event) => {
          if (event.target === dialog.current) close();
        }}
        className="w-[min(32rem,calc(100vw-2rem))] max-h-[80vh] rounded-card border border-paper-edge bg-paper-light p-0 text-ink shadow-raised backdrop:bg-ink/55"
      >
        <div className="border-b border-paper-edge p-4">
          <p className="mb-2 text-xs font-semibold uppercase tracking-[0.16em] text-brand-dark">
            Mục lục làng quạt
          </p>
          <input
            ref={input}
            type="search"
            value={query}
            onChange={(event) => {
              setQuery(event.target.value);
              setSelected(0);
            }}
            onKeyDown={(event) => {
              if (event.key === 'ArrowDown') {
                event.preventDefault();
                setSelected((value) => Math.min(Math.max(0, results.length - 1), value + 1));
              }
              if (event.key === 'ArrowUp') {
                event.preventDefault();
                setSelected((value) => Math.max(0, value - 1));
              }
              if (event.key === 'Enter' && results[selected]) {
                event.preventDefault();
                choose(results[selected].to);
              }
            }}
            placeholder="Tìm trang hoặc công việc…"
            aria-label="Tìm trang"
            aria-controls="vc-quick-navigation-results"
            aria-activedescendant={
              results[selected] ? `vc-quick-navigation-option-${selected}` : undefined
            }
            className="min-h-touch w-full rounded-control border border-paper-edge bg-paper px-3 text-base"
          />
        </div>
        <div
          ref={list}
          id="vc-quick-navigation-results"
          role="listbox"
          aria-label="Trang phù hợp"
          className="max-h-[55vh] overflow-y-auto p-2"
        >
          {results.length ? (
            results.map((item, index) => (
              <button
                key={item.to}
                id={`vc-quick-navigation-option-${index}`}
                role="option"
                aria-selected={selected === index}
                type="button"
                onMouseEnter={() => setSelected(index)}
                onClick={() => choose(item.to)}
                className={`flex min-h-touch w-full items-center justify-between gap-3 rounded-control px-3 text-left text-sm ${selected === index ? 'bg-brand-100 text-brand-dark' : 'hover:bg-brand-50'}`}
              >
                <span className="font-semibold">{item.label}</span>
                <span className="text-xs text-ink-muted">{item.group}</span>
              </button>
            ))
          ) : (
            <p className="px-3 py-5 text-sm text-ink-muted">Không tìm thấy trang phù hợp.</p>
          )}
        </div>
        <p className="border-t border-paper-edge px-4 py-2 text-xs text-ink-muted">
          ↑ ↓ chọn · Enter mở · Esc đóng
        </p>
      </dialog>
    </>
  );
}
