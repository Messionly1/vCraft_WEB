import {
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type PointerEvent,
} from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../../shared/auth/AuthProvider';
import { useSampleBook, type Sample } from '../../../shared/lib/sampleBook';
import { Button, ButtonLink, EmptyState, PageHeader, cn } from '../../../shared/ui';
import { canRequestQuoteFromProduct } from '../productQuoteAction';
import { BACKDROPS, backdropUrl, drawBackdrop, type BackdropId } from './backdrops';
import {
  FAN_RATIO,
  FAN_VIEW,
  HANG_POINT,
  LEAF_BOX,
  LEAF_PATH,
  PLEAT_PATHS,
  RIBS,
  RIVET,
  TASSEL,
  coverRect,
} from './fanArt';
import {
  arrangeArc,
  arrangeRow,
  bringToFront,
  clampPlaced,
  cycleSamples,
  placedBox,
  type Placed,
} from './tryon';
import './tryon.css';

const BAMBOO = '#c99a5f';
const GUARD = '#7a4d26';
const PAPER = '#efe2c4';
const TASSEL_RED = '#b0352a';

/** Photo shown on a sample's fan leaf (medium size), or null for a plain paper leaf. */
function leafPhoto(sample: Sample) {
  return sample.image && !sample.image.isPrivate ? sample.image.urls.medium : null;
}

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** One whole folding fan: the product photo on the leaf, ribs, guards, rivet and tassel. */
function FanArt({ src, tassel = true }: { src: string | null; tassel?: boolean }) {
  const clip = `vc-tryon-leaf-${useId().replace(/:/g, '')}`;
  return (
    <svg
      className="vc-tryon-art"
      viewBox={`0 0 ${FAN_VIEW.w} ${FAN_VIEW.h}`}
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <clipPath id={clip}>
          <path d={LEAF_PATH} />
        </clipPath>
      </defs>
      {RIBS.filter((rib) => !rib.guard).map((rib, i) => (
        <line
          key={i}
          x1={rib.from.x}
          y1={rib.from.y}
          x2={rib.to.x}
          y2={rib.to.y}
          stroke={BAMBOO}
          strokeWidth={2.4}
          strokeLinecap="round"
        />
      ))}
      <path d={LEAF_PATH} fill={PAPER} />
      <g clipPath={`url(#${clip})`}>
        {src && (
          <image
            href={src}
            x={LEAF_BOX.x}
            y={LEAF_BOX.y}
            width={LEAF_BOX.w}
            height={LEAF_BOX.h}
            preserveAspectRatio="xMidYMid slice"
          />
        )}
        {PLEAT_PATHS.map((pleat, i) => (
          <path
            key={i}
            d={pleat.d}
            fill={pleat.shade ? 'rgba(50,25,5,0.13)' : 'rgba(255,250,235,0.1)'}
          />
        ))}
      </g>
      <path d={LEAF_PATH} fill="none" stroke="rgba(70,40,15,0.55)" strokeWidth={0.8} />
      {RIBS.filter((rib) => rib.guard).map((rib, i) => (
        <line
          key={i}
          x1={rib.from.x}
          y1={rib.from.y}
          x2={rib.to.x}
          y2={rib.to.y}
          stroke={GUARD}
          strokeWidth={4}
          strokeLinecap="round"
        />
      ))}
      {tassel && (
        <g>
          <line
            x1={TASSEL.x}
            y1={TASSEL.top}
            x2={TASSEL.x}
            y2={TASSEL.knot}
            stroke={TASSEL_RED}
            strokeWidth={1.2}
          />
          <circle cx={TASSEL.x} cy={TASSEL.knot} r={2.2} fill={TASSEL_RED} />
          <path
            d={`M${TASSEL.x - 2.4} ${TASSEL.knot + 1.5}L${TASSEL.x - 3.4} ${TASSEL.end}L${TASSEL.x + 3.4} ${TASSEL.end}L${TASSEL.x + 2.4} ${TASSEL.knot + 1.5}Z`}
            fill={TASSEL_RED}
          />
        </g>
      )}
      <circle cx={RIVET.x} cy={RIVET.y} r={RIVET.r} fill="#6b4520" />
      <circle cx={RIVET.x} cy={RIVET.y} r={RIVET.r * 0.45} fill="#e8c98c" />
    </svg>
  );
}

