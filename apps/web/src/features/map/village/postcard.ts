// Bưu thiếp cuối hành trình (TASK-MAP-01): vẽ bằng canvas để người xem tải về thành ảnh PNG.
// Không vẽ ảnh xưởng (tránh canvas bị "bẩn" vì ảnh khác nguồn), chỉ vẽ tuyến đi và con dấu.
import type { Point } from '../tour';
import { sealTilt, sealWords, type Stamp } from './passport';

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** Fit points into a box, keeping the map's aspect (north up). */
export function projectRoute(points: readonly Point[], box: Box): { x: number; y: number }[] {
  if (!points.length) return [];
  const lat0 = points.reduce((s, p) => s + p.latitude, 0) / points.length;
  const k = Math.cos((lat0 * Math.PI) / 180);
  const xs = points.map((p) => p.longitude * k);
  const ys = points.map((p) => p.latitude);
  const minX = Math.min(...xs);
  const maxX = Math.max(...xs);
  const minY = Math.min(...ys);
  const maxY = Math.max(...ys);
  const spanX = maxX - minX;
  const spanY = maxY - minY;
  const scale = Math.min(spanX ? box.w / spanX : Infinity, spanY ? box.h / spanY : Infinity);
  const s = Number.isFinite(scale) ? scale : 0;
  const offX = box.x + (box.w - spanX * s) / 2;
  const offY = box.y + (box.h - spanY * s) / 2;
  return points.map((_, i) => ({
    x: offX + (xs[i]! - minX) * s,
    y: offY + (maxY - ys[i]!) * s,
  }));
}

export const POSTCARD_W = 1200;
export const POSTCARD_H = 760;

const PAPER = '#F6EEDD';
const INK = '#2B2118';
const SON = '#B3261E';
const GOLD = '#A8733A';
const SANS = '"Be Vietnam Pro", system-ui, sans-serif';
const SERIF = 'Lora, Georgia, serif';

export interface PostcardData {
  stops: (Point & { name: string })[];
  stamps: readonly Stamp[];
  distance: string;
  date: Date;
}

/** Small seeded random, so the paper grain is the same every time. */
function grain(seed: number) {
  let x = seed || 1;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return ((x >>> 0) % 10000) / 10000;
  };
}

function drawFan(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, fill: string) {
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.arc(0, 0, r, Math.PI * 1.15, Math.PI * 1.85);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = '#F6CF5A';
  ctx.lineWidth = Math.max(1, r / 12);
  ctx.stroke();
  for (let i = 1; i < 6; i++) {
    const a = Math.PI * (1.15 + (0.7 * i) / 6);
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    ctx.stroke();
  }
  ctx.restore();
}

