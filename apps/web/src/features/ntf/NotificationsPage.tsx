import { useState } from 'react';
import { useAuth } from '../../shared/auth/AuthProvider';
import { Button } from '../../shared/ui';
import { inboxChanges, markAllNotificationsRead } from './api';
import { NotificationList } from './NotificationList';

export default function NotificationsPage() {
  const { user } = useAuth();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [marking, setMarking] = useState(false);
  const [message, setMessage] = useState('');

  // FR-NTF-04: marks everything unread at the time of the click; the bell and list reload.
  async function markAll() {
    if (marking) return;
    setMarking(true);
    setMessage('');
    inboxChanges.dispatchEvent(new Event('read-all'));
    try {
      await markAllNotificationsRead();
      inboxChanges.dispatchEvent(new Event('change'));
      setMessage('Đã đánh dấu tất cả thông báo là đã đọc.');
    } catch {
      // Undo the optimistic update: reload what the server really has.
      inboxChanges.dispatchEvent(new Event('change'));
      setMessage('Không thể đánh dấu đã đọc. Vui lòng thử lại.');
    } finally {
      setMarking(false);
    }
  }

  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-2xl font-bold text-ink">Thông báo</h1>
      <div className="my-4 flex flex-wrap items-center justify-between gap-2">
        <div role="group" aria-label="Lọc thông báo" className="flex gap-2">
          {[false, true].map((unread) => (
            <button
              key={String(unread)}
              type="button"
              aria-pressed={unreadOnly === unread}
              onClick={() => setUnreadOnly(unread)}
              className="min-h-touch rounded-md border border-brand px-3 py-1.5 text-brand-dark aria-pressed:bg-brand-dark aria-pressed:text-paper"
            >
              {unread ? 'Chưa đọc' : 'Tất cả'}
            </button>
          ))}
        </div>
        <Button variant="secondary" loading={marking} onClick={markAll}>
          Đánh dấu tất cả đã đọc
        </Button>
      </div>
      <p role="status" className="mb-2 text-sm text-ink-muted">
        {message}
      </p>
      <div className="overflow-hidden rounded-md border border-paper-dark">
        <NotificationList key={`${user?.id}-${unreadOnly}`} unreadOnly={unreadOnly} />
      </div>
    </section>
  );
}
