import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { StatusBadge } from '../../../shared/ui';

// SCR-05 "Lô gần đây": each batch hangs as a paper tag with its real QR code (ADR-06, the same URL
// that is printed on the batch). A visitor can scan the screen with a phone and land on SCR-06.

function useQrSvg(url: string) {
  const [svg, setSvg] = useState<string | null>(null);
  useEffect(() => {
    let live = true;
    QRCode.toString(url, {
      type: 'svg',
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: '#2B2118', light: '#FCF9F2' },
    })
      .then((markup) => live && setSvg(markup))
      .catch(() => live && setSvg(null));
    return () => {
      live = false;
    };
  }, [url]);
  return svg;
}

function BatchTag({ batch, index }: { batch: Schemas['RecentBatch']; index: number }) {
  const svg = useQrSvg(batch.publicUrl);
  return (
    <li
      className="vc-qr-tag"
      style={{ '--tilt': `${index % 2 ? 2.2 : -1.8}deg` } as React.CSSProperties}
    >
      <Link to={`/lo/${encodeURIComponent(batch.code)}`} className="vc-qr-card">
        <span className="vc-tag-hole" aria-hidden="true" />
        {svg ? (
          // Markup generated locally by `qrcode` from the batch URL, not user content.
          <span
            className="vc-qr-code"
            role="img"
            aria-label={`Mã QR của lô ${batch.code}`}
            dangerouslySetInnerHTML={{ __html: svg }}
          />
        ) : (
          <span className="vc-qr-code bg-paper-dark" aria-hidden="true" />
        )}
        <span className="block font-mono text-sm font-semibold tracking-wide">{batch.code}</span>
        <span className="line-clamp-1 block text-xs text-ink-muted">{batch.productName}</span>
        <span className="mt-1 block">
          <StatusBadge kind="batch" status={batch.status} />
        </span>
      </Link>
    </li>
  );
}

export function BatchTags({ batches }: { batches: Schemas['RecentBatch'][] }) {
  if (batches.length === 0) return null;
  return (
    <section className="vc-qr-rack" aria-labelledby="vc-batches-title">
      <div className="grid gap-2">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-accent">
            Truy xuất nguồn gốc
          </p>
          <h2 id="vc-batches-title" className="font-display text-2xl font-semibold">
            Lô gần đây
          </h2>
        </div>
        <p className="text-sm text-ink-muted">
          Mỗi lô có một mã QR in kèm hàng. Quét ngay trên màn hình bằng điện thoại để xem từng công
          đoạn làm ra lô quạt đó.
        </p>
      </div>
      <ul className="vc-qr-list">
        {batches.map((batch, index) => (
          <BatchTag key={batch.code} batch={batch} index={index} />
        ))}
      </ul>
    </section>
  );
}
