import { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatThousands } from '../../../shared/lib/format';
import { Button } from '../../../shared/ui';
import { catalogItems, catalogPages, coverLead, moreProductsNote } from './catalog';
import './catalog.css';

type Showroom = Schemas['ShowroomPublic'];
type Card = Schemas['ProductCard'];

type Ready = { qr: string; link: string; year: number };

// Product cards use `thumb` (300 px ≈ 130 dpi at 57 mm): Chrome embeds images uncompressed, and
// `medium` made a 27-product catalogue ~22 MB, too big to email.
const publicUrl = (image?: Schemas['ImageRef'], size: 'thumb' | 'large' = 'thumb') =>
  image && !image.isPrivate ? image.urls[size] : undefined;

/** Loads the images before the print dialog opens, so no card prints blank (8 s at most). */
function preload(urls: string[]) {
  const each = urls.map(
    (url) =>
      new Promise<void>((resolve) => {
        const img = new Image();
        img.onload = img.onerror = () => resolve();
        img.src = url;
      }),
  );
  return Promise.race([
    Promise.all(each),
    new Promise<void>((resolve) => window.setTimeout(resolve, 8000)),
  ]);
}

// Cover photo cut into an open fan: 160° leaf from radius 30 to 100 round the rivet at (100, 104).
const FAN_SPAN = 160;
function sector(r1: number, r2: number) {
  const half = (FAN_SPAN / 2) * (Math.PI / 180);
  const p = (r: number, a: number) =>
    `${(100 + r * Math.sin(a)).toFixed(2)} ${(104 - r * Math.cos(a)).toFixed(2)}`;
  return `M${p(r2, -half)} A${r2} ${r2} 0 0 1 ${p(r2, half)} L${p(r1, half)} A${r1} ${r1} 0 0 0 ${p(r1, -half)} Z`;
}
const RIBS = Array.from({ length: 13 }, (_, i) => -FAN_SPAN / 2 + (i * FAN_SPAN) / 12);

function CoverFan({ image, name }: { image?: string; name: string }) {
  return (
    <svg className="vc-catalog-fan" viewBox="0 0 200 112" role="img" aria-label={name}>
      <defs>
        <clipPath id="vc-catalog-leaf">
          <path d={sector(30, 100)} />
        </clipPath>
      </defs>
      <path d={sector(30, 100)} fill="#e9dcc3" />
      {image && (
        <image
          href={image}
          x="0"
          y="0"
          width="200"
          height="106"
          preserveAspectRatio="xMidYMid slice"
          clipPath="url(#vc-catalog-leaf)"
        />
      )}
      {RIBS.map((a) => {
        const r = (a * Math.PI) / 180;
        return (
          <line
            key={a}
            x1={100 + 30 * Math.sin(r)}
            y1={104 - 30 * Math.cos(r)}
            x2={100 + 100 * Math.sin(r)}
            y2={104 - 100 * Math.cos(r)}
            stroke="#fff"
            strokeOpacity="0.35"
            strokeWidth="0.35"
          />
        );
      })}
      <path d={sector(30, 100)} fill="none" stroke="#9e3b2b" strokeWidth="0.9" />
      <path d={sector(96.5, 100)} fill="#9e3b2b" opacity="0.85" />
      {RIBS.map((a) => {
        const r = (a * Math.PI) / 180;
        return (
          <line
            key={`s${a}`}
            x1="100"
            y1="104"
            x2={100 + 30 * Math.sin(r)}
            y2={104 - 30 * Math.cos(r)}
            stroke="#7a4a22"
            strokeWidth="1.3"
          />
        );
      })}
      <circle cx="100" cy="104" r="2.6" fill="#b3261e" />
    </svg>
  );
}

function ProductTile({ product }: { product: Card & { featured: boolean } }) {
  const src = publicUrl(product.thumbnail);
  return (
    <li className="vc-catalog-card">
      <div className="vc-catalog-photo">
        {src ? <img src={src} alt="" /> : <span className="vc-catalog-nophoto">Chưa có ảnh</span>}
        {product.featured && <span className="vc-catalog-badge">Nổi bật</span>}
      </div>
      <p className="vc-catalog-name">{product.name}</p>
      {product.category && <p className="vc-catalog-cat">{product.category.name}</p>}
      {product.referencePrice > 0 && (
        <p className="vc-catalog-price">
          ~ {formatThousands(product.referencePrice)} đ <span>/ chiếc</span>
        </p>
      )}
    </li>
  );
}

