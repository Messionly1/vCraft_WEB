import { useCallback, useEffect, useRef, useState, type DragEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/auth/AuthProvider';
import type { Schemas } from '../../../shared/api/client';
import { formatVnd } from '../../../shared/lib/format';
import { take } from '../../../shared/lib/prefetch';
import {
  BOOK_MAX,
  parseBook,
  sampleBook,
  useSampleBook,
  type AddResult,
  type Sample,
} from '../../../shared/lib/sampleBook';
import { Button, ImageFrame, cn } from '../../../shared/ui';
import { getProduct, productKey } from '../api';
import { canRequestQuoteFromProduct } from '../productQuoteAction';
import './fanWall.css';

// Sổ mẫu: floating book (drop target) + side panel with the list, a comparison table and
// "one quote request for the whole book". See shared/lib/sampleBook.ts for the rules.

export const SAMPLE_MIME = 'application/x-vcraft-sample';
const DOCK_ID = 'vc-sample-dock';
const EVENT = 'vc-sample-book';

interface BookEvent {
  result: AddResult | 'removed';
  name: string;
}

function announce(detail: BookEvent) {
  window.dispatchEvent(new CustomEvent<BookEvent>(EVENT, { detail }));
}

const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** A copy of the fan flies from the wall into the book. */
function flyToBook(source: Element | null) {
  const dock = document.getElementById(DOCK_ID);
  const leaf = source?.closest('[data-fan], .vc-feature')?.querySelector('.vc-leaf-photo');
  if (!dock || !leaf || reducedMotion() || !('animate' in leaf)) return;
  const from = leaf.getBoundingClientRect();
  const to = dock.getBoundingClientRect();
  const ghost = leaf.cloneNode(true) as HTMLElement;
  ghost.classList.add('vc-fly');
  Object.assign(ghost.style, {
    left: `${from.left}px`,
    top: `${from.top}px`,
    width: `${from.width}px`,
    height: `${from.height}px`,
    viewTransitionName: 'none',
  });
  // The clone keeps the fan clip through the inherited custom property.
  const wall = leaf.closest('.vc-wall, .vc-feature') as HTMLElement | null;
  // A cut-out fan (cutout.ts) is already fan-shaped and keeps no clip.
  if (wall && !leaf.closest('.is-cutout'))
    ghost.style.setProperty('clip-path', getComputedStyle(wall).getPropertyValue('--fan-clip'));
  document.body.append(ghost);
  const dx = to.left + to.width / 2 - (from.left + from.width / 2);
  const dy = to.top + to.height / 2 - (from.top + from.height / 2);
  const scale = Math.min(0.9, (to.width * 0.9) / from.width);
  ghost
    .animate(
      [
        { transform: 'translate(0, 0) rotate(0) scale(1)', opacity: 1 },
        {
          transform: `translate(${dx * 0.45}px, ${dy * 0.2 - 80}px) rotate(-14deg) scale(${(1 + scale) / 2})`,
          opacity: 1,
          offset: 0.45,
        },
        { transform: `translate(${dx}px, ${dy}px) rotate(12deg) scale(${scale})`, opacity: 0.2 },
      ],
      { duration: 720, easing: 'cubic-bezier(0.45, 0, 0.2, 1)' },
    )
    .finished.finally(() => ghost.remove());
}

/** Add or remove one sample; the fan flies to the book when added. */
export function toggleSample(sample: Sample, source?: Element | null) {
  if (sampleBook.has(sample.id)) {
    sampleBook.remove(sample.id);
    announce({ result: 'removed', name: sample.name });
    return;
  }
  const result = sampleBook.add(sample);
  if (result === 'added') flyToBook(source ?? null);
  announce({ result, name: sample.name });
}

function BookIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <rect x="6" y="4" width="21" height="24" rx="2" fill="#f2e6cf" />
      <rect x="6" y="4" width="5" height="24" rx="1.5" fill="#b3261e" />
      {[8, 12.5, 17, 21.5, 26].map((y) => (
        <circle key={y} cx="8.5" cy={y - 1} r="0.9" fill="#f7f1e3" />
      ))}
      {/* small fan emblem on the cover */}
      <path d="M14 20 A 8 8 0 0 1 25 20 L 19.5 22.5 Z" fill="#a8733a" />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (-60 + i * 30) * (Math.PI / 180);
        return (
          <line
            key={i}
            x1="19.5"
            y1="22.5"
            x2={19.5 + 6 * Math.sin(a)}
            y2={22.5 - 6 * Math.cos(a)}
            stroke="#6e4622"
            strokeWidth="0.6"
          />
        );
      })}
    </svg>
  );
}

