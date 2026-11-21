import { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
import { getUnreadNotificationCount, inboxChanges } from './api';
import { badgeLabel } from './notification';
import { NotificationList } from './NotificationList';

function useUnreadCount(locationKey: string) {
  const [count, setCount] = useState(0);
  useEffect(() => {
    let request: AbortController | undefined;
    let interval: number | undefined;
    function refresh() {
      if (document.visibilityState !== 'visible') return;
      request?.abort();
      const controller = new AbortController();
      request = controller;
      getUnreadNotificationCount(controller.signal)
        .then((result) => {
          if (!controller.signal.aborted) setCount(result.count);
        })
        .catch(() => {
          // Keep the last count until the next refresh succeeds.
        });
    }
    function stop() {
      window.clearInterval(interval);
      request?.abort();
    }
    function updatePolling() {
      stop();
      if (document.visibilityState === 'visible') {
        refresh();
        interval = window.setInterval(refresh, 30_000);
      }
    }
    updatePolling();
    document.addEventListener('visibilitychange', updatePolling);
    inboxChanges.addEventListener('change', refresh);
    return () => {
      stop();
      document.removeEventListener('visibilitychange', updatePolling);
      inboxChanges.removeEventListener('change', refresh);
    };
  }, [locationKey]);
  return count;
}

export function NotificationBell() {
  const { key } = useLocation();
  const count = useUnreadCount(key);
  const label = badgeLabel(count);
  const [open, setOpen] = useState(false);
  const container = useRef<HTMLDivElement>(null);
  const button = useRef<HTMLButtonElement>(null);

  useEffect(() => setOpen(false), [key]);
  useEffect(() => {
    if (!open) return;
    function onKeyDown(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setOpen(false);
        button.current?.focus();
      }
    }
    function onPointerDown(event: PointerEvent) {
      if (event.target instanceof Node && !container.current?.contains(event.target))
        setOpen(false);
    }
    document.addEventListener('keydown', onKeyDown);
    document.addEventListener('pointerdown', onPointerDown);
    return () => {
      document.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('pointerdown', onPointerDown);
    };
  }, [open]);

  return (
    <div ref={container} className="sm:relative">
      <button
        ref={button}
        type="button"
        aria-label={`Thông báo, ${count} chưa đọc`}
        aria-expanded={open}
        aria-controls={open ? 'notification-dropdown' : undefined}
        onClick={() => setOpen((value) => !value)}
        className="relative flex h-10 w-10 items-center justify-center rounded-full text-brand-dark hover:bg-paper-dark"
      >
        <svg
          aria-hidden="true"
          width="24"
          height="24"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          strokeLinejoin="round"
        >
          <path d="M18 9a6 6 0 0 0-12 0c0 5-1.5 7-2.5 8h17C19.5 16 18 14 18 9ZM10 20a2.3 2.3 0 0 0 4 0" />
        </svg>
        {label && (
          <span
            aria-hidden="true"
            className="absolute right-0 top-0 rounded-full bg-accent px-1 text-xs font-semibold text-paper"
          >
            {label}
          </span>
        )}
      </button>
      {open && (
        <section
          id="notification-dropdown"
          aria-label="Thông báo mới nhất"
          className="absolute inset-x-3 z-50 mt-2 rounded-md border border-paper-dark bg-paper shadow-lg sm:inset-x-auto sm:right-0 sm:w-80"
        >
          <h2 className="border-b border-paper-dark px-3 py-2 font-semibold">Thông báo mới nhất</h2>
          <div className="max-h-[50vh] overflow-y-auto">
            <NotificationList preview />
          </div>
          <Link
            to="/thong-bao"
            onClick={() => setOpen(false)}
            className="block border-t border-paper-dark p-3 font-semibold text-brand-dark hover:underline"
          >
            Xem tất cả
          </Link>
        </section>
      )}
    </div>
  );
}