function drawSeal(ctx: CanvasRenderingContext2D, stamp: Stamp, x: number, y: number, size: number) {
  const lines = sealWords(stamp.name);
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate((sealTilt(stamp.showroomId) * Math.PI) / 180);
  ctx.globalAlpha = 0.9;
  ctx.fillStyle = SON;
  ctx.beginPath();
  ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.14);
  ctx.fill();
  ctx.strokeStyle = PAPER;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.roundRect(-size / 2 + 5, -size / 2 + 5, size - 10, size - 10, size * 0.1);
  ctx.stroke();
  const longest = Math.max(...lines.map((l) => l.length), 1);
  const font = Math.min(
    size * 0.34,
    (size * 0.74) / (longest * 0.66),
    (size * 0.66) / lines.length,
  );
  ctx.fillStyle = PAPER;
  ctx.font = `700 ${font}px ${SERIF}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  lines.forEach((line, i) => ctx.fillText(line, 0, (i - (lines.length - 1) / 2) * font * 1.1));
  ctx.restore();
}

export function drawPostcard(canvas: HTMLCanvasElement, data: PostcardData) {
  canvas.width = POSTCARD_W;
  canvas.height = POSTCARD_H;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  const W = POSTCARD_W;
  const H = POSTCARD_H;

  // Paper and grain.
  ctx.fillStyle = PAPER;
  ctx.fillRect(0, 0, W, H);
  const rnd = grain(data.stamps.length * 7919 + 17);
  for (let i = 0; i < 2600; i++) {
    ctx.fillStyle = `rgba(110,70,34,${0.03 + rnd() * 0.05})`;
    ctx.fillRect(rnd() * W, rnd() * H, 1 + rnd() * 2, 1 + rnd() * 2);
  }
  ctx.strokeStyle = GOLD;
  ctx.lineWidth = 3;
  ctx.strokeRect(22, 22, W - 44, H - 44);
  ctx.lineWidth = 1;
  ctx.strokeRect(32, 32, W - 64, H - 64);

  // Left: the walk on a little map.
  ctx.fillStyle = SON;
  ctx.font = `600 15px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('HÀNH TRÌNH MỘT BUỔI', 70, 92);
  ctx.fillStyle = INK;
  ctx.font = `italic 600 44px ${SERIF}`;
  ctx.fillText('Một buổi ở Chàng Sơn', 70, 142);

  const pts = projectRoute(data.stops, { x: 100, y: 200, w: 470, h: 440 });
  ctx.save();
  ctx.strokeStyle = SON;
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  ctx.setLineDash([2, 12]);
  ctx.beginPath();
  pts.forEach((p, i) => (i ? ctx.lineTo(p.x, p.y) : ctx.moveTo(p.x, p.y)));
  ctx.stroke();
  ctx.restore();
  pts.forEach((p, i) => {
    drawFan(ctx, p.x, p.y + 6, 20, SON);
    ctx.fillStyle = INK;
    ctx.beginPath();
    ctx.arc(p.x + 18, p.y - 18, 11, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = PAPER;
    ctx.font = `700 13px ${SANS}`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(i + 1), p.x + 18, p.y - 18);
  });

  // Divider of a real postcard.
  ctx.strokeStyle = 'rgba(168,115,58,0.6)';
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(640, 80);
  ctx.lineTo(640, H - 80);
  ctx.stroke();

  // Right: postage stamp with a postmark over it.
  const sx = W - 210;
  const sy = 70;
  ctx.fillStyle = '#FCF9F2';
  ctx.fillRect(sx, sy, 140, 170);
  ctx.fillStyle = PAPER;
  for (let i = 0; i <= 14; i++) {
    for (const [cx, cy] of [
      [sx + i * 10, sy],
      [sx + i * 10, sy + 170],
    ] as const) {
      ctx.beginPath();
      ctx.arc(cx, cy, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  for (let i = 0; i <= 17; i++) {
    for (const cx of [sx, sx + 140]) {
      ctx.beginPath();
      ctx.arc(cx, sy + i * 10, 4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  ctx.fillStyle = '#F3E3C2';
  ctx.fillRect(sx + 12, sy + 12, 116, 146);
  drawFan(ctx, sx + 70, sy + 110, 52, SON);
  ctx.fillStyle = INK;
  ctx.font = `700 13px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';
  ctx.fillText('VCRAFT', sx + 70, sy + 140);
  ctx.font = `500 11px ${SANS}`;
  ctx.fillText(String(data.date.getFullYear()), sx + 70, sy + 154);

  const day = data.date.toLocaleDateString('vi-VN', { timeZone: 'Asia/Ho_Chi_Minh' });
  ctx.save();
  ctx.translate(sx - 10, sy + 120);
  ctx.rotate(-0.22);
  ctx.strokeStyle = 'rgba(43,33,24,0.55)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, 56, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.arc(0, 0, 44, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = 'rgba(43,33,24,0.6)';
  ctx.font = `700 12px ${SANS}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('CHÀNG SƠN', 0, -12);
  ctx.font = `600 12px ${SANS}`;
  ctx.fillText(day, 0, 8);
  for (const y of [-30, 30]) {
    ctx.beginPath();
    ctx.moveTo(60, y / 2);
    ctx.bezierCurveTo(90, y / 2 - 8, 110, y / 2 + 8, 150, y / 2);
    ctx.stroke();
  }
  ctx.restore();

  // Message.
  ctx.fillStyle = INK;
  ctx.textAlign = 'left';
  ctx.textBaseline = 'alphabetic';
  ctx.font = `italic 500 26px ${SERIF}`;
  ctx.fillText('Gửi từ làng quạt Chàng Sơn,', 680, 300);
  ctx.font = `400 19px ${SANS}`;
  const n = data.stamps.length;
  ctx.fillText(`Đã ghé ${n} xưởng · ${data.distance} đường làng`, 680, 338);
  ctx.fillText(`Ngày ${day}`, 680, 368);
  ctx.strokeStyle = 'rgba(168,115,58,0.45)';
  ctx.lineWidth = 1;
  for (const y of [392, 424]) {
    ctx.beginPath();
    ctx.moveTo(680, y);
    ctx.lineTo(W - 70, y);
    ctx.stroke();
  }

  // Seals collected in the passport.
  const shown = data.stamps.slice(0, 8);
  const size = 104;
  shown.forEach((stamp, i) => {
    const col = i % 4;
    const row = Math.floor(i / 4);
    drawSeal(ctx, stamp, 740 + col * 122, 500 + row * 122, size);
  });
  if (data.stamps.length > shown.length) {
    ctx.fillStyle = SON;
    ctx.font = `600 16px ${SANS}`;
    ctx.fillText(`và ${data.stamps.length - shown.length} con dấu nữa`, 680, H - 52);
  }

  ctx.fillStyle = 'rgba(43,33,24,0.55)';
  ctx.font = `500 13px ${SANS}`;
  ctx.textAlign = 'left';
  ctx.fillText('vCraft · Triển lãm số làng quạt Chàng Sơn', 70, H - 52);
}
