import { useCallback, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { useLoad } from '../../shared/api/useLoad';
import type { Schemas } from '../../shared/api/client';
import { formatDateTimeVN } from '../../shared/lib/format';
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorBanner,
  ImageFrame,
  PageHeader,
  Pagination,
  parsePageParam,
  SkeletonGrid,
  STATUS,
  StatusBadge,
  cn,
  useConfirm,
} from '../../shared/ui';
import { adminPath, deleteNews, listNewsAdmin, setNewsPin, types } from './api';

type NewsStatus = Schemas['NewsStatus'];
const statuses = Object.keys(STATUS.news) as NewsStatus[];

/** SCR-41: one register of news rows, like the accounts register (SCR-39). */
export default function AdminNews() {
  const askConfirm = useConfirm();
  const [params] = useSearchParams();
  const page = parsePageParam(params.get('page'));
  const raw = params.get('status');
  const status = statuses.includes(raw as NewsStatus) ? (raw as NewsStatus) : undefined;
  const { resource, reload } = useLoad(
    useCallback((signal: AbortSignal) => listNewsAdmin({ page, status }, signal), [page, status]),
  );
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  async function act(item: Schemas['NewsAdminItem'], action: 'delete' | 'pin') {
    if (
      busy ||
      (action === 'delete' &&
        !(await askConfirm({
          message: 'Xóa tin “' + item.title + '”?',
          confirmLabel: 'Xóa',
          tone: 'danger',
        })))
    )
      return;
    setBusy(true);
    setError(undefined);
    try {
      if (action === 'delete') await deleteNews(item.id);
      else await setNewsPin(item.id, !item.isPinned);
      reload();
    } catch (caught) {
      setError(caught);
    } finally {
      setBusy(false);
    }
  }
  return (
    // Same max-w-page frame and sm:px-6 gutter as the other admin pages, so it lines up with the header.
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-8 sm:px-6 sm:py-12">
      <PageHeader
        title="Quản lý tin tức"
        description="Tin đã đăng hiện ở Tin làng; tin ghim đứng đầu trang. Bản nháp chỉ quản trị thấy."
        actions={<ButtonLink to={adminPath + '/moi'}>Tạo tin</ButtonLink>}
        className="pb-0"
      />
      <nav aria-label="Lọc theo trạng thái">
        <ul className="flex flex-wrap gap-2">
          {[undefined, ...statuses].map((key) => (
            <li key={key ?? 'all'}>
              <Link
                to={key ? `?status=${key}` : '?'}
                aria-current={key === status ? 'page' : undefined}
                className={cn(
                  'inline-flex min-h-touch items-center whitespace-nowrap rounded-pill border px-4 text-sm font-semibold motion-safe:transition-colors',
                  key === status
                    ? 'border-brand bg-brand text-paper-light'
                    : 'border-paper-edge bg-paper-light text-ink-muted hover:border-brand hover:text-brand',
                )}
              >
                {key ? STATUS.news[key].label : 'Tất cả'}
              </Link>
            </li>
          ))}
        </ul>
      </nav>
      {error != null && <ErrorBanner error={error} />}
      {resource.status === 'loading' && <SkeletonGrid />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {resource.data.items.length === 0 ? (
            <EmptyState
              title={status ? 'Không có tin ở trạng thái này' : 'Chưa có tin tức'}
              action={<ButtonLink to={adminPath + '/moi'}>Tạo tin</ButtonLink>}
            />
          ) : (
            <Card>
              <ul className="divide-y divide-paper-edge">
                {resource.data.items.map((item) => (
                  <li
                    key={item.id}
                    className="flex flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-5"
                  >
                    <div className="w-16 shrink-0 overflow-hidden rounded-control bg-paper-dark sm:w-20">
                      {item.images[0] ? (
                        <ImageFrame image={item.images[0]} variant="thumb" ratio="4/3" alt="" />
                      ) : (
                        <div className="aspect-[4/3]" aria-hidden="true" />
                      )}
                    </div>
                    <div className="min-w-0 flex-1 basis-40">
                      <Link
                        to={adminPath + '/' + item.id}
                        className="break-words font-display text-base font-semibold text-ink hover:text-accent sm:text-lg"
                      >
                        {item.title}
                      </Link>
                      <p className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm text-ink-muted">
                        <StatusBadge kind="news" status={item.status} />
                        {item.isPinned && (
                          <span className="rounded-pill bg-accent px-2 py-0.5 text-xs font-semibold text-paper-light">
                            Tin ghim
                          </span>
                        )}
                        {item.type && <span>{types[item.type]}</span>}
                        <span>
                          {item.status === 'PUBLISHED' && item.publishedAt
                            ? `Đăng ${formatDateTimeVN(item.publishedAt)}`
                            : `Sửa ${formatDateTimeVN(item.updatedAt)}`}
                        </span>
                      </p>
                    </div>
                    <div className="-mr-2 flex flex-wrap items-center text-sm">
                      {item.status === 'PUBLISHED' && (
                        <ButtonLink
                          variant="ghost"
                          size="sm"
                          className="!px-2"
                          to={'/tin-tuc/' + item.id}
                        >
                          Xem
                        </ButtonLink>
                      )}
                      <Button
                        variant="ghost"
                        size="sm"
                        className="!px-2"
                        disabled={busy || item.status === 'DRAFT'}
                        aria-pressed={item.isPinned}
                        title={item.status === 'DRAFT' ? 'Chỉ ghim được tin đã đăng' : undefined}
                        onClick={() => void act(item, 'pin')}
                      >
                        {item.isPinned ? 'Gỡ ghim' : 'Ghim'}
                      </Button>
                      <ButtonLink
                        variant="ghost"
                        size="sm"
                        className="!px-2"
                        to={adminPath + '/' + item.id}
                      >
                        Sửa
                      </ButtonLink>
                      <Button
                        variant="ghost"
                        size="sm"
                        className="!px-2 !text-accent hover:!bg-accent/10"
                        disabled={busy}
                        onClick={() => void act(item, 'delete')}
                      >
                        Xóa
                      </Button>
                    </div>
                  </li>
                ))}
              </ul>
            </Card>
          )}
          <Pagination meta={resource.data.meta} />
        </>
      )}
    </section>
  );
}
