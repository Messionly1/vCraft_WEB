import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate, useSearchParams } from 'react-router-dom';
import { cn } from '../../shared/ui/cn';
import { LONG_WAIT_DAYS, isTypingTarget, stepRow, waitingDays, waitingLabel } from './courtyard';
import { formatDateTimeVN } from '../../shared/lib/format';
import { listArtisanProfiles, type FilterStatus } from './api';
import {
  Badge,
  input,
  Page,
  panel,
  RequestStatus,
  secondary,
  statusLabels,
  useRequest,
} from './ui';

const filters: FilterStatus[] = ['PENDING', 'APPROVED', 'REJECTED', 'ALL'];

// One light request per chip (page 1, only meta.total), so each chip says how many profiles it holds.
async function loadCounts(signal: AbortSignal) {
  const totals = await Promise.all(
    filters.map((status) => listArtisanProfiles({ status }, signal).then((r) => r.meta.total)),
  );
  return Object.fromEntries(filters.map((status, i) => [status, totals[i]!])) as Record<
    FilterStatus,
    number
  >;
}
const columns = [
  'Tên chủ hộ',
  'Email',
  'Số CCCD',
  'Địa chỉ xưởng',
  'Thời điểm nộp',
  'Số lần nộp',
  'Trạng thái',
];

