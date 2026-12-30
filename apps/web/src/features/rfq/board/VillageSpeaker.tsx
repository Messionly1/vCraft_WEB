import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { cn } from '../../../shared/ui';
import { listQuoteRequests } from '../api';
import {
  changeAnnouncements,
  initialAnnouncements,
  mergeAnnouncements,
  type Announcement,
} from './boardLogic';

// "Loa làng" (SCR-10): a loudspeaker on a pole reads out what happens on the board: new notices,
// notices closing soon, new sealed bids (counts only, never a price or a workshop). It polls the
// open requests in the background (AJAX, no reload) every 30 s while the tab is visible.

const POLL_MS = 30_000;
const MUTE_KEY = 'vcraft:loa-lang';

function readMuted() {
  try {
    return localStorage.getItem(MUTE_KEY) === 'off';
  } catch {
    return false;
  }
}

function Speaker({ calling }: { calling: boolean }) {
  return (
    <svg
      viewBox="0 0 48 48"
      className={cn('vc-speaker', calling && 'is-calling')}
      aria-hidden="true"
    >
      <rect x="22" y="22" width="3" height="26" rx="1" fill="#6e4622" />
      <path d="M8 10 L24 16 L24 26 L8 32 Z" fill="#9c8e7d" />
      <path d="M8 10 L24 16 L24 26 L8 32 Z" fill="url(#vc-horn)" />
      <rect x="23" y="15" width="6" height="12" rx="1.5" fill="#523419" />
      <defs>
        <linearGradient id="vc-horn" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#e4e0d6" />
          <stop offset="1" stopColor="#8f8a80" />
        </linearGradient>
      </defs>
      <g
        className="vc-speaker-waves"
        fill="none"
        stroke="#b3261e"
        strokeWidth="2"
        strokeLinecap="round"
      >
        <path d="M5 16 Q2 21 5 26" />
        <path d="M2 12 Q-3 21 2 30" />
      </g>
    </svg>
  );
}

type Summary = Schemas['QuoteRequestSummary'];

export function VillageSpeaker({
  initialItems,
  waitForInitialItems,
}: {
  initialItems?: Summary[];
  waitForInitialItems: boolean;
}) {
  const [messages, setMessages] = useState<Announcement[]>();
  const [muted, setMuted] = useState(readMuted);
  const [calling, setCalling] = useState(false);
  const [spoken, setSpoken] = useState('');
  const last = useRef<Summary[] | null>(null);
  const callTimer = useRef<number>();
  const pollNow = useRef<() => void>();
  const startingMessages = useMemo(
    () => initialItems && mergeAnnouncements([], initialAnnouncements(initialItems, Date.now())),
    [initialItems],
  );

  const apply = useCallback((items: Summary[]) => {
    const before = last.current;
    last.current = items;
    const incoming = before
      ? changeAnnouncements(before, items)
      : initialAnnouncements(items, Date.now());
    if (before === null || incoming.length > 0) {
      setMessages((current) => mergeAnnouncements(current ?? [], incoming));
    }
    const fresh = incoming.filter((m) => m.fresh);
    if (fresh.length > 0) {
      setCalling(true);
      setSpoken(fresh.map((m) => m.text).join(' '));
      window.clearTimeout(callTimer.current);
      callTimer.current = window.setTimeout(() => setCalling(false), 2400);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    let timer: number;
    let pending = false;
    const poll = async () => {
      pending = true;
      if (document.visibilityState === 'visible') {
        try {
          const page = await listQuoteRequests({ state: 'OPEN', page: 1 }, controller.signal);
          if (!controller.signal.aborted) apply(page.items);
        } catch {
          // The loudspeaker is decoration: a failed poll just waits for the next one.
        }
      }
      pending = false;
      if (!controller.signal.aborted) timer = window.setTimeout(poll, POLL_MS);
    };
    pollNow.current = () => {
      if (pending) return;
      window.clearTimeout(timer);
      void poll();
    };
    timer = window.setTimeout(poll, POLL_MS);
    return () => {
      controller.abort();
      window.clearTimeout(timer);
      window.clearTimeout(callTimer.current);
    };
  }, [apply]);

  useEffect(() => {
    if (last.current !== null) return;
    if (initialItems && startingMessages) {
      last.current = initialItems;
      setMessages(startingMessages);
    } else if (!waitForInitialItems) {
      pollNow.current?.();
    }
  }, [initialItems, startingMessages, waitForInitialItems]);

  function toggle() {
    const next = !muted;
    setMuted(next);
    try {
      localStorage.setItem(MUTE_KEY, next ? 'off' : 'on');
    } catch {
      // Storage off: the choice lasts for this visit.
    }
  }

  // Paint the shared initial announcements in the same pass as the board.
  const shown = messages ?? startingMessages ?? [];
  if (shown.length === 0) return null;
  // Twice in a row so the marquee loops without a gap.
  const loop = [...shown, ...shown];
  const duration = Math.max(25, shown.reduce((n, m) => n + m.text.length, 0) * 0.16);
  return (
    <div className={cn('vc-loa', muted && 'is-muted')}>
      <Speaker calling={calling && !muted} />
      <span className="vc-loa-label">Loa làng</span>
      <div className="vc-loa-track" aria-hidden={!muted}>
        {muted ? (
          <Link
            to={`/san-yeu-cau/${encodeURIComponent(shown[0]!.requestId)}`}
            className="vc-loa-item"
          >
            {shown[0]!.text}
          </Link>
        ) : (
          <div className="vc-loa-run" style={{ animationDuration: `${duration}s` }}>
            {loop.map((message, i) => (
              <Link
                key={`${message.id}-${i}`}
                to={`/san-yeu-cau/${encodeURIComponent(message.requestId)}`}
                className={cn('vc-loa-item', message.fresh && 'is-fresh')}
                tabIndex={-1}
              >
                {message.text}
              </Link>
            ))}
          </div>
        )}
      </div>
      <button
        type="button"
        onClick={toggle}
        aria-pressed={!muted}
        className="vc-loa-toggle"
        title={muted ? 'Bật loa: chạy chữ các tin mới' : 'Tắt loa: dừng chạy chữ'}
      >
        {muted ? 'Bật loa' : 'Tắt loa'}
      </button>
      <ul className="sr-only" aria-label="Tin loa làng">
        {shown.map((message) => (
          <li key={message.id}>
            <Link to={`/san-yeu-cau/${encodeURIComponent(message.requestId)}`}>{message.text}</Link>
          </li>
        ))}
      </ul>
      <p className="sr-only" role="status">
        {spoken}
      </p>
    </div>
  );
}
