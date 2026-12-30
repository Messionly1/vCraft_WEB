import { useCallback, useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { useLoad } from '../../shared/api/useLoad';
import { useAuth } from '../../shared/auth/AuthProvider';
import {
  ButtonLink,
  EmptyState,
  ErrorBanner,
  FormField,
  Pagination,
  Select,
  SkeletonGrid,
  cn,
  parsePageParam,
} from '../../shared/ui';
import { HeroAction, ThemedHero } from '../../shared/ui/themes/ThemedHero';
import { listCategories, listQuoteRequests } from './api';
import { RequestCard } from './RequestCard';
import { FoldedFanArt } from './visual/EmptyArt';
import { boardState } from './requestForm';
import { DeadlineRiver } from './board/DeadlineRiver';
import { NoticeBoard } from './board/NoticeBoard';
import { VillageSpeaker } from './board/VillageSpeaker';
import './board/board.css';

const stateLabels = {
  OPEN: 'Đang nhận báo giá',
  IN_PROGRESS: 'Đang thực hiện',
  CLOSED: 'Đã kết thúc',
  ALL: 'Tất cả',
} as const;

type BoardView = 'board' | 'river' | 'list';
const VIEW_KEY = 'vcraft:rfq-view';
const VIEWS: Array<[BoardView, string]> = [
  ['board', 'Bảng cáo thị'],
  ['river', 'Bến hạn'],
  ['list', 'Danh sách'],
];

function readView(): BoardView {
  try {
    const saved = localStorage.getItem(VIEW_KEY);
    return saved === 'river' || saved === 'list' ? saved : 'board';
  } catch {
    return 'board';
  }
}

/** Current time, refreshed every minute: notices age and boats drift while the page is open. */
function useNow(stepMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), stepMs);
    return () => window.clearInterval(timer);
  }, [stepMs]);
  return now;
}

export default function QuoteRequestBoardPage() {
  const { user } = useAuth();
  // Discard the list and announcements when the session resolves to a different viewer.
  const viewer = user ? `${user.id}:${user.role}:${user.artisanProfileStatus ?? ''}` : 'guest';
  return <QuoteRequestBoard key={viewer} isBuyer={user?.role === 'BUYER'} />;
}

function QuoteRequestBoard({ isBuyer }: { isBuyer: boolean }) {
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
  const isOpenFirstPage = state === 'OPEN' && categoryId === undefined && page === 1;
  const [view, setView] = useState<BoardView>(readView);
  const now = useNow();

  function chooseView(next: BoardView) {
    setView(next);
    try {
      localStorage.setItem(VIEW_KEY, next);
    } catch {
      // Storage off: the choice lasts for this visit.
    }
  }

  function setFilter(key: 'state' | 'categoryId', value: string) {
    const next = new URLSearchParams(params);
    if (value && !(key === 'state' && value === 'OPEN')) next.set(key, value);
    else next.delete(key);
    next.delete('page');
    setParams(next);
  }

  return (
    <>
      <ThemedHero
        theme="hoilang"
        compact
        kicker="Mua sỉ · Báo giá kín"
        title="Sàn yêu cầu"
        tagline="Đơn về làng, cả làng cùng làm"
        stamp="Báo giá kín"
        lead="Yêu cầu đặt làm sỉ từ các Buyer, không bán lẻ."
      >
        {isBuyer && <HeroAction to="/mua-si/yeu-cau/moi">Đăng yêu cầu</HeroAction>}
      </ThemedHero>
      <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 pb-6 pt-2 sm:px-6 sm:pb-8">
        <VillageSpeaker
          initialItems={
            isOpenFirstPage && resource.status === 'ready' ? resource.data.items : undefined
          }
          waitForInitialItems={isOpenFirstPage && resource.status === 'loading'}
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
              <>
                <div
                  role="group"
                  aria-label="Kiểu xem"
                  className="flex w-fit max-w-full flex-wrap rounded-pill border border-paper-edge bg-paper-light p-1"
                >
                  {VIEWS.map(([value, label]) => (
                    <button
                      key={value}
                      type="button"
                      aria-pressed={view === value}
                      onClick={() => chooseView(value)}
                      className={cn(
                        'min-h-touch rounded-pill px-4 text-sm font-medium motion-safe:transition-colors motion-safe:duration-fast',
                        view === value ? 'bg-brand text-white' : 'text-ink hover:bg-brand-50',
                      )}
                    >
                      {label}
                    </button>
                  ))}
                </div>
                {view === 'board' && <NoticeBoard items={resource.data.items} now={now} />}
                {view === 'river' && <DeadlineRiver items={resource.data.items} now={now} />}
                {view === 'list' && (
                  <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                    {resource.data.items.map((item) => (
                      <RequestCard key={item.id} item={item} />
                    ))}
                  </ul>
                )}
              </>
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
    </>
  );
}
