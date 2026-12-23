import { useEffect, useState } from 'react';
import { createPortal } from 'react-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatThousands, vietnamToday } from '../../../shared/lib/format';
import { Button } from '../../../shared/ui';
import { groupHex, logFingerprint } from '../passport';
import {
  certDate,
  certLink,
  certSpan,
  ribAngles,
  selectCertificateMilestones,
} from './certificate';
import './certificate.css';

type Milestone = Schemas['Milestone'];

type Props = {
  batch: { code: string; quantity: number; completedDate?: string; status: string };
  productName: string;
  workshop: string;
  milestones: Milestone[];
};

type Ready = { qr: string; hash: string | null; link: string; printedOn: string };

/** A fan corner ornament: quarter fan with ribs, drawn in the frame colour. */
function CornerFan({ className }: { className: string }) {
  return (
    <svg className={`vc-cert-corner ${className}`} viewBox="0 0 40 40" aria-hidden="true">
      <path d="M2 38 L2 6 A32 32 0 0 1 34 38 Z" fill="currentColor" opacity="0.12" />
      {[0, 15, 30, 45, 60, 75, 90].map((a) => {
        const r = (a * Math.PI) / 180;
        return (
          <line
            key={a}
            x1="2"
            y1="38"
            x2={2 + 32 * Math.sin(r)}
            y2={38 - 32 * Math.cos(r)}
            stroke="currentColor"
            strokeWidth="0.7"
          />
        );
      })}
      <path d="M2 6 A32 32 0 0 1 34 38" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle cx="2" cy="38" r="2" fill="currentColor" />
    </svg>
  );
}

/** One gold rib per milestone, with the red rivet: the journey drawn as a fan. */
function JourneyFan({ count }: { count: number }) {
  const ribs = ribAngles(count);
  return (
    <svg className="vc-cert-journey-fan" viewBox="-110 -104 220 112" aria-hidden="true">
      <path d="M-100 0 A100 100 0 0 1 100 0" fill="none" stroke="#c9963f" strokeWidth="0.8" />
      <path
        d="M-62 0 A62 62 0 0 1 62 0"
        fill="none"
        stroke="#c9963f"
        strokeWidth="0.6"
        strokeDasharray="2 2"
      />
      {ribs.map((a, i) => {
        const r = (a * Math.PI) / 180;
        const x = 96 * Math.sin(r);
        const y = -96 * Math.cos(r);
        return (
          <g key={i}>
            <line x1="0" y1="0" x2={x} y2={y} stroke="#a8733a" strokeWidth="1.6" />
            <circle cx={x} cy={y} r="6.5" fill="#fff" stroke="#9e3b2b" strokeWidth="1" />
            <text
              x={x}
              y={y + 2.6}
              textAnchor="middle"
              fontSize="7.5"
              fontWeight="700"
              fill="#9e3b2b"
            >
              {i + 1}
            </text>
          </g>
        );
      })}
      <circle r="4" fill="#9e3b2b" />
    </svg>
  );
}

function Seal({ completed, count }: { completed: boolean; count: number }) {
  return (
    <svg className="vc-cert-seal" viewBox="-60 -60 120 120" aria-hidden="true">
      <defs>
        <path id="vc-cert-seal-ring" d="M-41 0a41 41 0 1 1 82 0a41 41 0 1 1 -82 0" />
      </defs>
      <circle r="56" fill="none" stroke="currentColor" strokeWidth="3.5" />
      <circle r="50" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <circle r="31" fill="none" stroke="currentColor" strokeWidth="1.2" />
      <text fill="currentColor" fontSize="8" fontWeight="700">
        <textPath href="#vc-cert-seal-ring" textLength="250" lengthAdjust="spacing">
          VCRAFT · LÀNG QUẠT CHÀNG SƠN · NGUỒN GỐC ·
        </textPath>
      </text>
      <text y="-5" fill="currentColor" fontSize="10.5" fontWeight="800" textAnchor="middle">
        {completed ? 'ĐÃ' : 'ĐANG'}
      </text>
      <text y="8" fill="currentColor" fontSize="10.5" fontWeight="800" textAnchor="middle">
        {completed ? 'TRUY XUẤT' : 'SẢN XUẤT'}
      </text>
      <text y="21" fill="currentColor" fontSize="6.5" textAnchor="middle">
        {count} mốc
      </text>
    </svg>
  );
}

