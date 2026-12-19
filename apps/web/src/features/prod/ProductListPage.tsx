import { useCallback, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { RequireRole } from '../../shared/auth/RequireRole';
import { formatDateTimeVN, formatVnd } from '../../shared/lib/format';
import {
  Button,
  ButtonLink,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  FormField,
  ImageFrame,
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
  useConfirm,
  statusInfo,
} from '../../shared/ui';
import { deleteProduct, getMyProduct, listMyProducts, updateProduct } from './api';

type Product = Schemas['MyProductListItem'];
const path = '/xuong/san-pham';

function ProductList() {
  const askConfirm = useConfirm();
  const [params, setParams] = useSearchParams();
  const value = params.get('status');
  const status = value === 'DRAFT' || value === 'PUBLIC' || value === 'HIDDEN' ? value : undefined;
  const page = parsePageParam(params.get('page'));
  const load = useCallback(
    (signal: AbortSignal) => listMyProducts({ status, page }, signal),
    [status, page],
  );
  const { resource, reload } = useLoad(load);
  const [pending, setPending] = useState<string>();
  const [error, setError] = useState<unknown>();

  async function change(item: Product, action: 'delete' | 'status') {
    if (pending) return;
    if (
      action === 'delete' &&
      !(await askConfirm({
        message: `Xóa sản phẩm “${item.name}”?`,
        confirmLabel: 'Xóa',
        tone: 'danger',
      }))
    )
      return;
    setPending(item.id);
    setError(undefined);
    try {
      if (action === 'delete') {
        await deleteProduct(item.id);
      } else {
        const latest = await getMyProduct(item.id);
        if (latest.status !== item.status) {
          setError('Trạng thái sản phẩm đã thay đổi. Danh sách đã được cập nhật.');
          reload();
          return;
        }
        await updateProduct(item.id, {
          version: latest.version,
          status: latest.status === 'PUBLIC' ? 'HIDDEN' : 'PUBLIC',
        });
      }
      if (
        resource.status === 'ready' &&
        resource.data.items.length === 1 &&
        page > 1 &&
        (action === 'delete' || status)
      ) {
        const next = new URLSearchParams(params);
        next.set('page', String(page - 1));
        setParams(next);
      } else {
        reload();
      }
    } catch (error) {
      setError(error);
    } finally {
      setPending(undefined);
    }
  }

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-4 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Sản phẩm của tôi"
        actions={<ButtonLink to={`${path}/moi`}>Tạo sản phẩm</ButtonLink>}
      />
      <FormField className="max-w-xs" label="Trạng thái">
        <Select
          value={status ?? ''}
          disabled={Boolean(pending)}
          onChange={(event) => {
            const next = new URLSearchParams();
            if (event.target.value) next.set('status', event.target.value);
            setParams(next);
          }}
        >
          <option value="">Tất cả</option>
          {Object.entries(STATUS.product).map(([key, state]) => (
            <option key={key} value={key}>
              {state.label}
            </option>
          ))}
        </Select>
      </FormField>
      {error != null && <ErrorBanner error={error} />}
      {resource.status === 'loading' && (
        <SkeletonGrid count={4} className="sm:grid-cols-2 lg:grid-cols-4">
          <SkeletonText lines={4} />
          <Skeleton className="min-h-touch w-24" />
        </SkeletonGrid>
      )}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {resource.data.items.length === 0 ? (
            <EmptyState
              title={status ? 'Chưa có sản phẩm ở trạng thái này' : 'Chưa có sản phẩm'}
              description={
                page > 1 || status
                  ? 'Thử về trang đầu hoặc xem tất cả sản phẩm.'
                  : 'Tạo sản phẩm để thêm vào danh mục của xưởng.'
              }
              action={
                page > 1 ? (
                  <ButtonLink to={status ? `${path}?status=${status}` : path}>
                    Về trang đầu
                  </ButtonLink>
                ) : status ? (
                  <ButtonLink to={path}>Xem tất cả</ButtonLink>
                ) : (
                  <ButtonLink to={`${path}/moi`}>Tạo sản phẩm</ButtonLink>
                )
              }
            />
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {resource.data.items.map((item) => {
                const batches = `/xuong/lo?productId=${encodeURIComponent(item.id)}`;
                return (
                  <li key={item.id} className="min-w-0">
                    <Card
                      className="flex h-full flex-col overflow-hidden"
                      accent={statusInfo('product', item.status).tone}
                    >
                      <ImageFrame
                        image={item.thumbnail}
                        alt={item.name}
                        variant="thumb"
                        ratio="4/3"
                        fit="contain"
                      />
                      <CardBody className="flex-1 gap-3">
                        <div className="flex flex-wrap items-start justify-between gap-2">
                          <h2 className="min-w-0 break-words text-lg font-semibold">{item.name}</h2>
                          <StatusBadge kind="product" status={item.status} />
                        </div>
                        <div className="grid gap-1 text-sm text-ink-muted">
                          <div>
                            {item.category.name} · {item.batchCount} lô
                          </div>
                          {item.referencePrice !== undefined && (
                            <div>Giá tham khảo {formatVnd(item.referencePrice)}</div>
                          )}
                          <div>
                            Cập nhật{' '}
                            <time dateTime={item.updatedAt}>
                              {formatDateTimeVN(item.updatedAt)}
                            </time>
                          </div>
                        </div>
                        {/* Hai việc chính ghim ở đáy thẻ, cùng hàng ở mọi thẻ; việc phụ là dòng chữ nhỏ bên dưới. */}
                        <div className="mt-auto grid gap-1 border-t border-paper-edge pt-3">
                          <div className="grid grid-cols-2 gap-2">
                            <ButtonLink to={`${path}/${item.id}`} variant="secondary" size="sm">
                              Sửa
                            </ButtonLink>
                            {item.status !== 'DRAFT' ? (
                              <ButtonLink to={`${batches}&create=1`} variant="secondary" size="sm">
                                Tạo lô
                              </ButtonLink>
                            ) : (
                              <ButtonLink to={batches} variant="secondary" size="sm">
                                Xem các lô
                              </ButtonLink>
                            )}
                          </div>
                          <div className="flex flex-wrap items-center text-sm">
                            {item.status !== 'DRAFT' && (
                              <ButtonLink to={batches} variant="ghost" size="sm" className="!px-2">
                                Xem các lô
                              </ButtonLink>
                            )}
                            <Button
                              onClick={() => void change(item, 'status')}
                              variant="ghost"
                              size="sm"
                              className="!px-2"
                              disabled={Boolean(pending)}
                            >
                              {item.status === 'PUBLIC' ? 'Ẩn' : 'Công khai'}
                            </Button>
                            {item.batchCount === 0 && (
                              <Button
                                variant="ghost"
                                size="sm"
                                className="!px-2 !text-accent hover:!bg-accent/10"
                                disabled={Boolean(pending)}
                                onClick={() => void change(item, 'delete')}
                              >
                                Xóa
                              </Button>
                            )}
                          </div>
                        </div>
                      </CardBody>
                    </Card>
                  </li>
                );
              })}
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

export default function ProductListPage() {
  return (
    <RequireRole roles={['ARTISAN']}>
      <ProductList />
    </RequireRole>
  );
}
