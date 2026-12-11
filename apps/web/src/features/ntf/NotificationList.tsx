import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { ApiError } from '../../shared/api/client';
import { useAuth } from '../../shared/auth/AuthProvider';
import { formatDateTimeVN } from '../../shared/lib/format';
import {
  inboxChanges,
  listNotifications,
  markNotificationRead,
  type NotificationPage,
} from './api';
import { targetPath } from './notification';
import { ThreadHeader } from './ThreadHeader';
import { groupThreads } from './threads';

interface Props {
  preview?: boolean;
  unreadOnly?: boolean;
}

export function NotificationList({ preview = false, unreadOnly = false }: Props) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [page, setPage] = useState(1);
  const [revision, setRevision] = useState(0);
  const [data, setData] = useState<NotificationPage | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [message, setMessage] = useState('');
  const [opening, setOpening] = useState(false);
  const mounted = useRef(false);

  useEffect(() => {
    mounted.current = true;
    const refresh = () => setRevision((value) => value + 1);
    // Optimistic "mark all read" (NotificationsPage): show the result before the server answers.
    const readAll = () =>
      setData((current) => {
        if (!current) return current;
        const now = new Date().toISOString();
        const items = current.items.map((item) => (item.readAt ? item : { ...item, readAt: now }));
        return { ...current, items: unreadOnly ? [] : items };
      });
    inboxChanges.addEventListener('change', refresh);
    inboxChanges.addEventListener('read-all', readAll);
    return () => {
      mounted.current = false;
      inboxChanges.removeEventListener('change', refresh);
      inboxChanges.removeEventListener('read-all', readAll);
    };
  }, [unreadOnly]);

  // A new page or filter shows the skeleton; a background refresh keeps the current list on screen.
  const shown = useRef('');
  useEffect(() => {
    const controller = new AbortController();
    const key = `${page}-${unreadOnly}`;
    if (shown.current !== key) setData(null);
    shown.current = key;
    setLoadFailed(false);
    listNotifications({ page, unreadOnly }, controller.signal)
      .then((result) => {
        if (controller.signal.aborted) return;
        const lastPage = Math.max(1, Math.ceil(result.meta.total / result.meta.pageSize));
        if (page > lastPage) setPage(lastPage);
        else setData(result);
      })
      .catch(() => {
        if (!controller.signal.aborted) setLoadFailed(true);
      });
    return () => controller.abort();
  }, [page, unreadOnly, revision]);

  async function openNotification(id: string) {
    if (!user || opening) return;
    setOpening(true);
    setMessage('');
    try {
      const marked = await markNotificationRead(id);
      inboxChanges.dispatchEvent(new Event('change'));
      if (!mounted.current) return;
      const path = targetPath({ ...marked, recipientRole: user.role });
      if (path) navigate(path);
      else setMessage('Nội dung liên quan không còn khả dụng.');
    } catch (error) {
      if (!mounted.current) return;
      if (error instanceof ApiError && error.status === 404 && error.code === 'ERR-NTF-01') {
        setMessage('Không tìm thấy thông báo.');
        inboxChanges.dispatchEvent(new Event('change'));
      } else {
        setMessage('Không thể mở thông báo. Vui lòng thử lại.');
      }
    } finally {
      if (mounted.current) setOpening(false);
    }
  }

  const items = preview ? data?.items.slice(0, 8) : data?.items;
  // Full page (SCR-17): notifications of one quote request read as one thread. Bell preview stays flat.
  const threads = !preview && items ? groupThreads(items) : null;
  const renderItem = (item: NonNullable<typeof items>[number]) => (
    <li key={item.id}>
      <button
        type="button"
        disabled={opening}
        onClick={() => void openNotification(item.id)}
        className={`block w-full p-3 text-left hover:bg-paper-dark ${item.readAt ? 'text-ink-muted' : 'bg-paper-dark/60 font-semibold text-ink'}`}
      >
        <span className="block break-words">{item.summary}</span>
        <span className="mt-1 block text-xs font-normal text-ink-muted">
          {item.readAt ? 'Đã đọc' : 'Chưa đọc'} ·{' '}
          <time dateTime={item.createdAt}>{formatDateTimeVN(item.createdAt)}</time>
        </span>
      </button>
    </li>
  );
  const pageCount = data && Math.ceil(data.meta.total / data.meta.pageSize);
  // Thread status is inferred from the loaded notifications: only trust it when they are all here.
  const partial = unreadOnly || (pageCount ?? 0) > 1;
  return (
    <div>
      {message && (
        <p role="alert" className="p-3 text-accent">
          {message}
        </p>
      )}
      {loadFailed ? (
        <div className="p-3">
          <p role="alert">Không thể tải danh sách thông báo.</p>
          <button
            type="button"
            className="text-brand-dark underline"
            onClick={() => setRevision((value) => value + 1)}
          >
            Thử lại
          </button>
        </div>
      ) : !items ? (
        <p role="status" className="p-3 text-ink-muted">
          Đang tải thông báo…
        </p>
      ) : !items.length ? (
        <p role="status" className="p-3 text-ink-muted">
          {unreadOnly ? 'Không có thông báo chưa đọc.' : 'Bạn chưa có thông báo nào.'}
        </p>
      ) : threads && threads.some(({ key }) => key !== 'other') ? (
        <ul className="divide-y divide-paper-edge">
          {threads.map((thread) => (
            <li key={thread.key} className="vc-thread">
              <ThreadHeader thread={thread} partial={partial} />
              <ul className="vc-thread-items divide-y divide-paper-dark">
                {thread.items.map(renderItem)}
              </ul>
            </li>
          ))}
        </ul>
      ) : (
        <ul className="divide-y divide-paper-dark">{items.map(renderItem)}</ul>
      )}
      {!preview && data && pageCount !== null && pageCount > 1 && (
        <nav
          aria-label="Phân trang thông báo"
          className="flex items-center justify-between border-t border-paper-dark p-3 text-sm"
        >
          <button
            type="button"
            disabled={opening || data.meta.page <= 1}
            onClick={() => setPage(data.meta.page - 1)}
            className="text-brand-dark disabled:opacity-50"
          >
            Trang trước
          </button>
          <span>
            Trang {data.meta.page} / {pageCount}
          </span>
          <button
            type="button"
            disabled={opening || data.meta.page >= pageCount}
            onClick={() => setPage(data.meta.page + 1)}
            className="text-brand-dark disabled:opacity-50"
          >
            Trang sau
          </button>
        </nav>
      )}
    </div>
  );
}
