import { useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLoad } from '../../shared/api/useLoad';
import { useAuth } from '../../shared/auth/AuthProvider';
import {
  ButtonLink,
  EmptyState,
  ErrorBanner,
  FormField,
  PageHeader,
  Pagination,
  Select,
  SkeletonGrid,
  parsePageParam,
} from '../../shared/ui';
import { listCategories, listQuoteRequests } from './api';
import { RequestCard } from './RequestCard';
import { FoldedFanArt } from './visual/EmptyArt';
import { boardState } from './requestForm';

const stateLabels = {
  OPEN: 'Đang nhận báo giá',
  IN_PROGRESS: 'Đang thực hiện',
  CLOSED: 'Đã kết thúc',
  ALL: 'Tất cả',
} as const;

export default function QuoteRequestBoardPage() {
  const { user } = useAuth();
  const [params, setParams] = useSearchParams();
  const state = boardState(params.get('state'));
  const categoryId = params.get('categoryId') || undefined;
  const page = parsePageParam(params.get('page'));
  const loadRequests = useCallback(
    (signal: AbortSignal) => listQuoteRequests({ state, categoryId, page }, signal),
    [state, categoryId, page],
  );
  const loadCategories = useCallback((signal: AbortSignal) => listCategories(signal), []);
  const { resource, reload } = useLoad(loadRequests);
  const { resource: categoryResource, reload: reloadCategories } = useLoad(loadCategories);

  function setFilter(key: 'state' | 'categoryId', value: string) {
    const next = new URLSearchParams(params);
    if (value && !(key === 'state' && value === 'OPEN')) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  }

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Sàn yêu cầu"
        description="Yêu cầu đặt làm sỉ từ các Buyer, không bán lẻ."
        actions={
          user?.role === 'BUYER' ? (
            <ButtonLink to="/mua-si/yeu-cau/moi">Đăng yêu cầu</ButtonLink>
          ) : undefined
        }
      />
      <div className="grid gap-3 rounded-card border border-paper-edge bg-paper-light p-4 sm:grid-cols-2">
        <FormField label="Nhóm trạng thái">
          <Select value={state} onChange={(event) => setFilter('state', event.target.value)}>
            {Object.entries(stateLabels).map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </Select>
        </FormField>
        <FormField label="Danh mục">
          <Select
            value={categoryId ?? ''}
            onChange={(event) => setFilter('categoryId', event.target.value)}
          >
            <option value="">Tất cả danh mục</option>
            {categoryResource.status === 'ready' &&
              categoryResource.data.items.map(({ id, name }) => (
                <option key={id} value={id}>
                  {name}
                </option>
              ))}
          </Select>
        </FormField>
      </div>
      {categoryResource.status === 'error' && (
        <ErrorBanner error={categoryResource.error} onRetry={reloadCategories} />
      )}
      {resource.status === 'loading' && <SkeletonGrid count={6} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {resource.data.items.length ? (
            <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
              {resource.data.items.map((item) => (
                <RequestCard key={item.id} item={item} />
              ))}
            </ul>
          ) : (
            <EmptyState
              icon={<FoldedFanArt />}
              title="Chưa có yêu cầu phù hợp bộ lọc"
              description="Hãy đổi trạng thái hoặc danh mục để xem thêm yêu cầu."
              action={
                params.size ? <ButtonLink to="/san-yeu-cau">Xóa bộ lọc</ButtonLink> : undefined
              }
            />
          )}
          <Pagination meta={resource.data.meta} />
        </>
      )}
    </section>
  );
}
