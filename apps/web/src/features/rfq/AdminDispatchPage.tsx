import { useCallback } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { formatCalendarDate, formatThousands } from '../../shared/lib/format';
import {
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  FormField,
  PageHeader,
  Pagination,
  Select,
  SkeletonGrid,
  STATUS,
  StatusBadge,
  parsePageParam,
  statusInfo,
} from '../../shared/ui';
import { listCategories, listDispatchBoard } from './api';

type Status = Schemas['QuoteRequestStatus'];
const statuses = Object.keys(STATUS.quoteRequest) as Status[];

export default function AdminDispatchPage() {
  const [params, setParams] = useSearchParams();
  const value = params.get('status');
  const status = statuses.includes(value as Status) ? (value as Status) : undefined;
  const categoryId = params.get('categoryId') || undefined;
  const page = parsePageParam(params.get('page'));
  const load = useCallback(
    (signal: AbortSignal) => listDispatchBoard({ status, categoryId, page }, signal),
    [status, categoryId, page],
  );
  const { resource, reload } = useLoad(load);
  const loadCategories = useCallback((signal: AbortSignal) => listCategories(signal), []);
  const { resource: categories, reload: reloadCategories } = useLoad(loadCategories);
  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Bảng điều phối đơn"
        description="Theo dõi yêu cầu và tiến độ phân bổ. Bảng chỉ đọc."
      />
      <div className="grid gap-4 sm:grid-cols-2">
        <FormField label="Trạng thái">
          <Select
            value={status ?? ''}
            onChange={(event) => {
              const next = new URLSearchParams(params);
              if (event.target.value) next.set('status', event.target.value);
              else next.delete('status');
              next.delete('page');
              setParams(next);
            }}
          >
            <option value="">Tất cả</option>
            {statuses
              .filter((item) => item !== 'DRAFT')
              .map((item) => (
                <option key={item} value={item}>
                  {STATUS.quoteRequest[item].label}
                </option>
              ))}
          </Select>
        </FormField>
        <FormField label="Danh mục">
          <Select
            value={categoryId ?? ''}
            disabled={categories.status !== 'ready'}
            onChange={(event) => {
              const next = new URLSearchParams(params);
              if (event.target.value) next.set('categoryId', event.target.value);
              else next.delete('categoryId');
              next.delete('page');
              setParams(next);
            }}
          >
            <option value="">Tất cả danh mục</option>
            {categories.status === 'ready' &&
              categories.data.items.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
          </Select>
        </FormField>
      </div>
      {categories.status === 'error' && (
        <ErrorBanner error={categories.error} onRetry={reloadCategories} />
      )}
      {resource.status === 'loading' && <SkeletonGrid count={4} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' &&
        (resource.data.items.length ? (
          <>
            <ul className="grid gap-4">
              {resource.data.items.map((item) => (
                <Card
                  as="li"
                  key={item.id}
                  className="min-w-0"
                  accent={statusInfo('quoteRequest', item.status).tone}
                >
                  <CardBody className="gap-3">
                    <div className="flex flex-wrap items-start justify-between gap-3">
                      <div className="min-w-0">
                        <Link
                          className="inline-flex min-h-touch items-center font-semibold text-brand hover:underline"
                          to={`/quan-tri/dieu-phoi/${item.id}`}
                        >
                          {item.title}
                        </Link>
                        <p className="mt-1 text-sm text-ink-muted">
                          Buyer: {item.buyerName}
                          {item.category ? ` · ${item.category.name}` : ''}
                        </p>
                      </div>
                      <StatusBadge kind="quoteRequest" status={item.status} />
                    </div>
                    <dl className="grid grid-cols-2 gap-2 text-sm sm:grid-cols-4">
                      <div>
                        <dt className="text-ink-muted">Số lượng</dt>
                        <dd>{formatThousands(item.quantity)}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Báo giá</dt>
                        <dd>{item.bidCount}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Hạn báo giá</dt>
                        <dd>{formatCalendarDate(item.bidDeadline)}</dd>
                      </div>
                      <div>
                        <dt className="text-ink-muted">Hạn giao</dt>
                        <dd>{formatCalendarDate(item.deliveryDeadline)}</dd>
                      </div>
                    </dl>
                    {item.allotments && (
                      <div
                        className="overflow-x-auto"
                        tabIndex={0}
                        role="region"
                        aria-label={`Phân bổ: ${item.title}`}
                      >
                        <table className="w-full min-w-[34rem] text-left text-sm">
                          <thead>
                            <tr className="border-b border-line text-ink-muted">
                              <th className="py-2 pr-3">Hộ</th>
                              <th className="py-2 pr-3">Số lượng</th>
                              <th className="py-2 pr-3">Trạng thái</th>
                              <th className="py-2 pr-3">Tiến độ</th>
                              <th className="py-2">Lô</th>
                            </tr>
                          </thead>
                          <tbody>
                            {item.allotments.map((allocation, index) => (
                              <tr
                                key={`${item.id}-${index}`}
                                className="border-b border-line last:border-0"
                              >
                                <td className="py-2 pr-3">{allocation.artisanName}</td>
                                <td className="py-2 pr-3">
                                  {formatThousands(allocation.quantity)}
                                </td>
                                <td className="py-2 pr-3">
                                  <StatusBadge kind="allotment" status={allocation.status} />
                                </td>
                                <td className="py-2 pr-3">
                                  <span className="flex items-center gap-2">
                                    <span
                                      aria-hidden="true"
                                      className="h-1.5 w-20 overflow-hidden rounded-full bg-paper-dark"
                                    >
                                      <span
                                        className="block h-full rounded-full bg-brand"
                                        style={{
                                          width: `${Math.min(100, Math.max(0, allocation.progressPercent))}%`,
                                        }}
                                      />
                                    </span>
                                    <span className="tabular-nums">
                                      {allocation.progressPercent}%
                                    </span>
                                  </span>
                                </td>
                                <td className="py-2">{allocation.batchCount}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    )}
                  </CardBody>
                </Card>
              ))}
            </ul>
            <Pagination meta={resource.data.meta} />
          </>
        ) : (
          <EmptyState title="Chưa có yêu cầu" description="Không có yêu cầu phù hợp với bộ lọc." />
        ))}
    </section>
  );
}
