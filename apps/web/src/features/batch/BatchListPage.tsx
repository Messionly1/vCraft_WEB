import { useCallback } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { useLoad } from '../../shared/api/useLoad';
import { RequireRole } from '../../shared/auth/RequireRole';
import { formatCalendarDate, formatThousands } from '../../shared/lib/format';
import {
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  FormField,
  PageHeader,
  Pagination,
  Select,
  Skeleton,
  SkeletonGrid,
  SkeletonText,
  STATUS,
  StatusBadge,
  parsePageParam,
  totalPages,
} from '../../shared/ui';
import { listMyProducts } from '../prod/api';
import { createBatch, listMyBatches } from './api';
import { BatchForm } from './BatchForm';

const path = '/xuong/lo';
const batchGrid = 'grid gap-4 sm:grid-cols-2 xl:grid-cols-3';

async function loadProducts(signal: AbortSignal) {
  const first = await listMyProducts({ page: 1 }, signal);
  const pages = totalPages(first.meta.total, first.meta.pageSize);
  const items = [...first.items];
  for (let page = 2; page <= pages; page++) {
    const result = await listMyProducts({ page }, signal);
    items.push(...result.items);
  }
  return items.filter(({ status }) => status !== 'DRAFT');
}

function BatchList() {
  const navigate = useNavigate();
  const [params, setParams] = useSearchParams();
  const productId = params.get('productId') || undefined;
  const selection = params.get('status');
  const status = selection === 'IN_PRODUCTION' || selection === 'COMPLETED' ? selection : undefined;
  const page = parsePageParam(params.get('page'));
  const creating = params.get('create') === '1';
  const load = useCallback(
    (signal: AbortSignal) => listMyBatches({ page, productId, status }, signal),
    [page, productId, status],
  );
  const { resource, reload } = useLoad(load);
  const options = useLoad(loadProducts);
  const closeCreate = () => {
    const next = new URLSearchParams(params);
    next.delete('create');
    setParams(next);
  };
  function filter(key: 'productId' | 'status', value: string) {
    const next = new URLSearchParams(params);
    if (value) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  }
  const createParams = new URLSearchParams(params);
  createParams.set('create', '1');
  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-4 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Lô của tôi"
        actions={!creating && <ButtonLink to={`?${createParams}`}>Tạo lô</ButtonLink>}
      />
      {creating && (
        <Card className="w-full max-w-3xl">
          <CardBody className="grid gap-4">
            <h2 className="font-display text-xl font-semibold">Tạo lô sản xuất</h2>
            {options.resource.status === 'loading' && (
              <div role="status" aria-label="Đang tải biểu mẫu tạo lô" className="grid gap-4">
                <Skeleton className="h-16" />
                <div className="grid gap-4 sm:grid-cols-2">
                  <Skeleton className="h-16" />
                  <Skeleton className="h-16" />
                </div>
                <Skeleton className="h-28" />
                <Skeleton className="min-h-touch w-28" />
              </div>
            )}
            {options.resource.status === 'error' && (
              <ErrorBanner error={options.resource.error} onRetry={options.reload} />
            )}
            {options.resource.status === 'ready' &&
              (options.resource.data.length ? (
                <BatchForm
                  key={productId}
                  products={options.resource.data}
                  selectedProduct={productId}
                  onCancel={closeCreate}
                  onSave={async (data, productId) => {
                    const batch = await createBatch({ ...data, productId });
                    navigate(`${path}/${batch.id}`);
                  }}
                />
              ) : (
                <EmptyState
                  title="Chưa có sản phẩm để tạo lô"
                  description="Hãy công khai một sản phẩm của xưởng trước."
                  action={<ButtonLink to="/xuong/san-pham">Sản phẩm của tôi</ButtonLink>}
                />
              ))}
            {options.resource.status !== 'ready' && (
              <ButtonLink
                to={`?${new URLSearchParams([...params].filter(([key]) => key !== 'create'))}`}
                variant="secondary"
              >
                Đóng
              </ButtonLink>
            )}
            {options.resource.status === 'ready' && !options.resource.data.length && (
              <ButtonLink to={path} variant="secondary">
                Đóng
              </ButtonLink>
            )}
          </CardBody>
        </Card>
      )}
      <div className="grid gap-3 sm:max-w-xl sm:grid-cols-2">
        <FormField label="Sản phẩm">
          {options.resource.status === 'loading' ? (
            <Skeleton className="min-h-touch" />
          ) : (
            <Select
              value={productId ?? ''}
              onChange={(event) => filter('productId', event.target.value)}
            >
              <option value="">Tất cả sản phẩm</option>
              {options.resource.status === 'ready' && options.resource.data.length === 0 && (
                <option disabled>Chưa có sản phẩm để lọc</option>
              )}
              {productId &&
                (options.resource.status !== 'ready' ||
                  !options.resource.data.some(({ id }) => id === productId)) && (
                  <option value={productId}>Sản phẩm đang lọc</option>
                )}
              {options.resource.status === 'ready' &&
                options.resource.data.map(({ id, name }) => (
                  <option key={id} value={id}>
                    {name}
                  </option>
                ))}
            </Select>
          )}
        </FormField>
        <FormField label="Trạng thái">
          <Select value={status ?? ''} onChange={(event) => filter('status', event.target.value)}>
            <option value="">Tất cả trạng thái</option>
            {Object.entries(STATUS.batch).map(([key, item]) => (
              <option key={key} value={key}>
                {item.label}
              </option>
            ))}
          </Select>
        </FormField>
      </div>
      {options.resource.status === 'error' && !creating && (
        <ErrorBanner
          title="Chưa tải được bộ lọc sản phẩm"
          error={options.resource.error}
          onRetry={options.reload}
        />
      )}
      {resource.status === 'loading' && (
        <SkeletonGrid count={3} className={batchGrid} mediaClassName={null}>
          <SkeletonText lines={4} />
          <Skeleton className="min-h-touch w-28" />
        </SkeletonGrid>
      )}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {resource.data.items.length === 0 ? (
            <EmptyState
              title={status || productId ? 'Không có lô phù hợp' : 'Chưa có lô sản xuất'}
              description={
                page > 1 || status || productId
                  ? 'Thử điều chỉnh bộ lọc hoặc xem tất cả lô.'
                  : 'Tạo lô để ghi nhật ký sản xuất cho sản phẩm.'
              }
              action={
                page > 1 || status || productId ? (
                  <ButtonLink to={path}>Xem tất cả</ButtonLink>
                ) : (
                  !creating && <ButtonLink to={`?${createParams}`}>Tạo lô</ButtonLink>
                )
              }
            />
          ) : (
            <ul className={batchGrid}>
              {resource.data.items.map((batch) => (
                <li key={batch.id} className="min-w-0">
                  <Card className="h-full">
                    <CardBody className="grid gap-3">
                      <div className="flex flex-wrap items-baseline justify-between gap-2">
                        <h2 className="min-w-0 break-words font-mono font-semibold">
                          {batch.code}
                        </h2>
                        <StatusBadge kind="batch" status={batch.status} />
                      </div>
                      <p className="break-words font-medium">{batch.product.name}</p>
                      <div className="text-sm text-ink-muted">
                        <p>
                          {formatThousands(batch.quantity)} chiếc · {batch.milestoneCount} mốc
                        </p>
                        <p>
                          Bắt đầu{' '}
                          <time dateTime={batch.startDate}>
                            {formatCalendarDate(batch.startDate)}
                          </time>
                        </p>
                        <StatusBadge
                          label={
                            batch.isLinkedToAllotment ? 'Đã gắn phần việc' : 'Chưa gắn phần việc'
                          }
                          tone={batch.isLinkedToAllotment ? 'info' : 'neutral'}
                        />
                      </div>
                      <div>
                        <ButtonLink to={`${path}/${batch.id}`} variant="secondary">
                          Chi tiết lô
                        </ButtonLink>
                      </div>
                    </CardBody>
                  </Card>
                </li>
              ))}
            </ul>
          )}
          {page <= totalPages(resource.data.meta.total, resource.data.meta.pageSize) && (
            <Pagination meta={resource.data.meta} />
          )}
        </>
      )}
    </section>
  );
}

export default function BatchListPage() {
  return (
    <RequireRole roles={['ARTISAN']}>
      <BatchList />
    </RequireRole>
  );
}