function Sheet({ batch, productName, workshop, milestones, ready }: Props & { ready: Ready }) {
  const completed = batch.status === 'COMPLETED';
  const { milestones: listedMilestones, omitted } = selectCertificateMilestones(milestones);
  return (
    <div className="vc-cert-sheet" aria-hidden="true">
      <div className="vc-cert-frame">
        <CornerFan className="is-tl" />
        <CornerFan className="is-tr" />
        <CornerFan className="is-bl" />
        <CornerFan className="is-br" />

        <p className="vc-cert-kicker">Làng quạt Chàng Sơn · vCraft</p>
        <h1 className="vc-cert-title">Phiếu nguồn gốc</h1>
        <p className="vc-cert-sub">Lô quạt được ghi nhật ký từ cây tre đến thành phẩm</p>

        <h2 className="vc-cert-product">{productName}</h2>
        <p className="vc-cert-maker">do {workshop} làm</p>

        <dl className="vc-cert-facts">
          <div>
            <dt>Mã lô</dt>
            <dd className="is-mono">{batch.code}</dd>
          </div>
          <div>
            <dt>Số lượng</dt>
            <dd>{formatThousands(batch.quantity)} chiếc</dd>
          </div>
          <div>
            <dt>Thời gian làm</dt>
            <dd>{certSpan(milestones)}</dd>
          </div>
        </dl>

        <JourneyFan count={milestones.length} />
        <ol
          className="vc-cert-steps"
          style={{ gridTemplateRows: `repeat(${Math.ceil(listedMilestones.length / 2)}, auto)` }}
        >
          {listedMilestones.map(({ milestone: m, no }) => (
            <li key={m.id}>
              <span className="vc-cert-step-no">{no}</span>
              <span className="vc-cert-step-name">{m.stageName}</span>
              <span className="vc-cert-step-date">{certDate(m.performedDate)}</span>
            </li>
          ))}
        </ol>
        {omitted > 0 && (
          <p className="vc-cert-omitted">và {omitted} mốc khác, xem đủ khi quét mã</p>
        )}

        <svg
          className="vc-cert-hills"
          viewBox="0 0 400 40"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 40 C 40 22 70 18 110 28 C 150 10 190 8 230 24 C 270 14 320 12 400 30 L400 40 Z"
            fill="currentColor"
            opacity="0.1"
          />
          <path
            d="M0 40 C 60 30 90 28 140 34 C 200 22 250 24 300 33 C 340 28 370 28 400 36 L400 40 Z"
            fill="currentColor"
            opacity="0.16"
          />
          <circle cx="330" cy="12" r="6" fill="#b3261e" opacity="0.55" />
        </svg>
        <div className="vc-cert-foot">
          <figure className="vc-cert-qr">
            <span dangerouslySetInnerHTML={{ __html: ready.qr }} />
            <figcaption>
              Quét để xem nhật ký và ảnh
              <br />
              <b>{ready.link}</b>
            </figcaption>
          </figure>
          <div className="vc-cert-proof">
            {ready.hash && (
              <>
                <p className="vc-cert-proof-label">Dấu vân tay nhật ký (SHA-256)</p>
                <p className="vc-cert-hash">{groupHex(ready.hash)}</p>
                <p className="vc-cert-proof-note">
                  Quét mã và so chuỗi ở cuối trang: khác một ký tự nghĩa là nhật ký đã đổi sau ngày
                  in.
                </p>
              </>
            )}
          </div>
          <Seal completed={completed} count={milestones.length} />
        </div>

        <p className="vc-cert-small">
          In ngày {ready.printedOn}
          {completed && batch.completedDate
            ? ` · lô hoàn thành ${certDate(batch.completedDate)}`
            : ''}
          . Phiếu do vCraft tạo từ nhật ký công khai của xưởng, không thay giấy chứng nhận của cơ
          quan nhà nước.
        </p>
      </div>
    </div>
  );
}

/**
 * "In phiếu nguồn gốc": an A5 sheet built from the public log (product, workshop, each stage with its
 * date, QR back to this page, log fingerprint, red seal) for a wholesale buyer to keep with the goods.
 * qrcode is imported on click so the trace page bundle does not grow (NFR-01.2).
 */
export function TraceCertificate(props: Props) {
  const [ready, setReady] = useState<Ready | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!ready) return;
    document.body.classList.add('vc-cert-printing');
    const done = () => setReady(null);
    window.addEventListener('afterprint', done);
    // Let the sheet paint (and its fonts settle) before the dialog opens.
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => window.print());
    });
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', done);
      document.body.classList.remove('vc-cert-printing');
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
      const { default: QRCode } = await import('qrcode');
      const url = `${window.location.origin}/lo/${encodeURIComponent(props.batch.code)}`;
      const [qr, hash] = await Promise.all([
        QRCode.toString(url, { type: 'svg', margin: 0, errorCorrectionLevel: 'M' }),
        logFingerprint(props.batch.code, props.milestones).catch(() => null),
      ]);
      await document.fonts?.ready;
      setReady({
        qr,
        hash,
        link: certLink(window.location.origin, props.batch.code),
        printedOn: certDate(vietnamToday()),
      });
    } catch {
      setError('Không tạo được phiếu, vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <Button type="button" variant="secondary" disabled={busy} onClick={() => void open()}>
        <svg viewBox="0 0 20 20" className="h-5 w-5" aria-hidden="true">
          <circle cx="10" cy="10" r="7.5" fill="none" stroke="currentColor" strokeWidth="1.6" />
          <circle cx="10" cy="10" r="4.2" fill="none" stroke="currentColor" strokeWidth="1.1" />
        </svg>
        {busy ? 'Đang chuẩn bị phiếu…' : 'In phiếu nguồn gốc'}
      </Button>
      <p className="text-sm text-ink-muted">
        Tờ A5 có các công đoạn, mã QR và dấu vân tay nhật ký, để gửi kèm lô hàng.
      </p>
      <p
        role="status"
        aria-live="polite"
        className="w-full text-sm font-medium text-ink empty:hidden"
      >
        {error || (ready ? 'Đang mở hộp thoại in phiếu nguồn gốc.' : '')}
      </p>
      {ready && createPortal(<Sheet {...props} ready={ready} />, document.body)}
    </div>
  );
}
