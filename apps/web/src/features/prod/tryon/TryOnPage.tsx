import {
  useCallback,
  useEffect,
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
import { loadCutout } from '../wall/cutout';
import { FAN_CLIP, fanPolygon } from '../wall/fanShape';
import { BACKDROPS, backdropUrl, drawBackdrop, type BackdropId } from './backdrops';
import { arrangeArc, arrangeRow, bringToFront, clampPlaced, placedBox, type Placed } from './tryon';
import './tryon.css';

/** How a sample is drawn: the photo, its cut-out mask (or the fan-leaf clip) and the fan's box. */
interface Art {
  src: string;
  mask: string | null;
  /** The fan's bounding box in the photo, as fractions (whole photo when there is no mask). */
  crop: { x: number; y: number; w: number; h: number };
  /** Width / height of the drawn box in pixels. */
  ratio: number;
}

const LEAF_RATIO = 3 / 2;
const FAN_POINTS = fanPolygon();

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Box of the opaque pixels of a mask image, as fractions of its size. */
async function maskBox(mask: string) {
  const img = await loadImage(mask);
  const { naturalWidth: w, naturalHeight: h } = img;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0);
  const data = ctx.getImageData(0, 0, w, h).data;
  let x0 = w;
  let y0 = h;
  let x1 = -1;
  let y1 = -1;
  for (let y = 0; y < h; y += 1) {
    for (let x = 0; x < w; x += 1) {
      if (data[(y * w + x) * 4 + 3]! > 40) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
      }
    }
  }
  if (x1 < 0) return null;
  return { x: x0 / w, y: y0 / h, w: (x1 - x0 + 1) / w, h: (y1 - y0 + 1) / h, aspect: w / h };
}

/** Cut each sample's fan out once (thumbnail for the mask, medium photo for the picture). */
function useArts(book: Sample[]) {
  const [arts, setArts] = useState<Record<string, Art | null>>({});
  useEffect(() => {
    let live = true;
    for (const sample of book) {
      const image = sample.image;
      if (!image || image.isPrivate) {
        setArts((current) => ({ ...current, [sample.id]: null }));
        continue;
      }
      void (async () => {
        const cut = await loadCutout(image.urls.thumb, LEAF_RATIO).catch(() => null);
        const box = cut ? await maskBox(cut.mask).catch(() => null) : null;
        const art: Art = box
          ? {
              src: image.urls.medium,
              mask: cut!.mask,
              crop: { x: box.x, y: box.y, w: box.w, h: box.h },
              ratio: (box.w / box.h) * box.aspect,
            }
          : {
              src: image.urls.medium,
              mask: null,
              crop: { x: 0, y: 0, w: 1, h: 1 },
              ratio: LEAF_RATIO,
            };
        if (live) setArts((current) => ({ ...current, [sample.id]: art }));
      })();
    }
    return () => {
      live = false;
    };
  }, [book]);
  return arts;
}

function FanPicture({ art }: { art: Art }) {
  if (!art.mask) {
    return (
      <span className="vc-tryon-leaf" style={{ clipPath: FAN_CLIP }}>
        <img src={art.src} alt="" draggable={false} crossOrigin="anonymous" />
      </span>
    );
  }
  const { crop } = art;
  const style: CSSProperties = {
    width: `${100 / crop.w}%`,
    height: `${100 / crop.h}%`,
    left: `${(-crop.x / crop.w) * 100}%`,
    top: `${(-crop.y / crop.h) * 100}%`,
    maskImage: `url(${art.mask})`,
    WebkitMaskImage: `url(${art.mask})`,
  };
  return (
    <span className="vc-tryon-cut">
      <img src={art.src} alt="" draggable={false} crossOrigin="anonymous" style={style} />
    </span>
  );
}

let counter = 0;
const newKey = () => `f${Date.now().toString(36)}${(counter += 1)}`;

type Background =
  { kind: 'preset'; id: BackdropId } | { kind: 'photo'; url: string; aspect: number };

