import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { Link, useParams, useSearchParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { excerpt, usePageTitle } from '../../shared/lib/pageTitle';
import { useLoad } from '../../shared/api/useLoad';
import { formatDateTimeVN } from '../../shared/lib/format';
import { NotFoundPage } from '../../shared/pages/ErrorPages';
import {
  cn,
  EmptyState,
  ErrorBanner,
  Pagination,
  parsePageParam,
  SkeletonText,
} from '../../shared/ui';
import { getNews, listNews, types } from './api';
import {
  LeadStory,
  Masthead,
  NewsListSkeleton,
  ReadingFan,
  RelatedStories,
  ScrapbookPhotos,
  StoryCard,
} from './public/NewsParts';
import { markRead, readIds, readingTime, splitParagraphs } from './public/newsText';
import { CarpMark, WoodblockFrame } from '../../shared/ui/themes/frames';
import { ThemeStrip } from '../../shared/ui/themes/ThemedHero';

const chipClass =
  'min-h-touch rounded-pill border px-4 text-sm font-semibold transition-colors duration-fast';

export function NewsList() {
  const [params, setParams] = useSearchParams();
  const type = params.get('type') as Schemas['NewsType'] | null;
  const page = parsePageParam(params.get('page'));
  const front = !type && page === 1;
  const read = useMemo(() => readIds(), []);
  const { resource, reload } = useLoad(
    useCallback(
      (signal: AbortSignal) => listNews({ type: type ?? undefined, page }, signal),
      [type, page],
    ),
  );
  const items = resource.status === 'ready' ? resource.data.items : [];
  const lead = front ? (items.find(({ isPinned }) => isPinned) ?? items[0]) : undefined;
  const rest = lead ? items.filter((item) => item !== lead) : items;
  return (
    <>
      <Masthead />
      <section className="mx-auto grid w-full max-w-page min-w-0 gap-8 px-4 pb-6 pt-2 sm:px-6 sm:pb-10">
        <nav aria-label="Lọc theo loại tin" className="flex flex-wrap justify-center gap-2">
          {[['', 'Tất cả'], ...Object.entries(types)].map(([key, label]) => {
            const active = key === (type ?? '');
            return (
              <button
                type="button"
                key={key}
                aria-pressed={active}
                onClick={() => setParams(key ? { type: key } : {})}
                className={cn(
                  chipClass,
                  active
                    ? 'border-ink bg-ink text-paper-light'
                    : 'border-paper-edge bg-paper-light text-ink hover:border-ink',
                )}
              >
                {label}
              </button>
            );
          })}
        </nav>
        {resource.status === 'loading' && <NewsListSkeleton front={front} />}
        {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
        {resource.status === 'ready' && (
          <>
            {items.length === 0 && <EmptyState title="Chưa có tin tức" />}
            {lead && <LeadStory item={lead} read={read.has(lead.id)} />}
            {rest.length > 0 && (
              <div className="grid gap-x-6 gap-y-10 sm:grid-cols-2 lg:grid-cols-3">
                {rest.map((item) => (
                  <StoryCard key={item.id} item={item} read={read.has(item.id)} />
                ))}
              </div>
            )}
            <Pagination meta={resource.data.meta} />
          </>
        )}
      </section>
    </>
  );
}

function useRelated(item: Schemas['NewsDetail'] | undefined) {
  const [related, setRelated] = useState<Schemas['NewsListItem'][]>([]);
  useEffect(() => {
    setRelated([]);
    if (!item) return;
    const controller = new AbortController();
    // After the article has painted: related stories never compete with it.
    const timer = window.setTimeout(() => {
      listNews({ type: item.type, page: 1 }, controller.signal)
        .then((result) => setRelated(result.items.filter(({ id }) => id !== item.id).slice(0, 3)))
        .catch(() => undefined);
    }, 300);
    return () => {
      window.clearTimeout(timer);
      controller.abort();
    };
  }, [item]);
  return related;
}

export function NewsDetail() {
  const { newsId = '' } = useParams();
  const { resource, reload } = useLoad(
    useCallback((signal: AbortSignal) => getNews(newsId, signal), [newsId]),
  );
  const item = resource.status === 'ready' ? resource.data : undefined;
  usePageTitle(item?.title, excerpt(item?.content));
  const related = useRelated(item);
  const [read] = useState(() => readIds());
  const body = useRef<HTMLDivElement>(null);
  const onDone = useCallback(() => markRead(newsId), [newsId]);

  if (resource.status === 'loading')
    return (
      <div
        role="status"
        aria-label="Đang tải bài viết"
        className="mx-auto grid w-full max-w-3xl gap-4 px-4 py-10"
      >
        <SkeletonText lines={2} />
        <SkeletonText lines={10} />
      </div>
    );
  if (resource.status === 'error')
    return resource.error instanceof ApiError && resource.error.status === 404 ? (
      <NotFoundPage />
    ) : (
      <ErrorBanner error={resource.error} onRetry={reload} />
    );
  const article = resource.data;
  const { minutes, ribs } = readingTime(article.content);
  const paragraphs = splitParagraphs(article.content);
  return (
    <>
      <ThemeStrip theme="dongho" />
      <article className="mx-auto grid w-full max-w-3xl min-w-0 gap-8 px-4 py-6 sm:px-6 sm:py-10">
        <WoodblockFrame>
          <header className="grid gap-3">
            <nav aria-label="Đường dẫn" className="text-sm">
              <Link to="/tin-tuc" className="font-semibold text-brand-dark hover:underline">
                Tin làng
              </Link>
              <span className="text-ink-muted"> / {types[article.type]}</span>
            </nav>
            <h1 className="font-display text-3xl font-bold leading-tight text-ink sm:text-5xl">
              {article.title}
            </h1>
            <p className="flex flex-wrap gap-x-3 gap-y-1 text-sm text-ink-muted">
              <span>{formatDateTimeVN(article.publishedAt).slice(0, 10)}</span>
              <span aria-hidden="true">·</span>
              <span>
                Đọc trong {minutes} phút · bằng thời gian chẻ {ribs} nan quạt
              </span>
            </p>
          </header>
        </WoodblockFrame>
        <div ref={body} className="grid gap-5 text-lg leading-relaxed text-ink [max-width:68ch]">
          {paragraphs.map((paragraph, index) => (
            <p
              key={index}
              className={cn('whitespace-pre-line break-words', index === 0 && 'vc-dropcap')}
            >
              {paragraph}
            </p>
          ))}
          <ScrapbookPhotos images={article.images} title={article.title} />
          <CarpMark className="mx-auto" />
        </div>
        <RelatedStories items={related} read={read} />
        <ReadingFan key={newsId} target={body} onDone={onDone} />
      </article>
    </>
  );
}
