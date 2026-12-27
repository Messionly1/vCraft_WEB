import { useState } from 'react';
import { useAuth } from '../../shared/auth/AuthProvider';
import { Button, PageHeader, cn } from '../../shared/ui';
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
    <section className="mx-auto grid w-full max-w-3xl min-w-0 gap-4 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Thông báo"
        description="Thông báo của cùng một yêu cầu xếp chung một nhóm. Bấm một dòng để mở đúng màn hình liên quan."
      />
      <div className="flex flex-wrap items-center justify-between gap-2">
        {/* Same pill chips as the status filters of SCR-27 / SCR-32. */}
        <div role="group" aria-label="Lọc thông báo" className="flex gap-2">
          {[false, true].map((unread) => (
            <button
              key={String(unread)}
              type="button"
              aria-pressed={unreadOnly === unread}
              onClick={() => setUnreadOnly(unread)}
              className={cn(
                'inline-flex min-h-touch items-center whitespace-nowrap rounded-pill border px-4 text-sm font-semibold motion-safe:transition-colors',
                unreadOnly === unread
                  ? 'border-brand bg-brand text-paper-light'
                  : 'border-paper-edge bg-paper-light text-ink-muted hover:border-brand hover:text-brand',
              )}
            >
              {unread ? 'Chưa đọc' : 'Tất cả'}
            </button>
          ))}
        </div>
        <Button variant="ghost" size="sm" loading={marking} onClick={markAll}>
          Đánh dấu tất cả đã đọc
        </Button>
      </div>
      {/* Stays in the accessibility tree (no display:none) so the result is announced; empty, it cancels the grid gap. */}
      <p role="status" className="text-sm text-ink-muted empty:-mt-4">
        {message}
      </p>
      <div className="vc-paper min-w-0 overflow-hidden rounded-card border border-paper-edge bg-paper-light shadow-card">
        <NotificationList key={`${user?.id}-${unreadOnly}`} unreadOnly={unreadOnly} />
      </div>
    </section>
  );
}