/** Draws the whole scene at `width` px for the download. */
async function renderScene(
  background: Background,
  stageAspect: number,
  items: Placed[],
  arts: Record<string, Art | null>,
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
  const pictures = new Map<string, HTMLCanvasElement>();
  for (const item of items) {
    const art = arts[item.sampleId];
    if (!art) continue;
    let picture = pictures.get(item.sampleId);
    if (!picture) {
      const img = await loadImage(art.src);
      const full = document.createElement('canvas');
      full.width = img.naturalWidth;
      full.height = img.naturalHeight;
      const fctx = full.getContext('2d')!;
      picture = document.createElement('canvas');
      if (art.mask) {
        fctx.drawImage(img, 0, 0);
        fctx.globalCompositeOperation = 'destination-in';
        fctx.drawImage(await loadImage(art.mask), 0, 0, full.width, full.height);
        const sx = art.crop.x * full.width;
        const sy = art.crop.y * full.height;
        picture.width = Math.max(1, Math.round(art.crop.w * full.width));
        picture.height = Math.max(1, Math.round(art.crop.h * full.height));
        picture
          .getContext('2d')!
          .drawImage(
            full,
            sx,
            sy,
            picture.width,
            picture.height,
            0,
            0,
            picture.width,
            picture.height,
          );
      } else {
        picture.width = 900;
        picture.height = 600;
        const pctx = picture.getContext('2d')!;
        pctx.beginPath();
        FAN_POINTS.forEach(([x, y], i) => {
          const px = (x / 100) * picture!.width;
          const py = (y / 100) * picture!.height;
          if (i === 0) pctx.moveTo(px, py);
          else pctx.lineTo(px, py);
        });
        pctx.closePath();
        pctx.clip();
        const scale = Math.max(
          picture.width / img.naturalWidth,
          picture.height / img.naturalHeight,
        );
        const dw = img.naturalWidth * scale;
        const dh = img.naturalHeight * scale;
        pctx.drawImage(img, (picture.width - dw) / 2, (picture.height - dh) / 2, dw, dh);
      }
      pictures.set(item.sampleId, picture);
    }
    const box = placedBox(item, art.ratio, W, H);
    ctx.save();
    ctx.translate(box.cx, box.cy);
    ctx.rotate((item.rot * Math.PI) / 180);
    if (strings) {
      ctx.strokeStyle = 'rgba(60,40,20,0.75)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(0, -box.height / 2);
      ctx.lineTo(0, -box.height / 2 - H * 0.05);
      ctx.stroke();
      ctx.fillStyle = '#5e3a1a';
      ctx.beginPath();
      ctx.arc(0, -box.height / 2 - H * 0.05, 4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.filter = `brightness(${light})`;
    ctx.shadowColor = 'rgba(0,0,0,0.35)';
    ctx.shadowBlur = 22;
    ctx.shadowOffsetY = 12;
    ctx.drawImage(picture, -box.width / 2, -box.height / 2, box.width, box.height);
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
  const arts = useArts(book);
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
    const row = arrangeRow(book.length, 0.5, 0.42, 0.84);
    setItems(book.map((sample, i) => ({ key: newKey(), sampleId: sample.id, ...row[i]! })));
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

  function arrange(kind: 'row' | 'arc') {
    if (!current) return;
    const spots =
      kind === 'row'
        ? arrangeRow(count, 0.5, current.y, 0.86)
        : arrangeArc(count, 0.5, 0.8, stageAspect, 0.28, 150);
    const others = items.filter((item) => item.sampleId !== current.sampleId);
    const copies = spots.map((spot) => ({ key: newKey(), sampleId: current.sampleId, ...spot }));
    setItems([...others, ...copies]);
    setSelected(copies[Math.floor(copies.length / 2)]?.key ?? null);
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
      const blob = await renderScene(background, stageAspect, items, arts, light, strings, names);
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
              const art = arts[item.sampleId];
              const sample = book.find((s) => s.id === item.sampleId);
              if (!art || !sample) return null;
              return (
                <button
                  key={item.key}
                  type="button"
                  className={cn('vc-tryon-fan', item.key === selected && 'is-selected')}
                  style={{
                    left: `${item.x * 100}%`,
                    top: `${item.y * 100}%`,
                    width: `${item.w * 100}%`,
                    aspectRatio: String(art.ratio),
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
                  {strings && <span className="vc-tryon-string" aria-hidden="true" />}
                  <FanPicture art={art} />
                </button>
              );
            })}
          </div>
          <p role="status" className="mt-2 min-h-5 text-sm text-ink-muted">
            {message ||
              'Mẹo: kéo quạt để dời; chọn một chiếc rồi xếp thành hàng hoặc xòe vòng cung ở bảng bên cạnh.'}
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
                    disabled={!arts[sample.id]}
                    title={`Treo thêm ${sample.name}`}
                  >
                    {arts[sample.id] ? (
                      <span
                        className="vc-tryon-thumb"
                        style={{ aspectRatio: String(arts[sample.id]!.ratio) }}
                      >
                        <FanPicture art={arts[sample.id]!} />
                      </span>
                    ) : (
                      <span className="vc-tryon-wait" />
                    )}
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
