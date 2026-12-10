import { useCallback, useEffect, useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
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

  return (
    <Page title="Hàng chờ duyệt hồ sơ">
      <div className={panel + ' grid gap-4 sm:grid-cols-[minmax(12rem,1fr)_2fr]'}>
        <label className="space-y-1">
          <span className="block font-medium">Trạng thái hồ sơ</span>
          <select
            value={status}
            className={input}
            onChange={(e) => updateQuery(e.target.value as FilterStatus, text, 1)}
          >
            {filters.map((value) => (
              <option key={value} value={value}>
                {value === 'ALL' ? 'Tất cả' : statusLabels[value]}
              </option>
            ))}
          </select>
        </label>
        <label className="space-y-1">
          <span className="block font-medium">Tìm theo tên chủ hộ hoặc email</span>
          <input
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
                  {data.items.map((row) => (
                    <tr className="border-b border-paper-dark" key={row.id}>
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
                      <td className="px-3 py-3">{formatDateTimeVN(row.submittedAt)}</td>
                      <td className="px-3 py-3">{row.submissionCount}</td>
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
