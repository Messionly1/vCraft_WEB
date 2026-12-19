import { useEffect, useRef, useState } from 'react';
import type { Schemas } from '../../../shared/api/client';
import { Button } from '../../../shared/ui';
import { dateRangeLabel, traceSummary } from './summary';
import {
  CARD_H,
  CARD_W,
  cardFileName,
  cardJourneyLayout,
  cardStages,
  fanSector,
  shortDate,
  wrapLines,
} from './cardLayout';
import './shareCard.css';

type Trace = Schemas['BatchTrace'];

const INK = '#2b2118';
const MUTED = '#6f5e49';
const SON = '#b0352a';
const PAPER = '#f5ecd8';
const SERIF = 'Lora, Georgia, serif';
const SANS = '"Be Vietnam Pro", system-ui, sans-serif';

function loadImage(src: string) {
  return new Promise<HTMLImageElement>((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = reject;
    img.src = src;
  });
}

/** Seeded random numbers, so the paper fibres look the same on every card of a batch. */
function seeded(text: string) {
  let h = 2166136261;
  for (const ch of text) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return () => {
    h = Math.imul(h ^ (h >>> 15), 2246822507);
    h = Math.imul(h ^ (h >>> 13), 3266489909);
    return ((h ^= h >>> 16) >>> 0) / 4294967296;
  };
}

function paper(ctx: CanvasRenderingContext2D, code: string) {
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, CARD_W, CARD_H);
  const random = seeded(code);
  ctx.lineCap = 'round';
  for (let i = 0; i < 520; i += 1) {
    const x = random() * CARD_W;
    const y = random() * CARD_H;
    const a = random() * Math.PI;
    const l = 6 + random() * 22;
    ctx.strokeStyle = `rgba(120, 90, 50, ${0.05 + random() * 0.08})`;
    ctx.lineWidth = 0.6 + random();
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
    ctx.stroke();
  }
  // Deckled frame.
  ctx.strokeStyle = 'rgba(176, 53, 42, 0.55)';
  ctx.lineWidth = 3;
  ctx.strokeRect(34, 34, CARD_W - 68, CARD_H - 68);
  ctx.lineWidth = 1;
  ctx.strokeRect(46, 46, CARD_W - 92, CARD_H - 92);
}

