import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import type { CurrentUser } from '../api/client';
import { accountInitial, accountLinks, ROLE_LABEL } from './accountNavigation';

export function AccountMenu({ user, logout }: { user: CurrentUser; logout: () => Promise<void> }) {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const trigger = useRef<HTMLButtonElement>(null);
  const location = useLocation();

  useEffect(() => setOpen(false), [location.key]);
  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        trigger.current?.focus();
      }
    }
    function onPointer(event: PointerEvent) {
      if (event.target instanceof Node && !root.current?.contains(event.target)) setOpen(false);
    }
    document.addEventListener('keydown', onKey);
    document.addEventListener('pointerdown', onPointer);
    return () => {
      document.removeEventListener('keydown', onKey);
      document.removeEventListener('pointerdown', onPointer);
    };
  }, [open]);

  return (
    <div
      ref={root}
      className="relative"
      onBlur={(event) => {
        if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
      }}
    >
      <button
        ref={trigger}
        type="button"
        aria-label={`Tài khoản ${user.displayName}`}
        aria-expanded={open}
        aria-controls={open ? 'vc-account-menu' : undefined}
        onClick={() => setOpen((value) => !value)}
        className="flex min-h-touch items-center gap-2 rounded-control px-1.5 hover:bg-brand-50"
      >
        {/* The initial is CSS content, not text: the visible text stays the name in aria-label (WCAG 2.5.3). */}
        <span
          aria-hidden="true"
          data-initial={accountInitial(user.displayName)}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-full border border-accent-dark bg-accent font-display font-bold text-paper-light shadow-card before:content-[attr(data-initial)]"
        />
        <span className="hidden max-w-32 truncate text-sm font-semibold md:block">
          {user.displayName}
        </span>
        <span aria-hidden="true" className="text-xs text-ink-muted">
          ▾
        </span>
      </button>
      {open && (
        <div
          id="vc-account-menu"
          className="absolute right-0 top-full z-50 mt-2 w-64 rounded-card border border-paper-edge bg-paper-light p-2 shadow-raised"
        >
          <div className="border-b border-paper-edge px-3 py-2">
            <p className="truncate font-semibold">{user.displayName}</p>
            <p className="text-xs text-ink-muted">{ROLE_LABEL[user.role]}</p>
          </div>
          <nav aria-label="Tài khoản" className="grid py-1">
            {accountLinks(user).map((item) => (
              <Link
                key={item.to}
                to={item.to}
                className="flex min-h-touch items-center rounded-control px-3 text-sm font-medium text-brand-dark hover:bg-brand-50"
              >
                {item.label}
              </Link>
            ))}
          </nav>
          <button
            type="button"
            onClick={() => void logout()}
            className="flex min-h-touch w-full items-center rounded-control border-t border-paper-edge px-3 text-left text-sm font-semibold text-accent hover:bg-accent-50"
          >
            Đăng xuất
          </button>
        </div>
      )}
    </div>
  );
}