/** The same fan on a canvas, centred on the origin, `width` px wide. */
function drawFan(
  ctx: CanvasRenderingContext2D,
  img: HTMLImageElement | null,
  width: number,
  tassel: boolean,
) {
  const scale = width / FAN_VIEW.w;
  ctx.save();
  ctx.scale(scale, scale);
  ctx.translate(-FAN_VIEW.w / 2, -FAN_VIEW.h / 2);
  ctx.lineCap = 'round';
  const line = (rib: (typeof RIBS)[number], color: string, w: number) => {
    ctx.strokeStyle = color;
    ctx.lineWidth = w;
    ctx.beginPath();
    ctx.moveTo(rib.from.x, rib.from.y);
    ctx.lineTo(rib.to.x, rib.to.y);
    ctx.stroke();
  };
  RIBS.filter((rib) => !rib.guard).forEach((rib) => line(rib, BAMBOO, 2.4));
  const leaf = new Path2D(LEAF_PATH);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.35)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = PAPER;
  ctx.fill(leaf);
  ctx.restore();
  ctx.save();
  ctx.clip(leaf);
  if (img) {
    const r = coverRect(img.naturalWidth, img.naturalHeight, LEAF_BOX);
    ctx.drawImage(img, r.sx, r.sy, r.sw, r.sh, LEAF_BOX.x, LEAF_BOX.y, LEAF_BOX.w, LEAF_BOX.h);
  }
  for (const pleat of PLEAT_PATHS) {
    ctx.fillStyle = pleat.shade ? 'rgba(50,25,5,0.13)' : 'rgba(255,250,235,0.1)';
    ctx.fill(new Path2D(pleat.d));
  }
  ctx.restore();
  ctx.strokeStyle = 'rgba(70,40,15,0.55)';
  ctx.lineWidth = 0.8;
  ctx.stroke(leaf);
  RIBS.filter((rib) => rib.guard).forEach((rib) => line(rib, GUARD, 4));
  if (tassel) {
    ctx.strokeStyle = TASSEL_RED;
    ctx.lineWidth = 1.2;
    ctx.beginPath();
    ctx.moveTo(TASSEL.x, TASSEL.top);
    ctx.lineTo(TASSEL.x, TASSEL.knot);
    ctx.stroke();
    ctx.fillStyle = TASSEL_RED;
    ctx.beginPath();
    ctx.arc(TASSEL.x, TASSEL.knot, 2.2, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(TASSEL.x - 2.4, TASSEL.knot + 1.5);
    ctx.lineTo(TASSEL.x - 3.4, TASSEL.end);
    ctx.lineTo(TASSEL.x + 3.4, TASSEL.end);
    ctx.lineTo(TASSEL.x + 2.4, TASSEL.knot + 1.5);
    ctx.closePath();
    ctx.fill();
  }
  ctx.fillStyle = '#6b4520';
  ctx.beginPath();
  ctx.arc(RIVET.x, RIVET.y, RIVET.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e8c98c';
  ctx.beginPath();
  ctx.arc(RIVET.x, RIVET.y, RIVET.r * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/** A string can only hold a fan that hangs about upright; tilted fans are pinned to the wall. */
const hangsOnString = (item: Placed) => Math.abs(item.rot) <= 15;

let counter = 0;
const newKey = () => `f${Date.now().toString(36)}${(counter += 1)}`;

type Background =
  { kind: 'preset'; id: BackdropId } | { kind: 'photo'; url: string; aspect: number };

/** Draws the whole scene for the download. */
async function renderScene(
  background: Background,
  stageAspect: number,
  items: Placed[],
  book: Sample[],
  light: number,
  strings: boolean,
  caption: string,
) {
  const W = 1800;
  const H = Math.round(W / stageAspect);
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H + 70;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  if (background.kind === 'photo') {
    ctx.drawImage(await loadImage(background.url), 0, 0, W, H);
  } else {
    drawBackdrop(ctx, W, H, background.id);
  }
  const photos = new Map<string, HTMLImageElement | null>();
  for (const item of items) {
    const sample = book.find((s) => s.id === item.sampleId);
    if (!sample) continue;
    if (!photos.has(sample.id)) {
      const src = leafPhoto(sample);
      photos.set(sample.id, src ? await loadImage(src).catch(() => null) : null);
    }
    const box = placedBox(item, FAN_RATIO, W, H);
    ctx.save();
    ctx.translate(box.cx, box.cy);
    ctx.rotate((item.rot * Math.PI) / 180);
    const hangY = -box.height / 2 + (HANG_POINT.y / FAN_VIEW.h) * box.height;
    if (strings && hangsOnString(item)) {
      const nail = hangY - Math.max(24, box.height * 0.28);
      ctx.strokeStyle = 'rgba(60,40,20,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, hangY);
      ctx.lineTo(0, nail);
      ctx.stroke();
      ctx.fillStyle = '#5e3a1a';
      ctx.beginPath();
      ctx.arc(0, nail, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.filter = `brightness(${light})`;
    drawFan(ctx, photos.get(sample.id) ?? null, box.width, true);
    ctx.restore();
  }
  ctx.fillStyle = '#2b2118';
  ctx.fillRect(0, H, W, 70);
  ctx.fillStyle = '#f2e6cf';
  ctx.font = '600 24px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText('Phối cảnh treo thử · vCraft · Làng quạt Chàng Sơn', 28, H + 32);
  ctx.fillStyle = '#c9b99f';
  ctx.font = '18px "Be Vietnam Pro", system-ui, sans-serif';
  ctx.fillText(caption.slice(0, 150), 28, H + 58);
  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('blob'))), 'image/jpeg', 0.92),
  );
}

export default function TryOnPage() {
  const book = useSampleBook();
  const navigate = useNavigate();
  const { status, user } = useAuth();
  const canQuote = canRequestQuoteFromProduct(status, user?.role ?? null);
  const stage = useRef<HTMLDivElement>(null);
  const drag = useRef<{ key: string; x: number; y: number; ox: number; oy: number } | null>(null);
  const [background, setBackground] = useState<Background>({ kind: 'preset', id: 'voi' });
  const [presetUrl, setPresetUrl] = useState('');
  const [items, setItems] = useState<Placed[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [light, setLight] = useState(1);
  const [strings, setStrings] = useState(true);
  const [count, setCount] = useState(5);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  const stageAspect = background.kind === 'photo' ? background.aspect : 16 / 10;

  useEffect(() => {
    if (background.kind === 'preset') setPresetUrl(backdropUrl(background.id));
  }, [background]);

  // First visit: hang one of each sample in a row.
  const seeded = useRef(false);
  useEffect(() => {
    if (seeded.current || book.length === 0) return;
    seeded.current = true;
    // A single sample would fill the stage: no fan starts wider than a quarter of it.
    const row = arrangeRow(book.length, 0.5, 0.42, 0.84);
    setItems(
      book.map((sample, i) => ({
        key: newKey(),
        sampleId: sample.id,
        ...row[i]!,
        w: Math.min(row[i]!.w, 0.26),
      })),
    );
  }, [book]);

  // Revoke the uploaded photo's URL when it is replaced or the page closes.
  useEffect(() => {
    if (background.kind !== 'photo') return;
    const url = background.url;
    return () => URL.revokeObjectURL(url);
  }, [background]);

  const current = items.find((item) => item.key === selected) ?? null;
  const update = useCallback((key: string, change: Partial<Placed>) => {
    setItems((list) =>
      list.map((item) => (item.key === key ? clampPlaced({ ...item, ...change }) : item)),
    );
  }, []);

  function addSample(sample: Sample) {
    const key = newKey();
    setItems((list) => [
      ...list,
      clampPlaced({ key, sampleId: sample.id, x: 0.5, y: 0.42, w: 0.22, rot: 0 }),
    ]);
    setSelected(key);
  }

  /** Re-hang the whole set: `count` fans in a row or an arc, cycling through the samples. */
  function arrange(kind: 'row' | 'arc') {
    const onStage = [...new Set(items.map((item) => item.sampleId))];
    const ids = cycleSamples(
      onStage.length ? onStage : book.map((s) => s.id),
      current?.sampleId ?? null,
      count,
    );
    const spots =
      kind === 'row'
        ? arrangeRow(count, 0.5, current?.y ?? 0.42, 0.86)
        : arrangeArc(count, 0.5, 0.72, stageAspect, 0.26, 150);
    const placed = spots.map((spot, i) => ({ key: newKey(), sampleId: ids[i]!, ...spot }));
    setItems(placed);
    setSelected(null);
  }

  function onPhoto(file: File | undefined) {
    if (!file || !file.type.startsWith('image/')) return;
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      setBackground({ kind: 'photo', url, aspect: img.naturalWidth / img.naturalHeight });
      setMessage('Đã đặt ảnh của bạn làm nền. Ảnh chỉ nằm trên máy này.');
    };
    img.onerror = () => {
      URL.revokeObjectURL(url);
      setMessage('Không đọc được ảnh này, hãy thử ảnh JPG hoặc PNG khác.');
    };
    img.src = url;
  }

  function onPointerDown(event: PointerEvent<HTMLButtonElement>, item: Placed) {
    setSelected(item.key);
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = { key: item.key, x: event.clientX, y: event.clientY, ox: item.x, oy: item.y };
  }
  function onPointerMove(event: PointerEvent<HTMLButtonElement>) {
    const d = drag.current;
    const rect = stage.current?.getBoundingClientRect();
    if (!d || !rect) return;
    update(d.key, {
      x: d.ox + (event.clientX - d.x) / rect.width,
      y: d.oy + (event.clientY - d.y) / rect.height,
    });
  }
  function onKey(event: KeyboardEvent<HTMLButtonElement>, item: Placed) {
    const step = event.shiftKey ? 0.05 : 0.01;
    const moves: Record<string, Partial<Placed>> = {
      ArrowLeft: { x: item.x - step },
      ArrowRight: { x: item.x + step },
      ArrowUp: { y: item.y - step },
      ArrowDown: { y: item.y + step },
      '+': { w: item.w * 1.08 },
      '=': { w: item.w * 1.08 },
      '-': { w: item.w / 1.08 },
      '[': { rot: item.rot - 5 },
      ']': { rot: item.rot + 5 },
    };
    const move = moves[event.key];
    if (move) {
      event.preventDefault();
      update(item.key, move);
    } else if (event.key === 'Delete' || event.key === 'Backspace') {
      event.preventDefault();
      setItems((list) => list.filter((i) => i.key !== item.key));
      setSelected(null);
    }
  }

  async function download() {
    setBusy(true);
    setMessage('');
    try {
      const names = [...new Set(items.map((i) => book.find((s) => s.id === i.sampleId)?.name))]
        .filter(Boolean)
        .join(' · ');
      const blob = await renderScene(background, stageAspect, items, book, light, strings, names);
      const link = document.createElement('a');
      link.href = URL.createObjectURL(blob);
      link.download = 'vcraft-treo-thu-quat.jpg';
      link.click();
      window.setTimeout(() => URL.revokeObjectURL(link.href), 4000);
      setMessage('Đã tải ảnh phối cảnh.');
    } catch {
      setMessage('Không xuất được ảnh, vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  const sendQuote = () => {
    const first =
      items.map((i) => i.sampleId).find((id) => book.some((s) => s.id === id)) ?? book[0]?.id;
    if (first)
      navigate(`/mua-si/yeu-cau/moi?referenceProductId=${encodeURIComponent(first)}&mau=so-mau`);
  };

  const stageStyle = useMemo<CSSProperties>(
    () =>
      ({
        aspectRatio: String(stageAspect),
        backgroundImage: `url(${background.kind === 'photo' ? background.url : presetUrl})`,
        '--vc-tryon-light': light,
      }) as CSSProperties,
    [background, presetUrl, stageAspect, light],
  );

  if (book.length === 0) {
    return (
      <section className="mx-auto grid max-w-page gap-4 px-4 py-8 sm:px-6">
        <PageHeader
          title="Treo thử quạt"
          description="Ướm những mẫu quạt bạn thích vào không gian thật trước khi đặt sỉ."
        />
        <EmptyState
          title="Sổ mẫu còn trống"
          description="Thêm vài mẫu quạt vào sổ mẫu (nút + trên thẻ giá ở trang Sản phẩm) rồi quay lại để treo thử."
          action={<ButtonLink to="/san-pham">Xem mẫu quạt</ButtonLink>}
        />
      </section>
    );
  }

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title="Treo thử quạt"
        description="Ướm các mẫu trong sổ vào sảnh, sân khấu hay bức tường của bạn: kéo để dời, chỉnh cỡ và góc, rồi tải ảnh phối cảnh hoặc gửi yêu cầu báo giá."
        breadcrumbs={[{ label: 'Mẫu quạt', to: '/san-pham' }]}
      />
      <div className="grid min-w-0 gap-5 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0">
          <div
            ref={stage}
            className="vc-tryon-stage"
            style={stageStyle}
            onPointerDown={(event) => event.target === event.currentTarget && setSelected(null)}
            role="group"
            aria-label="Khung treo thử. Chọn một chiếc quạt rồi dùng phím mũi tên để dời, + và − để đổi cỡ, [ và ] để xoay, Delete để bỏ."
          >
            {items.map((item) => {
              const sample = book.find((s) => s.id === item.sampleId);
              if (!sample) return null;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={cn('vc-tryon-fan', item.key === selected && 'is-selected')}
                  style={{
                    left: `${item.x * 100}%`,
                    top: `${item.y * 100}%`,
                    width: `${item.w * 100}%`,
                    aspectRatio: String(FAN_RATIO),
                    transform: `translate(-50%, -50%) rotate(${item.rot}deg)`,
                  }}
                  aria-label={`${sample.name}, đang ở ${Math.round(item.x * 100)}% ngang, ${Math.round(item.y * 100)}% dọc`}
                  aria-pressed={item.key === selected}
                  onPointerDown={(event) => onPointerDown(event, item)}
                  onPointerMove={onPointerMove}
                  onPointerUp={() => (drag.current = null)}
                  onPointerCancel={() => (drag.current = null)}
                  onKeyDown={(event) => onKey(event, item)}
                  onFocus={() => setSelected(item.key)}
                >
                  {strings && hangsOnString(item) && (
                    <span className="vc-tryon-string" aria-hidden="true" />
                  )}
                  <FanArt src={leafPhoto(sample)} />
                </button>
              );
            })}
          </div>
          <p role="status" className="mt-2 min-h-5 text-sm text-ink-muted">
            {message ||
              'Mẹo: kéo quạt để dời; "Bày cả bộ" ở bảng bên cạnh xếp các mẫu thành hàng hoặc xòe vòng cung.'}
          </p>
        </div>

        <aside className="vc-tryon-panel">
          <fieldset>
            <legend>Nền</legend>
            <div className="vc-tryon-backdrops">
              {BACKDROPS.map((b) => (
                <button
                  key={b.id}
                  type="button"
                  className={cn(
                    'vc-tryon-backdrop',
                    `is-${b.id}`,
                    background.kind === 'preset' && background.id === b.id && 'is-on',
                  )}
                  aria-pressed={background.kind === 'preset' && background.id === b.id}
                  onClick={() => setBackground({ kind: 'preset', id: b.id })}
                >
                  {b.label}
                </button>
              ))}
            </div>
            <label className="vc-tryon-upload">
              <input
                type="file"
                accept="image/*"
                className="sr-only"
                onChange={(event) => onPhoto(event.target.files?.[0])}
              />
              <span>Dùng ảnh không gian của bạn</span>
              <small>Ảnh chỉ xử lý trên máy này, không gửi lên vCraft.</small>
            </label>
          </fieldset>

          <fieldset>
            <legend>Mẫu trong sổ</legend>
            <ul className="vc-tryon-samples">
              {book.map((sample) => (
                <li key={sample.id}>
                  <button
                    type="button"
                    onClick={() => addSample(sample)}
                    title={`Treo thêm ${sample.name}`}
                  >
                    <span className="vc-tryon-thumb" style={{ aspectRatio: String(FAN_RATIO) }}>
                      <FanArt src={leafPhoto(sample)} tassel={false} />
                    </span>
                    <span className="sr-only">Treo thêm {sample.name}</span>
                  </button>
                </li>
              ))}
            </ul>
          </fieldset>

          <fieldset disabled={!current}>
            <legend>
              {current
                ? (book.find((s) => s.id === current.sampleId)?.name ?? 'Quạt đang chọn')
                : 'Chọn một chiếc quạt'}
            </legend>
            <label className="vc-tryon-range">
              <span>Cỡ</span>
              <input
                type="range"
                min={5}
                max={80}
                value={Math.round((current?.w ?? 0.2) * 100)}
                onChange={(event) =>
                  current && update(current.key, { w: Number(event.target.value) / 100 })
                }
              />
            </label>
            <label className="vc-tryon-range">
              <span>Góc</span>
              <input
                type="range"
                min={-90}
                max={90}
                value={current?.rot ?? 0}
                onChange={(event) =>
                  current && update(current.key, { rot: Number(event.target.value) })
                }
              />
            </label>
            <div className="flex flex-wrap gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() =>
                  current &&
                  setItems((list) => [
                    ...list,
                    clampPlaced({
                      ...current,
                      key: newKey(),
                      x: current.x + 0.05,
                      y: current.y + 0.03,
                    }),
                  ])
                }
              >
                Nhân đôi
              </Button>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => current && setItems((list) => bringToFront(list, current.key))}
              >
                Lên trước
              </Button>
              <Button
                size="sm"
                variant="ghost"
                onClick={() => {
                  if (current) {
                    setItems((list) => list.filter((i) => i.key !== current.key));
                    setSelected(null);
                  }
                }}
              >
                Bỏ
              </Button>
            </div>
          </fieldset>

          <fieldset>
            <legend>Bày cả bộ</legend>
            <label className="vc-tryon-range">
              <span>Số chiếc</span>
              <input
                type="range"
                min={2}
                max={11}
                value={count}
                onChange={(event) => setCount(Number(event.target.value))}
              />
              <b>{count}</b>
            </label>
            <div className="flex flex-wrap gap-2">
              <Button size="sm" onClick={() => arrange('row')}>
                Xếp hàng
              </Button>
              <Button size="sm" onClick={() => arrange('arc')}>
                Xòe vòng cung
              </Button>
            </div>
          </fieldset>

          <fieldset>
            <legend>Hòa vào ảnh</legend>
            <label className="vc-tryon-range">
              <span>Ánh sáng</span>
              <input
                type="range"
                min={60}
                max={130}
                value={Math.round(light * 100)}
                onChange={(event) => setLight(Number(event.target.value) / 100)}
              />
            </label>
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                checked={strings}
                onChange={(event) => setStrings(event.target.checked)}
              />
              Dây treo và đinh
            </label>
          </fieldset>

          <div className="grid gap-2">
            <Button onClick={() => void download()} disabled={busy || items.length === 0}>
              {busy ? 'Đang xuất ảnh…' : 'Tải ảnh phối cảnh'}
            </Button>
            {canQuote ? (
              <Button variant="secondary" onClick={sendQuote}>
                Gửi yêu cầu báo giá với các mẫu này
              </Button>
            ) : (
              <p className="text-sm text-ink-muted">
                {status === 'authenticated' ? (
                  'Chỉ tài khoản Người mua gửi được yêu cầu báo giá.'
                ) : (
                  <>
                    <Link className="underline" to="/dang-nhap">
                      Đăng nhập
                    </Link>{' '}
                    bằng tài khoản Người mua để gửi yêu cầu báo giá với các mẫu này.
                  </>
                )}
              </p>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
