// Trang giữ chỗ cho màn hình chưa làm (TASK-SYS-03). Người phụ trách thay bằng trang thật, tải lười.
import { useParams } from 'react-router-dom';

interface Props {
  scr: string;
  title: string;
  owner: string;
  task?: string;
}

export function PlaceholderPage({ scr, title, owner, task }: Props) {
  const params = useParams();
  const entries = Object.entries(params).filter(([k]) => k !== '*');
  return (
    <section className="mx-auto max-w-3xl px-4 py-10">
      <p className="text-sm uppercase tracking-wide text-accent">{scr}</p>
      <h1 className="mt-1 font-display text-2xl font-semibold text-brand-dark">{title}</h1>
      <p className="mt-4 text-ink-muted">
        Màn hình đang được xây dựng. Phụ trách: {owner}
        {task ? ` · ${task}` : ''}
      </p>
      {entries.length > 0 && (
        <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-sm">
          {entries.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="font-medium">{k}</dt>
              <dd className="break-all">{v}</dd>
            </div>
          ))}
        </dl>
      )}
    </section>
  );
}