function Sheets({ showroom, ready }: { showroom: Showroom; ready: Ready }) {
  const items = useMemo(
    () => catalogItems(showroom.featuredProducts, showroom.products),
    [showroom.featuredProducts, showroom.products],
  );
  const pages = catalogPages(items);
  const more = moreProductsNote(showroom.productTotal, showroom.products.length);
  const lead = coverLead(showroom.story);
  const artisans = showroom.artisans.map((a) => a.name).filter(Boolean);
  return (
    <div className="vc-catalog-sheets" aria-hidden="true">
      <section className="vc-catalog-page vc-catalog-cover">
        <p className="vc-catalog-kicker">Làng quạt Chàng Sơn · Catalogue sỉ {ready.year}</p>
        <CoverFan image={publicUrl(showroom.coverImage, 'large')} name={showroom.name} />
        <h1 className="vc-catalog-title">{showroom.name}</h1>
        {showroom.categories.length > 0 && (
          <p className="vc-catalog-tags">{showroom.categories.map((c) => c.name).join(' · ')}</p>
        )}
        {lead && <p className="vc-catalog-lead">{lead}</p>}
        {artisans.length > 0 && (
          <p className="vc-catalog-artisans">
            Nghệ nhân: <b>{artisans.join(', ')}</b>
          </p>
        )}
        <div className="vc-catalog-contact">
          <dl>
            <dt>Địa chỉ</dt>
            <dd>{showroom.address}</dd>
            <dt>Điện thoại</dt>
            <dd>{showroom.contactPhone}</dd>
            {showroom.contactEmail && (
              <>
                <dt>Email</dt>
                <dd>{showroom.contactEmail}</dd>
              </>
            )}
            <dt>Mẫu trong catalogue</dt>
            <dd>
              {items.length} mẫu{more ? ` · ${more.toLowerCase()}` : ''}
            </dd>
          </dl>
          <figure className="vc-catalog-qr">
            <span dangerouslySetInnerHTML={{ __html: ready.qr }} />
            <figcaption>
              Quét để xem showroom, nhật ký từng lô và gửi yêu cầu báo giá
              <br />
              <b>{ready.link}</b>
            </figcaption>
          </figure>
        </div>
        <p className="vc-catalog-fine">
          Giá trong catalogue là giá tham khảo theo chiếc, không phải giá bán. vCraft chỉ nhận đơn
          sỉ: giá chốt qua báo giá kín của xưởng theo số lượng, mẫu và thời hạn của bạn.
        </p>
      </section>
      {pages.map((page, index) => (
        <section key={index} className="vc-catalog-page vc-catalog-list">
          <header className="vc-catalog-head">
            <span>{showroom.name}</span>
            <span>
              Bộ sưu tập · {index + 1}/{pages.length}
            </span>
          </header>
          <ul className="vc-catalog-grid">
            {page.map((product) => (
              <ProductTile key={product.id} product={product} />
            ))}
          </ul>
          <footer className="vc-catalog-foot">
            <span>
              {index === pages.length - 1 && more ? `${more} · ` : ''}Giá tham khảo, đặt sỉ qua báo
              giá trên vCraft
            </span>
            <b>{ready.link}</b>
          </footer>
        </section>
      ))}
    </div>
  );
}

/**
 * "Tải catalogue": the workshop's collection as A4 pages (fan-cut cover, nine products a page,
 * reference prices, QR back to the showroom) for a wholesale buyer to save as PDF or print and take
 * to a fair. Built from the public showroom only; qrcode loads on click.
 */
export function ShowroomCatalog({ showroom }: { showroom: Showroom }) {
  const [ready, setReady] = useState<Ready | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ready) return;
    document.body.classList.add('vc-catalog-printing');
    const done = () => setReady(null);
    window.addEventListener('afterprint', done);
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => window.print());
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', done);
      document.body.classList.remove('vc-catalog-printing');
    };
  }, [ready]);

  async function open() {
    if (ready) {
      window.print();
      return;
    }
    setBusy(true);
    setError('');
    try {
      const url = `${window.location.origin}/showroom/${encodeURIComponent(showroom.slug)}`;
      const images = [
        publicUrl(showroom.coverImage, 'large'),
        ...catalogItems(showroom.featuredProducts, showroom.products).map((p) =>
          publicUrl(p.thumbnail),
        ),
      ].filter((u): u is string => Boolean(u));
      const [{ default: QRCode }] = await Promise.all([import('qrcode'), preload(images)]);
      const qr = await QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' });
      await document.fonts?.ready;
      setReady({ qr, link: url.replace(/^https?:\/\//, ''), year: new Date().getFullYear() });
    } catch {
      setError('Không tạo được catalogue, vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3 rounded-card border border-dashed border-paper-edge bg-paper-light p-4">
      <Button type="button" variant="secondary" disabled={busy} onClick={() => void open()}>
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
          <path
            d="M10 16 3 7.5a9.5 9.5 0 0 1 14 0L10 16Z"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinejoin="round"
          />
          <path d="M10 16 7 6.2M10 16l3-9.8M10 16V5.6" stroke="currentColor" strokeWidth="1" />
        </svg>
        {busy ? 'Đang dàn trang…' : 'Tải catalogue sỉ'}
      </Button>
      <p className="min-w-0 flex-1 text-sm text-ink-muted">
        Bộ sưu tập của xưởng thành các trang A4 có giá tham khảo và mã QR. Chọn “Lưu thành PDF” để
        gửi cho đối tác hoặc in mang đi hội chợ.
      </p>
      <p
        role="status"
        aria-live="polite"
        className="w-full text-sm font-medium text-ink empty:hidden"
      >
        {error || (ready ? 'Đang mở hộp thoại in catalogue.' : '')}
      </p>
      {ready && createPortal(<Sheets showroom={showroom} ready={ready} />, document.body)}
    </div>
  );
}