export default function QueuePage() {
  const [params, setParams] = useSearchParams();
  const location = useLocation();
  const status = filters.find((value) => value === params.get('status')) ?? 'PENDING';
  const keyword = (params.get('q') ?? '').slice(0, 100);
  const n = Number(params.get('page'));
  const page = Number.isSafeInteger(n) && n > 0 ? n : 1;
  const [draft, setDraft] = useState({ key: location.key, text: keyword });
  // Discard any uncommitted search when navigating back or forward.
  if (draft.key !== location.key) setDraft({ key: location.key, text: keyword });
  const text = draft.text;

  const updateQuery = useCallback(
    (nextStatus: FilterStatus, q: string, nextPage: number) => {
      const next = new URLSearchParams(params);
      if (nextStatus === 'PENDING') next.delete('status');
      else next.set('status', nextStatus);
      if (q) next.set('q', q);
      else next.delete('q');
      if (nextPage === 1) next.delete('page');
      else next.set('page', String(nextPage));
      setParams(next);
    },
    [params, setParams],
  );

  useEffect(() => {
    if (text === keyword) return;
    const timer = window.setTimeout(() => updateQuery(status, text, 1), 300);
    return () => window.clearTimeout(timer);
  }, [text, keyword, status, updateQuery]);

  const load = useCallback(
    (signal: AbortSignal) => listArtisanProfiles({ status, q: keyword, page }, signal),
    [status, keyword, page],
  );
  const { data, error, reload } = useRequest(load);
  const pages = data ? Math.max(1, Math.ceil(data.meta.total / data.meta.pageSize)) : 1;
  const { data: counts } = useRequest(loadCounts);
  const navigate = useNavigate();
  const search = useRef<HTMLInputElement>(null);
  const rows = useRef<(HTMLTableRowElement | null)[]>([]);
  const [active, setActive] = useState(-1);
  const items = data?.items;
  useEffect(() => setActive(-1), [items]);

  // Gmail-style keys for a long queue: J / K pick a profile, Enter opens it, / jumps to the search box.
  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      if (event.altKey || event.ctrlKey || event.metaKey || isTypingTarget(event.target)) return;
      const length = items?.length ?? 0;
      if (event.key === '/') {
        event.preventDefault();
        search.current?.focus();
      } else if (event.key === 'j' || event.key === 'k') {
        const next = stepRow(active, event.key === 'j' ? 1 : -1, length);
        setActive(next);
        rows.current[next]?.scrollIntoView({ block: 'nearest' });
      } else if (event.key === 'Enter' && items && active >= 0 && event.target === document.body) {
        navigate(`/quan-tri/ho-so/${encodeURIComponent(items[active]!.id)}`, {
          state: { queueSearch: location.search },
        });
      }
    }
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
  }, [active, items, location.search, navigate]);

  return (
    <Page title="Hàng chờ duyệt hồ sơ">
      <div className={panel + ' grid gap-4'}>
        <nav aria-label="Trạng thái hồ sơ" className="-mx-1 overflow-x-auto px-1">
          <ul className="flex w-max gap-2 sm:w-auto sm:flex-wrap">
            {filters.map((value) => {
              const current = value === status;
              return (
                <li key={value}>
                  <button
                    type="button"
                    aria-pressed={current}
                    onClick={() => updateQuery(value, text, 1)}
                    className={cn(
                      'inline-flex min-h-touch items-center gap-2 whitespace-nowrap rounded-pill border px-4 text-sm font-semibold motion-safe:transition-colors',
                      current
                        ? 'border-brand bg-brand text-paper-light'
                        : 'border-paper-edge bg-paper-light text-ink-muted hover:border-brand hover:text-brand',
                    )}
                  >
                    {value === 'ALL' ? 'Tất cả' : statusLabels[value]}
                    {counts && (
                      <span
                        className={cn(
                          'rounded-pill px-1.5 text-xs tabular-nums',
                          current ? 'bg-paper-light/25' : 'bg-paper-dark',
                        )}
                      >
                        {counts[value]}
                      </span>
                    )}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <label className="space-y-1">
          <span className="block font-medium">Tìm theo tên chủ hộ hoặc email</span>
          <input
            ref={search}
            type="search"
            className={input}
            value={text}
            maxLength={100}
            onChange={(e) => setDraft({ key: location.key, text: e.target.value })}
          />
        </label>
      </div>
      {data ? (
        <section className={panel}>
          {data.items.length ? (
            <div className="overflow-x-auto">
              <p className="mb-2 hidden text-xs text-ink-muted lg:block">
                Phím tắt: <kbd className="rounded border border-paper-edge px-1">J</kbd> /{' '}
                <kbd className="rounded border border-paper-edge px-1">K</kbd> chọn hồ sơ ·{' '}
                <kbd className="rounded border border-paper-edge px-1">Enter</kbd> mở ·{' '}
                <kbd className="rounded border border-paper-edge px-1">/</kbd> tìm kiếm
              </p>
              <table className="w-full text-left text-sm">
                <caption className="sr-only">Danh sách hồ sơ xét duyệt</caption>
                <thead className="border-b border-paper-dark bg-paper">
                  <tr>
                    {columns.map((label) => (
                      <th key={label} className="px-3 py-2" scope="col">
                        {label}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {data.items.map((row, index) => (
                    <tr
                      ref={(el) => {
                        rows.current[index] = el;
                      }}
                      aria-current={index === active ? 'true' : undefined}
                      className={cn(
                        'border-b border-paper-dark',
                        index === active &&
                          'bg-brand-50 outline outline-2 -outline-offset-2 outline-brand',
                      )}
                      key={row.id}
                    >
                      <th scope="row" className="px-3 py-3">
                        <Link
                          className="inline-flex min-h-touch items-center text-brand-dark underline"
                          state={{ queueSearch: location.search }}
                          to={`/quan-tri/ho-so/${encodeURIComponent(row.id)}`}
                        >
                          {row.ownerName}
                        </Link>
                      </th>
                      <td className="px-3 py-3">{row.email}</td>
                      <td className="px-3 py-3">{row.nationalIdMasked}</td>
                      <td className="px-3 py-3">{row.workshopAddress}</td>
                      <td className="px-3 py-3">
                        {formatDateTimeVN(row.submittedAt)}
                        {row.status === 'PENDING' &&
                          (() => {
                            const days = waitingDays(row.submittedAt);
                            return (
                              <span
                                className={cn(
                                  'mt-1 block w-fit rounded-pill px-2 text-xs font-semibold',
                                  days >= LONG_WAIT_DAYS
                                    ? 'bg-accent text-paper-light'
                                    : 'bg-paper-dark text-ink-muted',
                                )}
                              >
                                {waitingLabel(days)}
                              </span>
                            );
                          })()}
                      </td>
                      <td className="px-3 py-3">
                        {row.submissionCount}
                        {row.submissionCount > 1 && (
                          <span className="mt-1 block w-fit whitespace-nowrap rounded-pill bg-cham-soft px-2 text-xs font-semibold text-cham">
                            Nộp lại
                          </span>
                        )}
                      </td>
                      <td className="px-3 py-3">
                        <Badge status={row.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <p>Không tìm thấy hồ sơ trên trang này.</p>
          )}
          <nav aria-label="Phân trang hồ sơ" className="mt-4 flex flex-wrap items-center gap-3">
            <p className="mr-auto text-sm text-ink-muted">
              {data.meta.total} hồ sơ · Trang {page}
              {page <= pages && ` / ${pages}`}
            </p>
            <button
              className={secondary}
              disabled={page === 1}
              onClick={() => updateQuery(status, text, Math.min(page - 1, pages))}
            >
              Trang trước
            </button>
            <button
              className={secondary}
              disabled={page >= pages}
              onClick={() => updateQuery(status, text, page + 1)}
            >
              Trang sau
            </button>
          </nav>
        </section>
      ) : (
        <RequestStatus error={error} reload={reload} />
      )}
    </Page>
  );
}