/** Small round button pinned on a fan's price tag: add to / remove from the book. */
export function SampleToggle({ sample, className }: { sample: Sample; className?: string }) {
  const book = useSampleBook();
  const inBook = book.some((s) => s.id === sample.id);
  return (
    <button
      type="button"
      aria-pressed={inBook}
      aria-label={inBook ? `Bỏ ${sample.name} khỏi sổ mẫu` : `Thêm ${sample.name} vào sổ mẫu`}
      title={inBook ? 'Đã có trong sổ mẫu' : 'Thêm vào sổ mẫu'}
      onClick={(event) => toggleSample(sample, event.currentTarget)}
      className={cn(
        'grid h-11 w-11 place-items-center rounded-full border shadow-card motion-safe:transition-colors motion-safe:duration-fast',
        inBook
          ? 'border-accent bg-accent text-white hover:bg-accent-dark'
          : 'border-paper-edge bg-paper-light text-brand-700 hover:bg-brand-50',
        className,
      )}
    >
      <svg
        viewBox="0 0 20 20"
        className="h-5 w-5"
        aria-hidden="true"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      >
        {inBook ? <path d="m5 10.5 3.2 3L15 6.5" /> : <path d="M10 4.5v11M4.5 10h11" />}
      </svg>
    </button>
  );
}

/** Full-width button for the detail page and the featured fan. */
export function SampleButton({ sample }: { sample: Sample }) {
  const book = useSampleBook();
  const inBook = book.some((s) => s.id === sample.id);
  return (
    <Button
      variant="secondary"
      aria-pressed={inBook}
      onClick={(event) => toggleSample(sample, event.currentTarget)}
      className="justify-self-start"
    >
      {inBook ? 'Đã có trong sổ mẫu · Bỏ ra' : 'Thêm vào sổ mẫu'}
    </Button>
  );
}

type Details = Record<string, Schemas['ProductPublic'] | null>;

function useDetails(book: Sample[], active: boolean) {
  const [details, setDetails] = useState<Details>({});
  const ids = book.map((s) => s.id).join(',');
  useEffect(() => {
    if (!active) return;
    let live = true;
    const missing = book.filter((s) => !(s.id in details));
    if (missing.length === 0) return;
    void Promise.all(
      missing.map((s) =>
        take(productKey(s.id), () => getProduct(s.id))
          .then((product) => [s.id, product] as const)
          .catch(() => [s.id, null] as const),
      ),
    ).then((loaded) => {
      if (live) setDetails((current) => ({ ...current, ...Object.fromEntries(loaded) }));
    });
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- reload only when the set of ids changes
  }, [ids, active]);
  return details;
}

