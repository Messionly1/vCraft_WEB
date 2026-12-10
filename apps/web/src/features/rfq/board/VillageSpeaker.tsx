import { useEffect, useRef, useState } from 'react';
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

export function VillageSpeaker() {
  const [messages, setMessages] = useState<Announcement[]>([]);
  const [muted, setMuted] = useState(readMuted);
  const [calling, setCalling] = useState(false);
  const [spoken, setSpoken] = useState('');
  const last = useRef<Schemas['QuoteRequestSummary'][] | null>(null);

  useEffect(() => {
    let live = true;
    let timer = 0;
    const apply = (items: Schemas['QuoteRequestSummary'][]) => {
      const before = last.current;
      last.current = items;
      const incoming = before
        ? changeAnnouncements(before, items)
        : initialAnnouncements(items, Date.now());
      if (incoming.length === 0) return;
      setMessages((current) => mergeAnnouncements(current, incoming));
      const fresh = incoming.filter((m) => m.fresh);
      if (fresh.length > 0) {
        setCalling(true);
        setSpoken(fresh.map((m) => m.text).join(' '));
        window.setTimeout(() => live && setCalling(false), 2400);
      }
    };
    const poll = async () => {
      if (document.visibilityState === 'visible') {
        try {
          const page = await listQuoteRequests({ state: 'OPEN', page: 1 });
          if (live) apply(page.items);
        } catch {
          // The loudspeaker is decoration: a failed poll just waits for the next one.
        }
      }
      if (live) timer = window.setTimeout(poll, POLL_MS);
    };
    void poll();
    return () => {
      live = false;
      window.clearTimeout(timer);
    };
  }, []);

  function toggle() {
    const next = !muted;
    setMuted(next);
    try {
      localStorage.setItem(MUTE_KEY, next ? 'off' : 'on');
    } catch {
      // Storage off: the choice lasts for this visit.
    }
  }

  if (messages.length === 0) return null;
  // Twice in a row so the marquee loops without a gap.
  const loop = [...messages, ...messages];
  const duration = Math.max(25, messages.reduce((n, m) => n + m.text.length, 0) * 0.16);
  return (
    <div className={cn('vc-loa', muted && 'is-muted')}>
      <Speaker calling={calling && !muted} />
      <span className="vc-loa-label">Loa làng</span>
      <div className="vc-loa-track" aria-hidden={!muted}>
        {muted ? (
          <Link
            to={`/san-yeu-cau/${encodeURIComponent(messages[0]!.requestId)}`}
            className="vc-loa-item"
          >
            {messages[0]!.text}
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
        {messages.map((message) => (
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