/** The product photo inside a fan-shaped window, with ribs fanning under it. */
function fanPhoto(ctx: CanvasRenderingContext2D, img: HTMLImageElement | null) {
  const s = fanSector(CARD_W / 2, 610, 440, 0.26, 150);
  // Ribs below the leaf.
  ctx.save();
  ctx.strokeStyle = '#a77b4c';
  ctx.lineWidth = 7;
  ctx.lineCap = 'round';
  for (let k = 0; k <= 12; k += 1) {
    const a = s.start + ((s.end - s.start) * k) / 12;
    ctx.beginPath();
    ctx.moveTo(s.cx, s.cy);
    ctx.lineTo(s.cx + Math.cos(a) * s.inner * 1.15, s.cy + Math.sin(a) * s.inner * 1.15);
    ctx.stroke();
  }
  ctx.restore();
  const leaf = new Path2D();
  leaf.arc(s.cx, s.cy, s.outer, s.start, s.end);
  leaf.arc(s.cx, s.cy, s.inner, s.end, s.start, true);
  leaf.closePath();
  ctx.save();
  ctx.shadowColor = 'rgba(60, 35, 15, 0.35)';
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 10;
  ctx.fillStyle = '#efe0c0';
  ctx.fill(leaf);
  ctx.restore();
  ctx.save();
  ctx.clip(leaf);
  if (img) {
    const boxW = s.outer * 2;
    const boxH = s.outer;
    const scale = Math.max(boxW / img.naturalWidth, boxH / img.naturalHeight);
    const w = img.naturalWidth * scale;
    const h = img.naturalHeight * scale;
    ctx.drawImage(img, s.cx - w / 2, s.cy - s.outer + (boxH - h) / 2, w, h);
  }
  // Pleats: alternate light and shade like folded paper.
  for (let k = 0; k < 16; k += 1) {
    const a0 = s.start + ((s.end - s.start) * k) / 16;
    const a1 = s.start + ((s.end - s.start) * (k + 1)) / 16;
    ctx.fillStyle = k % 2 ? 'rgba(255,255,255,0.07)' : 'rgba(60,30,10,0.07)';
    ctx.beginPath();
    ctx.moveTo(s.cx, s.cy);
    ctx.arc(s.cx, s.cy, s.outer, a0, a1);
    ctx.closePath();
    ctx.fill();
  }
  ctx.restore();
  ctx.strokeStyle = SON;
  ctx.lineWidth = 4;
  ctx.stroke(leaf);
  // Rivet.
  ctx.fillStyle = '#7a5530';
  ctx.beginPath();
  ctx.arc(s.cx, s.cy, 12, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#e7c98f';
  ctx.beginPath();
  ctx.arc(s.cx, s.cy, 5, 0, Math.PI * 2);
  ctx.fill();
}

function centred(ctx: CanvasRenderingContext2D, text: string, y: number) {
  ctx.textAlign = 'center';
  ctx.fillText(text, CARD_W / 2, y);
  ctx.textAlign = 'left';
}

function seal(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, label: string) {
  ctx.fillStyle = SON;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = 'rgba(245, 236, 216, 0.8)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(x, y, r - 5, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = PAPER;
  ctx.font = `700 ${Math.round(r * 0.9)}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, x, y + 1);
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
}

/** Big tilted "ĐÃ THU" stamp of a finished batch, like on the drying yard. */
function doneStamp(ctx: CanvasRenderingContext2D) {
  ctx.save();
  ctx.translate(880, 200);
  ctx.rotate(-0.22);
  ctx.globalAlpha = 0.85;
  ctx.strokeStyle = SON;
  ctx.lineWidth = 5;
  ctx.strokeRect(-92, -40, 184, 80);
  ctx.lineWidth = 1.5;
  ctx.strokeRect(-82, -31, 164, 62);
  ctx.fillStyle = SON;
  ctx.font = `700 36px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('ĐÃ THU', 0, 2);
  ctx.restore();
}

async function drawCard(trace: Trace, url: string) {
  await document.fonts?.ready;
  const canvas = document.createElement('canvas');
  canvas.width = CARD_W;
  canvas.height = CARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('canvas');
  const { product, showroom, batch, milestones } = trace;
  paper(ctx, batch.code);

  ctx.fillStyle = SON;
  ctx.font = `600 22px ${SANS}`;
  centred(ctx, 'LÀNG QUẠT CHÀNG SƠN  ·  TRUY XUẤT NGUỒN GỐC', 104);

  const lastPhoto = [...milestones].reverse().find((m) => m.images.length)?.images[0];
  const photo = product.thumbnail && !product.thumbnail.isPrivate ? product.thumbnail : lastPhoto;
  const img = photo ? await loadImage(photo.urls.medium).catch(() => null) : null;
  fanPhoto(ctx, img);
  if (batch.status === 'COMPLETED') doneStamp(ctx);

  ctx.fillStyle = INK;
  ctx.font = `600 50px ${SERIF}`;
  const titleLines = wrapLines(product.name, 900, 2, (t) => ctx.measureText(t).width);
  titleLines.forEach((line, i) => centred(ctx, line, 700 + i * 60));
  const y = 700 + titleLines.length * 60;
  ctx.fillStyle = MUTED;
  ctx.font = `500 28px ${SANS}`;
  const range = dateRangeLabel(traceSummary(milestones));
  centred(ctx, `${showroom.name}${range ? `  ·  ${range}` : ''}`, y);

  // Journey: one vermilion seal per stage, three columns.
  const { shown } = cardStages(milestones);
  const journey = cardJourneyLayout(titleLines.length, milestones.length);
  ctx.fillStyle = INK;
  ctx.font = `600 26px ${SANS}`;
  centred(
    ctx,
    milestones.length
      ? `Hành trình ${milestones.length} công đoạn làm tay`
      : 'Lô đang bắt đầu, chưa ghi công đoạn',
    journey.headingY,
  );
  const colW = 300;
  const left = (CARD_W - colW * 3) / 2;
  shown.slice(0, journey.drawCount).forEach((stage, i) => {
    const cx = left + (i % 3) * colW;
    const cy = journey.rowStartY + Math.floor(i / 3) * journey.rowH + 36;
    seal(ctx, cx + 30, cy, 26, String(stage.n));
    ctx.fillStyle = INK;
    ctx.font = `600 24px ${SANS}`;
    const name = wrapLines(stage.name, colW - 80, 1, (t) => ctx.measureText(t).width)[0] ?? '';
    ctx.fillText(name, cx + 68, cy - 2);
    ctx.fillStyle = MUTED;
    ctx.font = `400 20px ${SANS}`;
    ctx.fillText(shortDate(stage.date), cx + 68, cy + 24);
  });
  if (journey.more > 0 && journey.moreY !== null) {
    ctx.fillStyle = MUTED;
    ctx.font = `italic 400 20px ${SANS}`;
    centred(
      ctx,
      `và ${journey.more} công đoạn khác trong nhật ký`,
      journey.moreY,
    );
  }

  // Footer: QR to the real log.
  const { default: QRCode } = await import('qrcode');
  const qr = await loadImage(
    await QRCode.toDataURL(url, {
      width: 190,
      margin: 1,
      errorCorrectionLevel: 'M',
      color: { dark: INK, light: PAPER },
    }),
  );
  const fy = CARD_H - 250;
  ctx.strokeStyle = 'rgba(176, 53, 42, 0.35)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(90, fy - 24);
  ctx.lineTo(CARD_W - 90, fy - 24);
  ctx.stroke();
  ctx.drawImage(qr, 96, fy, 180, 180);
  ctx.fillStyle = INK;
  ctx.font = `600 32px ${SERIF}`;
  ctx.fillText('Quét để xem nhật ký thật của lô quạt này', 310, fy + 52);
  ctx.fillStyle = MUTED;
  ctx.font = `400 24px ${SANS}`;
  ctx.fillText('Ảnh và ngày của từng công đoạn do chính xưởng ghi.', 310, fy + 94);
  ctx.font = `600 24px ui-monospace, Consolas, monospace`;
  ctx.fillStyle = SON;
  ctx.fillText(`Mã lô ${batch.code}`, 310, fy + 140);
  ctx.fillStyle = MUTED;
  ctx.font = `400 22px ${SANS}`;
  ctx.fillText(new URL(url).host, 310, fy + 174);

  return new Promise<Blob>((resolve, reject) =>
    canvas.toBlob((blob) => (blob ? resolve(blob) : reject(new Error('blob'))), 'image/png'),
  );
}

/**
 * "Thiệp khoe lô": draws a 4:5 card of the batch (fan-shaped product photo, the stages as
 * vermilion seals, a QR back to this page) to download or share. Built on click, nothing uploaded.
 */
export function ShareCard({ trace }: { trace: Trace }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [card, setCard] = useState<{ blob: Blob; url: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(
    () => () => {
      if (card) URL.revokeObjectURL(card.url);
    },
    [card],
  );

  const name = cardFileName(trace.batch.code);
  const canShareFile =
    typeof navigator !== 'undefined' &&
    typeof navigator.canShare === 'function' &&
    navigator.canShare({ files: [new File([], name, { type: 'image/png' })] });

  async function open() {
    setBusy(true);
    setMessage('');
    try {
      const url = `${window.location.origin}/lo/${encodeURIComponent(trace.batch.code)}`;
      const blob = await drawCard(trace, url);
      setCard({ blob, url: URL.createObjectURL(blob) });
      dialog.current?.showModal();
    } catch {
      setMessage('Không vẽ được thiệp, vui lòng thử lại.');
    } finally {
      setBusy(false);
    }
  }

  function download() {
    if (!card) return;
    const link = document.createElement('a');
    link.href = card.url;
    link.download = name;
    link.click();
  }

  async function share() {
    if (!card) return;
    try {
      await navigator.share({
        files: [new File([card.blob], name, { type: 'image/png' })],
        title: `${trace.product.name} · ${trace.showroom.name}`,
      });
    } catch (error) {
      if (!(error instanceof DOMException && error.name === 'AbortError')) download();
    }
  }

  return (
    <>
      <Button type="button" variant="ghost" onClick={() => void open()} disabled={busy}>
        {busy ? 'Đang vẽ thiệp…' : 'Thiệp khoe lô'}
      </Button>
      {message && (
        <p role="status" className="text-sm text-danger">
          {message}
        </p>
      )}
      <dialog
        ref={dialog}
        className="vc-sharecard"
        aria-labelledby="vc-sharecard-title"
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}
      >
        <div className="vc-sharecard-body">
          <h2 id="vc-sharecard-title" className="font-display text-xl font-semibold">
            Thiệp khoe lô quạt
          </h2>
          <p className="text-sm text-ink-muted">
            Ảnh 1080 × 1350, vừa khung đăng Facebook, Instagram, Zalo. Mã QR dẫn về trang này.
          </p>
          {card && (
            <img
              className="vc-sharecard-img"
              src={card.url}
              alt={`Thiệp lô ${trace.batch.code}: ${trace.product.name}, ${trace.showroom.name}, ${trace.milestones.length} công đoạn, kèm mã QR truy xuất`}
            />
          )}
          <div className="flex flex-wrap gap-2">
            {canShareFile && <Button onClick={() => void share()}>Chia sẻ thiệp</Button>}
            <Button variant={canShareFile ? 'secondary' : 'primary'} onClick={download}>
              Tải thiệp (PNG)
            </Button>
            <Button variant="ghost" onClick={() => dialog.current?.close()}>
              Đóng
            </Button>
          </div>
        </div>
      </dialog>
    </>
  );
}