function CompareTable({ book, details }: { book: Sample[]; details: Details }) {
  const prices = book.map((s) => s.price).filter((p): p is number => p !== null);
  const lowest = prices.length > 1 ? Math.min(...prices) : null;
  const cell = 'min-w-[9.5rem] border-b border-paper-edge p-2 align-top text-sm';
  const text = (value?: string | null) =>
    value?.trim() ? value : <span className="text-ink-muted">—</span>;
  const rows: Array<[string, (s: Sample) => React.ReactNode]> = [
    [
      'Giá tham khảo',
      (s) =>
        s.price === null ? (
          text(null)
        ) : (
          <span className="grid gap-1">
            <strong>{formatVnd(s.price)}</strong>
            {s.price === lowest && (
              <span className="w-fit rounded-pill bg-success-soft px-2 text-xs font-medium text-success">
                Thấp nhất
              </span>
            )}
          </span>
        ),
    ],
    ['Hộ làm', (s) => s.showroom],
    ['Phân loại', (s) => text(s.category)],
    ['Chất liệu', (s) => (s.id in details ? text(details[s.id]?.material) : '…')],
    ['Kích thước', (s) => (s.id in details ? text(details[s.id]?.dimensions) : '…')],
    [
      'Truy xuất',
      (s) => {
        if (!(s.id in details)) return '…';
        const batches = details[s.id]?.recentBatches ?? [];
        return batches.length > 0 ? (
          <Link to={`/lo/${encodeURIComponent(batches[0]!.code)}`} className="text-brand underline">
            {batches.length} lô có QR
          </Link>
        ) : (
          <span className="text-ink-muted">Chưa có lô</span>
        );
      },
    ],
  ];
  return (
    <div className="overflow-x-auto">
      <table className="w-full border-collapse text-left">
        <caption className="sr-only">So sánh các mẫu trong sổ</caption>
        <thead>
          <tr>
            <th scope="col" className="sr-only">
              Tiêu chí
            </th>
            {book.map((s) => (
              <th key={s.id} scope="col" className={cn(cell, 'font-normal')}>
                <ImageFrame
                  image={s.image}
                  alt={s.name}
                  ratio="1/1"
                  fit="contain"
                  className="rounded-control"
                />
                <Link
                  to={`/san-pham/${encodeURIComponent(s.id)}`}
                  className="mt-2 line-clamp-2 font-semibold hover:underline"
                >
                  {s.name}
                </Link>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map(([label, value]) => (
            <tr key={label}>
              <th scope="row" className={cn(cell, 'min-w-[6.5rem] font-medium text-ink-muted')}>
                {label}
              </th>
              {book.map((s) => (
                <td key={s.id} className={cell}>
                  {value(s)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** The book on the corner of product pages: drop target, counter and the panel. */
export function SampleBookDock() {
  const book = useSampleBook();
  const { status, user } = useAuth();
  const navigate = useNavigate();
  const dialog = useRef<HTMLDialogElement>(null);
  const dock = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [compare, setCompare] = useState(false);
  const [over, setOver] = useState(false);
  const [message, setMessage] = useState('');
  const details = useDetails(book, open && compare);
  const canQuote = canRequestQuoteFromProduct(status, user?.role ?? null);

  const bump = useCallback(() => {
    const node = dock.current;
    if (!node) return;
    node.classList.remove('is-bumped');
    void node.offsetWidth;
    node.classList.add('is-bumped');
  }, []);

  useEffect(() => {
    const onEvent = (event: Event) => {
      const { result, name } = (event as CustomEvent<BookEvent>).detail;
      if (result === 'added') {
        // Bump when the flying fan lands.
        window.setTimeout(bump, reducedMotion() ? 0 : 640);
        setMessage(`Đã thêm ${name} vào sổ mẫu.`);
      } else if (result === 'full')
        setMessage(`Sổ mẫu đã đủ ${BOOK_MAX} mẫu. Bỏ bớt một mẫu để thêm.`);
      else if (result === 'present') setMessage(`${name} đã có trong sổ mẫu.`);
      else setMessage(`Đã bỏ ${name} khỏi sổ mẫu.`);
    };
    window.addEventListener(EVENT, onEvent);
    return () => window.removeEventListener(EVENT, onEvent);
  }, [bump]);

  useEffect(() => {
    const node = dialog.current;
    if (!node) return;
    if (open && !node.open) node.showModal();
    if (!open && node.open) node.close();
  }, [open]);

  const accepts = (event: DragEvent) => event.dataTransfer.types.includes(SAMPLE_MIME);
  const onDrop = (event: DragEvent) => {
    setOver(false);
    if (!accepts(event)) return;
    event.preventDefault();
    const [sample] = parseBook(`[${event.dataTransfer.getData(SAMPLE_MIME)}]`);
    if (!sample) return;
    const result = sampleBook.add(sample);
    if (result === 'added') bump();
    announce({ result, name: sample.name });
  };

  const sendQuote = () => {
    const first = book[0];
    if (!first) return;
    setOpen(false);
    navigate(`/mua-si/yeu-cau/moi?referenceProductId=${encodeURIComponent(first.id)}&mau=so-mau`);
  };

  return (
    <>
      <div
        ref={dock}
        className={cn('vc-dock', over && 'is-over')}
        onDragEnter={(event) => accepts(event) && setOver(true)}
        onDragOver={(event) => {
          if (!accepts(event)) return;
          event.preventDefault();
          event.dataTransfer.dropEffect = 'copy';
        }}
        onDragLeave={() => setOver(false)}
        onDrop={onDrop}
        onAnimationEnd={(event) => event.currentTarget.classList.remove('is-bumped')}
      >
        {over && <span className="vc-dock-hint">Thả vào sổ mẫu</span>}
        <button
          id={DOCK_ID}
          type="button"
          className="vc-dock-button"
          onClick={() => setOpen(true)}
          aria-haspopup="dialog"
          aria-label={`Mở sổ mẫu, ${book.length} mẫu`}
          title="Sổ mẫu: kéo quạt thả vào đây, hoặc bấm + trên thẻ giá"
        >
          <BookIcon className="h-9 w-9" />
          {book.length > 0 && <span className="vc-dock-count">{book.length}</span>}
        </button>
      </div>
      <p role="status" className="sr-only">
        {message}
      </p>
      <dialog
        ref={dialog}
        className={cn('vc-book', compare && book.length > 1 && 'is-wide')}
        aria-labelledby="vc-book-title"
        onClose={() => setOpen(false)}
        onClick={(event) => event.target === event.currentTarget && setOpen(false)}
      >
        <div className="flex h-full min-h-0">
          <div className="vc-book-spine w-5 shrink-0" aria-hidden="true" />
          <div className="flex min-h-0 min-w-0 flex-1 flex-col">
            <header className="flex items-start justify-between gap-3 border-b border-paper-edge p-4">
              <div>
                <h2 id="vc-book-title" className="font-display text-2xl font-semibold">
                  Sổ mẫu
                </h2>
                <p className="text-sm text-ink-muted">
                  {book.length}/{BOOK_MAX} mẫu · lưu trên máy này
                </p>
              </div>
              <Button variant="ghost" onClick={() => setOpen(false)} aria-label="Đóng sổ mẫu">
                ✕
              </Button>
            </header>
            {book.length === 0 ? (
              <div className="grid flex-1 place-content-center gap-3 p-6 text-center">
                <BookIcon className="mx-auto h-20 w-20 opacity-80" />
                <p className="font-medium">Sổ còn trống</p>
                <p className="max-w-xs text-sm text-ink-muted">
                  Kéo một chiếc quạt trên tường thả vào sổ, hoặc bấm nút + trên thẻ giá. Gom đủ mẫu
                  rồi gửi một yêu cầu báo giá cho cả sổ.
                </p>
              </div>
            ) : (
              <>
                {book.length > 1 && (
                  <div className="flex gap-2 px-4 pt-3" role="group" aria-label="Cách xem">
                    <Button
                      variant={compare ? 'secondary' : 'primary'}
                      size="sm"
                      aria-pressed={!compare}
                      onClick={() => setCompare(false)}
                    >
                      Danh sách
                    </Button>
                    <Button
                      variant={compare ? 'primary' : 'secondary'}
                      size="sm"
                      aria-pressed={compare}
                      onClick={() => setCompare(true)}
                    >
                      So sánh
                    </Button>
                  </div>
                )}
                <div className="min-h-0 flex-1 overflow-y-auto p-4">
                  {compare && book.length > 1 ? (
                    <CompareTable book={book} details={details} />
                  ) : (
                    <ol className="grid gap-3">
                      {book.map((s, i) => (
                        <li
                          key={s.id}
                          className="grid grid-cols-[4.5rem_minmax(0,1fr)_auto] items-center gap-3 rounded-card border border-paper-edge bg-paper-light p-2"
                        >
                          <ImageFrame
                            image={s.image}
                            alt={s.name}
                            ratio="1/1"
                            fit="contain"
                            className="rounded-control"
                          />
                          <div className="min-w-0">
                            <p className="text-xs text-ink-muted">Mẫu {i + 1}</p>
                            <Link
                              to={`/san-pham/${encodeURIComponent(s.id)}`}
                              onClick={() => setOpen(false)}
                              className="line-clamp-2 font-semibold hover:underline"
                            >
                              {s.name}
                            </Link>
                            <p className="truncate text-sm text-ink-muted">
                              {s.price !== null && (
                                <strong className="text-ink">{formatVnd(s.price)}</strong>
                              )}{' '}
                              · {s.showroom}
                            </p>
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => toggleSample(s)}
                            aria-label={`Bỏ ${s.name} khỏi sổ mẫu`}
                          >
                            Bỏ
                          </Button>
                        </li>
                      ))}
                    </ol>
                  )}
                </div>
                <footer className="grid gap-2 border-t border-paper-edge p-4">
                  {canQuote ? (
                    <Button onClick={sendQuote}>Gửi yêu cầu báo giá cho cả sổ</Button>
                  ) : (
                    status === 'authenticated' && (
                      <p className="text-sm text-ink-muted">
                        Chỉ tài khoản Người mua gửi được yêu cầu báo giá.
                      </p>
                    )
                  )}
                  <Button
                    variant="secondary"
                    onClick={() => {
                      setOpen(false);
                      navigate('/treo-thu');
                    }}
                  >
                    Treo thử vào không gian của bạn
                  </Button>
                  <Button variant="ghost" onClick={() => sampleBook.clear()}>
                    Xóa cả sổ
                  </Button>
                </footer>
              </>
            )}
          </div>
        </div>
      </dialog>
    </>
  );
}
