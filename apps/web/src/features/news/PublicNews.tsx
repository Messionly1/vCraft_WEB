import { useCallback } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { formatDateTimeVN } from '../../shared/lib/format';
import { NotFoundPage } from '../../shared/pages/ErrorPages';
import {
  Button,
  Card,
  CardBody,
  EmptyState,
  ErrorBanner,
  ImageFrame,
  PageHeader,
  Pagination,
  parsePageParam,
  SkeletonGrid,
} from '../../shared/ui';
import { getNews, listNews, types } from './api';

export function NewsList() {
  const [params, setParams] = useSearchParams();
  const type = params.get('type') as Schemas['NewsType'] | null;
  const page = parsePageParam(params.get('page'));
  const { resource, reload } = useLoad(
    useCallback(
      (signal: AbortSignal) => listNews({ type: type ?? undefined, page }, signal),
      [type, page],
    ),
  );
  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title="Tin tức cộng đồng" />
      <div aria-label="Lọc theo loại tin" className="flex flex-wrap gap-2">
        {[['', 'Tất cả'], ...Object.entries(types)].map(([key, label]) => (
          <Button
            key={key}
            aria-pressed={key === (type ?? '')}
            variant={key === (type ?? '') ? 'primary' : 'secondary'}
            onClick={() => setParams(key ? { type: key } : {})}
          >
            {label}
          </Button>
        ))}
      </div>
      {resource.status === 'loading' && <SkeletonGrid />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && (
        <>
          {resource.data.items.length === 0 && <EmptyState title="Chưa có tin tức" />}
          <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
            {resource.data.items.map((item) => (
              <Card key={item.id} interactive>
                <Link to={'/tin-tuc/' + item.id} className="block">
                  <ImageFrame image={item.coverImage} alt={item.title} variant="thumb" />
                  <CardBody>
                    <div className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
                      {item.isPinned && (
                        <span className="rounded-pill bg-brand-100 px-2 text-brand-dark">Ghim</span>
                      )}
                      {types[item.type]} · {formatDateTimeVN(item.publishedAt).slice(0, 10)}
                    </div>
                    <h2 className="mt-2 text-xl font-semibold">{item.title}</h2>
                    <p className="mt-2 break-words text-ink-muted">{item.excerpt}</p>
                  </CardBody>
                </Link>
              </Card>
            ))}
          </div>
          <Pagination meta={resource.data.meta} />
        </>
      )}
    </section>
  );
}
export function NewsDetail() {
  const { newsId = '' } = useParams();
  const { resource, reload } = useLoad(
    useCallback((signal: AbortSignal) => getNews(newsId, signal), [newsId]),
  );
  if (resource.status === 'loading') return <SkeletonGrid count={1} />;
  if (resource.status === 'error')
    return resource.error instanceof ApiError && resource.error.status === 404 ? (
      <NotFoundPage />
    ) : (
      <ErrorBanner error={resource.error} onRetry={reload} />
    );
  const item = resource.data;
  return (
    <article className="mx-auto grid w-full max-w-3xl min-w-0 gap-6 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title={item.title}
        description={types[item.type] + ' · ' + formatDateTimeVN(item.publishedAt).slice(0, 10)}
      />
      <p className="whitespace-pre-line break-words">{item.content}</p>
      {item.images.map((image, index) => (
        <a
          key={image.id}
          href={image.urls.large}
          target="_blank"
          rel="noreferrer"
          aria-label={'Xem ảnh lớn ' + (index + 1)}
        >
          <ImageFrame image={image} variant="medium" ratio="auto" alt={image.alt || item.title} />
        </a>
      ))}
    </article>
  );
}
