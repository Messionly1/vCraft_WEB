import { useState } from 'react';
import { useAuth } from '../../shared/auth/AuthProvider';
import { NotificationList } from './NotificationList';

export default function NotificationsPage() {
  const { user } = useAuth();
  const [unreadOnly, setUnreadOnly] = useState(false);
  return (
    <section className="mx-auto max-w-3xl px-4 py-8">
      <h1 className="font-display text-2xl font-bold text-ink">Thông báo</h1>
      <div role="group" aria-label="Lọc thông báo" className="my-4 flex gap-2">
        {[false, true].map((unread) => (
          <button
            key={String(unread)}
            type="button"
            aria-pressed={unreadOnly === unread}
            onClick={() => setUnreadOnly(unread)}
            className="rounded-md border border-brand px-3 py-1.5 text-brand-dark aria-pressed:bg-brand-dark aria-pressed:text-paper"
          >
            {unread ? 'Chưa đọc' : 'Tất cả'}
          </button>
        ))}
      </div>
      <div className="overflow-hidden rounded-md border border-paper-dark">
        <NotificationList key={`${user?.id}-${unreadOnly}`} unreadOnly={unreadOnly} />
      </div>
    </section>
  );
}
