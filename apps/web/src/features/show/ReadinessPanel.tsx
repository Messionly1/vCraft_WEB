// "Quạt hoàn thiện" và "Khách sẽ thấy" (đợt UX 37, SCR-21). Quạt 12 nan: nan bắt buộc dán giấy son,
// nan nên có dán giấy dó; nan còn thiếu chỉ có khung nét đứt. Rê chuột / focus một mục trong danh sách
// thì nan tương ứng sáng lên. Quạt là trang trí (aria-hidden), danh sách mới là nội dung.
import { useState, type MouseEvent } from 'react';
import { Link, type To } from 'react-router-dom';
import { ImageFrame } from '../../shared/ui';
import { cn } from '../../shared/ui/cn';
import { readinessRibs, readinessVerdict, type Rib, type TabId } from './readiness';
import type { Showroom } from './showroomForm';
import './readinessFan.css';

const SPREAD = 150;

function point(angle: number, radius: number) {
  const radians = ((angle - 90) * Math.PI) / 180;
  return `${(100 + radius * Math.cos(radians)).toFixed(2)} ${(104 + radius * Math.sin(radians)).toFixed(2)}`;
}

function panel(index: number, count: number) {
  const step = SPREAD / count;
  const from = -SPREAD / 2 + index * step;
  return `M100 104L${point(from + 0.6, 92)}A92 92 0 0 1 ${point(from + step - 0.6, 92)}Z`;
}

function ReadinessFan({ ribs, focus }: { ribs: Rib[]; focus?: string }) {
  return (
    <svg aria-hidden="true" viewBox="0 0 200 112" className="vc-ready-fan">
      {ribs.map((rib, i) => (
        <path
          key={rib.id}
          d={panel(i, ribs.length)}
          className={cn(
            'vc-ready-fan-panel',
            rib.done && (rib.required ? 'is-required' : 'is-done'),
            focus === rib.id && 'is-focus',
          )}
          style={{ transitionDelay: `${i * 40}ms` }}
        />
      ))}
      {ribs.map((_, i) => {
        const angle = -SPREAD / 2 + (i * SPREAD) / ribs.length;
        return <path key={i} d={`M100 104L${point(angle, 96)}`} className="vc-ready-fan-stick" />;
      })}
      <path d={`M100 104L${point(SPREAD / 2, 96)}`} className="vc-ready-fan-stick" />
      <circle cx="100" cy="104" r="6" className="vc-ready-fan-hub" />
    </svg>
  );
}

export function ReadinessPanel({
  showroom,
  linkFor,
}: {
  showroom: Showroom;
  /** Link to a tab of the editor, with the unsaved-changes guard of the page. */
  linkFor: (tab: TabId) => { to: To; onClick: (event: MouseEvent) => void };
}) {
  const ribs = readinessRibs(showroom);
  const [focus, setFocus] = useState<string>();
  const done = ribs.filter((rib) => rib.done).length;
  const groups = [
    { title: 'Bắt buộc để công khai', items: ribs.filter((rib) => rib.required) },
    { title: 'Nên có để khách tin', items: ribs.filter((rib) => !rib.required) },
  ];
  const cover =
    showroom.coverImage && !showroom.coverImage.isPrivate ? showroom.coverImage : undefined;
  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,1fr)_15rem]">
      <section aria-labelledby="vc-ready-title" className="grid content-start gap-3">
        <div className="grid items-center gap-4 sm:grid-cols-[12rem_minmax(0,1fr)]">
          <ReadinessFan ribs={ribs} focus={focus} />
          <div>
            <h2 id="vc-ready-title" className="font-display text-xl font-bold text-brand-dark">
              Quạt hoàn thiện showroom
            </h2>
            <p className="font-display text-3xl font-bold tabular-nums text-ink">
              {done}
              <span className="text-lg text-ink-muted">/{ribs.length} nan</span>
            </p>
            <p className="text-sm text-ink-muted">{readinessVerdict(ribs)}</p>
          </div>
        </div>
        <div className="grid gap-3 sm:grid-cols-2">
          {groups.map((group) => (
            <div key={group.title}>
              <h3 className="mb-1 text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted">
                {group.title}
              </h3>
              <ul className="grid">
                {group.items.map((rib) => {
                  const link = linkFor(rib.tab);
                  return (
                    <li key={rib.id}>
                      <Link
                        {...link}
                        onMouseEnter={() => setFocus(rib.id)}
                        onMouseLeave={() => setFocus(undefined)}
                        onFocus={() => setFocus(rib.id)}
                        onBlur={() => setFocus(undefined)}
                        className={cn(
                          'flex min-h-touch items-center gap-2 rounded-control px-2 text-sm hover:bg-brand-50',
                          rib.done ? 'text-ink' : 'font-semibold text-brand-dark',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cn(
                            'grid h-5 w-5 shrink-0 place-items-center rounded-full border text-[0.7rem]',
                            rib.done
                              ? rib.required
                                ? 'border-accent bg-accent text-paper-light'
                                : 'border-brand bg-brand text-paper-light'
                              : 'border-dashed border-ink-faint',
                          )}
                        >
                          {rib.done ? '✓' : ''}
                        </span>
                        <span className="min-w-0 flex-1">{rib.label}</span>
                        <span className="sr-only">{rib.done ? ': đã có' : ': còn thiếu'}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </div>
      </section>
      <section aria-labelledby="vc-ready-preview" className="grid content-start gap-2">
        <h2
          id="vc-ready-preview"
          className="text-xs font-semibold uppercase tracking-[0.12em] text-ink-muted"
        >
          Khách sẽ thấy
        </h2>
        <div className="overflow-hidden rounded-card border border-paper-edge bg-paper-light shadow-sm">
          {cover ? (
            <ImageFrame image={cover} variant="medium" ratio="16/9" alt="" sizes="15rem" />
          ) : (
            <div className="grid aspect-video place-items-center bg-paper-dark px-4 text-center text-xs text-ink-muted">
              Chưa có ảnh bìa: khách chỉ thấy khung trống
            </div>
          )}
          <div className="grid gap-1 p-3">
            <p className="font-display text-lg font-bold leading-tight">
              {showroom.name || 'Tên hộ'}
            </p>
            {showroom.address && <p className="text-xs text-ink-muted">{showroom.address}</p>}
            {showroom.categories.length > 0 && (
              <ul className="flex flex-wrap gap-1 pt-1">
                {showroom.categories.slice(0, 3).map((category) => (
                  <li
                    key={category.id}
                    className="rounded-pill bg-brand-50 px-2 text-[0.7rem] font-semibold text-brand-dark"
                  >
                    {category.name}
                  </li>
                ))}
              </ul>
            )}
            <p className="line-clamp-3 pt-1 text-xs text-ink">
              {showroom.story?.trim() || 'Chưa có câu chuyện làm nghề.'}
            </p>
            <p className="pt-1 text-[0.7rem] text-ink-muted">
              {showroom.gallery.length} ảnh · {showroom.certificates.length} chứng nhận ·{' '}
              {showroom.artisans.length} nghệ nhân
            </p>
          </div>
        </div>
        <p className="text-xs text-ink-muted">
          Xem trước theo bản đã lưu, cập nhật ngay sau mỗi lần lưu.
        </p>
      </section>
    </div>
  );
}
