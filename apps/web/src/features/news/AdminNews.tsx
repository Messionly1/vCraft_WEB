import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLoad } from '../../shared/api/useLoad';
import type { Schemas } from '../../shared/api/client';
import {
  Button,
  ButtonLink,
  Card,
  EmptyState,
  ErrorBanner,
  PageHeader,
  Pagination,
  parsePageParam,
  SkeletonGrid,
  StatusBadge,
  useConfirm,
} from '../../shared/ui';
import { adminPath, deleteNews, listNewsAdmin, setNewsPin } from './api';

export default function AdminNews() {
  const askConfirm = useConfirm();
  const [params] = useSearchParams();
  const page = parsePageParam(params.get('page'));
  const { resource, reload } = useLoad(
    useCallback((signal: AbortSignal) => listNewsAdmin({ page }, signal), [page]),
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
    <section className="grid gap-5">
      <PageHeader
        title="Quản lý tin tức"
        actions={<ButtonLink to={adminPath + '/moi'}>Tạo tin</ButtonLink>}
      />
      {error != null && <ErrorBanner error={error} />}
      {resource.status === 'loading' && <SkeletonGrid />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {resource.data.items.length === 0 && <EmptyState title="Chưa có tin tức" />}
          {resource.data.items.map((item) => (
            <Card key={item.id} padded>
              <div className="flex flex-wrap items-center justify-between gap-3">
                <div>
                  <h2 className="text-lg font-semibold">{item.title}</h2>
                  <StatusBadge kind="news" status={item.status} />
                </div>
                <div className="flex flex-wrap gap-2">
                  <Button
                    variant="secondary"
                    disabled={busy || item.status === 'DRAFT'}
                    aria-pressed={item.isPinned}
                    onClick={() => void act(item, 'pin')}
                  >
                    {item.isPinned ? 'Gỡ ghim' : 'Ghim'}
                  </Button>
                  <ButtonLink variant="secondary" to={adminPath + '/' + item.id}>
                    Sửa
                  </ButtonLink>
                  <Button variant="danger" disabled={busy} onClick={() => void act(item, 'delete')}>
                    Xóa
                  </Button>
                </div>
              </div>
            </Card>
          ))}
          <Pagination meta={resource.data.meta} />
        </>
      )}
    </section>
  );
}
