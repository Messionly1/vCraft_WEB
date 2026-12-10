// Vẽ texture lá quạt bằng canvas: giấy (sợi dó hoặc vân lụa), tranh mặt trước, thơ mặt sau.
// Toạ độ: lá quạt trải phẳng là nửa hình tròn, chốt ở giữa cạnh dưới, bán kính = chiều cao canvas.
// Tranh vẽ theo `progress` 0…1 để quạt "tự vẽ" từng nét khi mới xòe.
// Phần nhũ vàng được vẽ thêm vào một canvas mặt nạ (kênh G = độ nhám, B = kim loại) để ánh lên khi xoay.
import { loadBrushFont } from '../../../shared/lib/brushFont';
import { DEFAULT_TITLE, cleanTitle, paperOf, type FanDesign, type Paper } from './design';

export const TEX_W = 2048;
export const TEX_H = 1024;
const W = TEX_W;
const H = TEX_H;
const SEAL = '#B3261E';
export const BRUSH_FONT = '"Water Brush"';

/** Swallows painted on the leaf: radius, flat angle (deg), scale, tilt. The 3D birds start here. */
export const SWALLOW_SPOTS: [number, number, number, number][] = [
  [0.84, -6, 1, -0.2],
  [0.9, 6, 0.82, 0.15],
  [0.79, 14, 0.7, -0.05],
  [0.92, -16, 0.62, -0.3],
  [0.74, -14, 0.56, 0.2],
];

export function makeCanvas(width = W, height = H) {
  const el = document.createElement('canvas');
  el.width = width;
  el.height = height;
  return el;
}

function context(el: HTMLCanvasElement) {
  const ctx = el.getContext('2d');
  if (!ctx) throw new Error('2d canvas unavailable');
  return ctx;
}

/** Canvas point of polar (r, deg) with 0° straight up. */
export function at(r: number, deg: number): [number, number] {
  const a = (deg * Math.PI) / 180;
  return [W / 2 + r * H * Math.sin(a), H - r * H * Math.cos(a)];
}

/** Small deterministic random so the paper looks the same on every load. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function rgba(hex: string, alpha: number) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return `rgba(${r},${g},${b},${alpha})`;
}

/** Progress of one stroke group that runs between a and b of the whole drawing. */
const span = (p: number, a: number, b: number) => Math.min(1, Math.max(0, (p - a) / (b - a)));

// ——— Paper ———

export function drawPaper(el: HTMLCanvasElement, paper: Paper) {
  const ctx = context(el);
  const g = ctx.createRadialGradient(W / 2, H, H * 0.3, W / 2, H, H);
  g.addColorStop(0, paper.base);
  g.addColorStop(1, paper.edge);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rand = rng(7);
  if (paper.silk) {
    for (let i = 0; i < 900; i++) {
      const r = 0.36 + rand() * 0.64;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.05)';
      ctx.lineWidth = 1;
      const from = -95 + rand() * 170;
      ctx.beginPath();
      ctx.arc(W / 2, H, r * H, ((from - 90) * Math.PI) / 180, ((from - 80) * Math.PI) / 180);
      ctx.stroke();
    }
  } else {
    for (let i = 0; i < 5200; i++) {
      const r = 0.3 + rand() * 0.72;
      const deg = -92 + rand() * 184;
      const [x, y] = at(r, deg);
      const len = 6 + rand() * 22;
      const turn = ((deg + (rand() - 0.5) * 60) * Math.PI) / 180;
      ctx.strokeStyle = rand() > 0.5 ? 'rgba(139,90,43,0.07)' : 'rgba(255,255,255,0.18)';
      ctx.lineWidth = 0.6 + rand() * 1.2;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + len * Math.sin(turn), y - len * Math.cos(turn));
      ctx.stroke();
    }
  }
}

// ——— Shared strokes ———

/** Paints on the art canvas and, for gold leaf, on the metal mask too. */
interface Pen {
  art: CanvasRenderingContext2D;
  mask: CanvasRenderingContext2D;
}

// ——— Flying elements ———
// Bamboo leaves, peach blossoms and the written words can lift off the leaf one by one.
// Each is drawn through `el(pen, id)`: hidden ones (in flight) go to a pen that draws nowhere,
// and to cut one out on its own, everything else goes there instead.

/** Where an element sits on the flat leaf: centre and reach, canvas px. */
export interface Mark {
  x: number;
  y: number;
  r: number;
}
const marks = new Map<string, Mark>();
let only: string | undefined;
let hidden: ReadonlySet<string> = new Set();
let nowhere: Pen | undefined;

function nullPen(): Pen {
  if (!nowhere) {
    const tiny = () => {
      const c = document.createElement('canvas');
      c.width = c.height = 1;
      return context(c);
    };
    nowhere = { art: tiny(), mask: tiny() };
  }
  return nowhere;
}

/** The pen for the painting's fixed parts: nowhere while one element is cut out. */
const base = (pen: Pen) => (only ? nullPen() : pen);

/** The pen for element `id` (marked at x, y with reach r): nowhere if it is flying or not the one cut out. */
function el(pen: Pen, id: string, x?: number, y?: number, r?: number) {
  if (x !== undefined && y !== undefined && r !== undefined) marks.set(id, { x, y, r });
  return (only ? only === id : !hidden.has(id)) ? pen : nullPen();
}

const GOLD_MASK = 'rgb(0,80,255)';

function goldStyle(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, '#F6DC8C');
  g.addColorStop(0.5, '#D4A23C');
  g.addColorStop(1, '#F2D27A');
  return g;
}

/** Draw a shape in gold: coloured on the art, metallic on the mask. */
function gilt(
  pen: Pen,
  draw: (ctx: CanvasRenderingContext2D, paint: string | CanvasGradient) => void,
) {
  draw(pen.art, goldStyle(pen.art, 0, 0, W, H));
  draw(pen.mask, GOLD_MASK);
}

function goldFlecks(pen: Pen, count: number, seed: number, alpha: number) {
  const rand = rng(seed);
  gilt(pen, (ctx, paint) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = paint;
    for (let i = 0; i < count; i++) {
      const [x, y] = at(0.42 + rand() * 0.54, -86 + rand() * 172);
      const s = 2 + rand() * 9;
      ctx.beginPath();
      ctx.moveTo(x, y - s);
      ctx.lineTo(x + s * (0.6 + rand()), y);
      ctx.lineTo(x, y + s * 0.8);
      ctx.lineTo(x - s * (0.5 + rand()), y + s * 0.1);
      ctx.closePath();
      ctx.fill();
    }
    ctx.restore();
  });
}

function goldRim(pen: Pen) {
  gilt(pen, (ctx, paint) => {
    ctx.strokeStyle = paint;
    for (const [r, w] of [
      [0.962, 9],
      [0.93, 3],
    ] as const) {
      ctx.lineWidth = w;
      ctx.beginPath();
      ctx.arc(W / 2, H, r * H, Math.PI, 0);
      ctx.stroke();
    }
  });
}

function textOnArc(
  ctx: CanvasRenderingContext2D,
  text: string,
  r: number,
  centreDeg: number,
  font: string,
  colour: string,
  shown = Infinity,
) {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const radius = r * H;
  const total = ctx.measureText(text).width;
  let deg = centreDeg - ((total / radius) * 180) / Math.PI / 2;
  let i = 0;
  for (const ch of text) {
    if (i++ >= shown) break;
    const w = ctx.measureText(ch).width;
    const mid = deg + ((w / 2 / radius) * 180) / Math.PI;
    const [x, y] = at(r, mid);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate((mid * Math.PI) / 180);
    ctx.fillText(ch, 0, 0);
    ctx.restore();
    deg += ((w / radius) * 180) / Math.PI;
  }
}

/** The red seal; `t` 0…1 stamps it down (large and faint → in place). */
function seal(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  size: number,
  tilt: number,
  t = 1,
  word = 'Sơn',
) {
  if (t <= 0) return;
  const scale = 1 + (1 - t) * 0.6;
  ctx.save();
  ctx.globalAlpha = t;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = SEAL;
  ctx.beginPath();
  ctx.roundRect(-size / 2, -size / 2, size, size, size * 0.08);
  ctx.fill();
  ctx.strokeStyle = '#FBF4E4';
  ctx.lineWidth = size * 0.06;
  ctx.strokeRect(-size * 0.36, -size * 0.36, size * 0.72, size * 0.72);
  ctx.fillStyle = '#FBF4E4';
  ctx.font = `700 ${size * 0.42}px Lora, Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(word, 0, size * 0.04);
  ctx.restore();
}

/** Points along a quadratic curve between two polar points. */
function curve(from: [number, number], to: [number, number], bend: number) {
  const [x0, y0] = at(...from);
  const [x1, y1] = at(...to);
  const cx = (x0 + x1) / 2 + bend;
  const cy = (y0 + y1) / 2;
  return (t: number): [number, number] => [
    (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1,
    (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1,
  ];
}

/** A brush stroke along a curve that thins from `w0` to `w1`, drawn up to `upTo`. */
function brush(
  ctx: CanvasRenderingContext2D,
  point: (t: number) => [number, number],
  upTo: number,
  w0: number,
  w1: number,
  colour: string,
  gaps = 0,
) {
  if (upTo <= 0) return;
  ctx.strokeStyle = colour;
  ctx.lineCap = 'round';
  const steps = 60;
  for (let i = 0; i < steps; i++) {
    const a = i / steps;
    const b = (i + 1) / steps;
    if (a >= upTo) break;
    // Bamboo nodes: leave a hair of paper between segments.
    if (gaps && i > 0 && i % Math.round(steps / gaps) === 0) continue;
    ctx.lineWidth = w0 + (w1 - w0) * a;
    ctx.beginPath();
    ctx.moveTo(...point(a));
    ctx.lineTo(...point(Math.min(b, upTo)));
    ctx.stroke();
  }
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.36, -len * 0.13, len, 0);
  ctx.quadraticCurveTo(len * 0.36, len * 0.13, 0, 0);
  ctx.fill();
  ctx.restore();
}

/** A barn swallow in gilded colours: cobalt back, gold wing tips, red throat, cream belly. */
export function drawSwallow(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  tilt: number,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(s, s);
  const wingPaint = (dir: 1 | -1) => {
    const g = ctx.createLinearGradient(0, 0, dir * 82, -22);
    g.addColorStop(0, '#2F56E0');
    g.addColorStop(0.55, '#1A2A8C');
    g.addColorStop(0.85, '#B88A2A');
    g.addColorStop(1, '#F2C14E');
    return g;
  };
  // Wings, swept back.
  for (const dir of [-1, 1] as const) {
    ctx.fillStyle = wingPaint(dir);
    ctx.beginPath();
    ctx.moveTo(dir * 4, -2);
    ctx.quadraticCurveTo(dir * 38, -32, dir * 82, -24);
    ctx.quadraticCurveTo(dir * 44, -12, dir * 10, 6);
    ctx.closePath();
    ctx.fill();
  }
  // Tail streamers, gold-tipped.
  const tailPaint = ctx.createLinearGradient(0, 18, 0, 58);
  tailPaint.addColorStop(0, '#1A2A8C');
  tailPaint.addColorStop(1, '#F2C14E');
  ctx.fillStyle = tailPaint;
  ctx.beginPath();
  ctx.moveTo(-5, 18);
  ctx.lineTo(-18, 58);
  ctx.lineTo(-2, 22);
  ctx.lineTo(2, 22);
  ctx.lineTo(18, 58);
  ctx.lineTo(5, 18);
  ctx.closePath();
  ctx.fill();
  // Body and head with a glossy sheen.
  const body = ctx.createRadialGradient(-3, -2, 1, 0, 6, 18);
  body.addColorStop(0, '#5C86FF');
  body.addColorStop(1, '#1B2C99');
  ctx.fillStyle = body;
  ctx.beginPath();
  ctx.ellipse(0, 6, 9, 17, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFF6E8';
  ctx.beginPath();
  ctx.ellipse(0, 10, 6, 10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#F0462A';
  ctx.beginPath();
  ctx.ellipse(0, -6, 5.5, 4.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function swallows(pen: Pen, t: number) {
  SWALLOW_SPOTS.forEach(([r, deg, s, tilt], i) => {
    if (t * SWALLOW_SPOTS.length <= i) return;
    const [x, y] = at(r, deg);
    drawSwallow(el(pen, 'swallows').art, x, y, s * 0.85, tilt + (deg * Math.PI) / 180);
  });
}

// ——— Sơn thủy: jade hills, red sun, gold clouds, ink bamboo, a boat ———

function hillLayer(
  ctx: CanvasRenderingContext2D,
  base: number,
  amp: number,
  colour: string,
  ink: string,
  alpha: number,
  seed: number,
) {
  const rand = rng(seed);
  const pts: [number, number, number, number][] = [];
  let x = -40;
  while (x < W + 40) {
    const step = 150 + rand() * 190;
    pts.push([
      x + step / 2,
      base - amp * (0.45 + rand() * 0.9),
      x + step,
      base - rand() * amp * 0.3,
    ]);
    x += step;
  }
  const outline = () => {
    ctx.beginPath();
    ctx.moveTo(-40, base);
    for (const [cx, cy, ex, ey] of pts) ctx.quadraticCurveTo(cx, cy, ex, ey);
  };
  const g = ctx.createLinearGradient(0, base - amp * 1.4, 0, base + 120);
  g.addColorStop(0, rgba(colour, alpha));
  g.addColorStop(0.7, rgba(colour, alpha * 0.55));
  g.addColorStop(1, rgba(colour, 0));
  outline();
  ctx.lineTo(W + 40, H);
  ctx.lineTo(-40, H);
  ctx.closePath();
  ctx.fillStyle = g;
  ctx.fill();
  outline();
  ctx.strokeStyle = rgba(ink, alpha * 0.55);
  ctx.lineWidth = 3;
  ctx.stroke();
  // Mist at the foot of the hills.
  const mist = ctx.createLinearGradient(0, base - 10, 0, base + 70);
  mist.addColorStop(0, 'rgba(255,250,240,0)');
  mist.addColorStop(1, `rgba(255,250,240,${0.55 * alpha})`);
  ctx.fillStyle = mist;
  ctx.fillRect(0, base - 10, W, 80);
}

function goldCloud(pen: Pen, x: number, y: number, s: number) {
  gilt(pen, (ctx, paint) => {
    ctx.strokeStyle = paint;
    ctx.lineWidth = 7 * s;
    ctx.lineCap = 'round';
    for (const [dx, r] of [
      [0, 26],
      [48, 34],
      [100, 24],
    ] as const) {
      ctx.beginPath();
      ctx.arc(x + dx * s, y, r * s, Math.PI * 1.05, Math.PI * 2.1);
      ctx.stroke();
      // The curl at the end of each lobe.
      ctx.beginPath();
      ctx.arc(x + dx * s + r * s * 0.5, y + 2 * s, r * s * 0.42, Math.PI * 1.2, Math.PI * 2.6);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(x - 30 * s, y + 6 * s);
    ctx.lineTo(x + 130 * s, y + 6 * s);
    ctx.stroke();
  });
}

function sonThuy(real: Pen, ink: string, p: number) {
  const pen = base(real);
  const ctx = pen.art;
  const h = span(p, 0, 0.3);
  hillLayer(ctx, H * 0.55, 160, '#7FB3A6', ink, 0.55 * h, 3);
  hillLayer(ctx, H * 0.65, 130, '#3F8A7E', ink, 0.75 * h, 11);
  hillLayer(ctx, H * 0.76, 100, '#21585C', ink, 0.9 * h, 23);

  const sunT = span(p, 0.2, 0.36);
  if (sunT > 0) {
    const [sx, sy] = at(0.74, 30);
    const r = 88 * (0.4 + 0.6 * sunT);
    const g = ctx.createRadialGradient(sx - 20, sy - 20, 4, sx, sy, r);
    g.addColorStop(0, '#F0563F');
    g.addColorStop(1, '#B3261E');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(sx, sy, r, 0, Math.PI * 2);
    ctx.fill();
    gilt(pen, (c, paint) => {
      c.strokeStyle = paint;
      c.lineWidth = 6;
      c.beginPath();
      c.arc(sx, sy, r + 12, 0, Math.PI * 2 * sunT);
      c.stroke();
    });
  }
  const cloudT = span(p, 0.32, 0.46);
  if (cloudT > 0) {
    const [c1x, c1y] = at(0.82, 46);
    const [c2x, c2y] = at(0.64, -20);
    pen.art.globalAlpha = pen.mask.globalAlpha = cloudT;
    goldCloud(pen, c1x - 60, c1y, 1);
    goldCloud(pen, c2x - 50, c2y, 0.8);
    pen.art.globalAlpha = pen.mask.globalAlpha = 1;
  }

  const tall = curve([0.42, -66], [0.97, -44], -40);
  const short = curve([0.44, -58], [0.86, -34], -24);
  brush(ctx, tall, span(p, 0.4, 0.58), 15, 9, rgba(ink, 0.85), 6);
  brush(ctx, short, span(p, 0.44, 0.6), 11, 6, rgba(ink, 0.78), 6);
  const rand = rng(41);
  const leaves = span(p, 0.56, 0.72) * 30;
  let n = 0;
  for (const [path, from] of [
    [tall, 0.5],
    [short, 0.55],
  ] as const) {
    for (let i = 0; i < 15; i++) {
      const [x, y] = path(from + rand() * (1 - from));
      const a = (rand() > 0.5 ? 0.3 : 2.6) + (rand() - 0.5) * 0.9;
      const len = 80 + rand() * 30;
      const alpha = 0.62 + rand() * 0.3;
      const id = `leaf:${n}`;
      const mid = len / 2;
      const c = el(real, id, x + Math.cos(a) * mid, y + Math.sin(a) * mid, mid + 10).art;
      c.fillStyle = rgba(ink, alpha);
      if (n++ < leaves) leaf(c, x, y, a, len);
    }
  }
  // A small boat on the water.
  const boatT = span(p, 0.6, 0.7);
  if (boatT > 0) {
    const [bx, by] = at(0.5, 32);
    ctx.globalAlpha = boatT;
    ctx.fillStyle = '#5A2E1A';
    ctx.beginPath();
    ctx.moveTo(bx - 60, by);
    ctx.quadraticCurveTo(bx, by + 26, bx + 64, by - 4);
    ctx.lineTo(bx - 60, by);
    ctx.fill();
    ctx.strokeStyle = rgba(ink, 0.8);
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(bx + 10, by);
    ctx.lineTo(bx + 4, by - 70);
    ctx.stroke();
    ctx.fillStyle = '#C9A05A';
    ctx.beginPath();
    ctx.moveTo(bx + 6, by - 68);
    ctx.lineTo(bx + 52, by - 22);
    ctx.lineTo(bx + 8, by - 18);
    ctx.fill();
    ctx.globalAlpha = 1;
  }
}

// ——— Hoa đào: ink branch, blossoms with gold stamens, buds, falling petals ———

function blossom(pen: Pen, x: number, y: number, size: number, turn: number, t: number) {
  if (t <= 0) return;
  const ctx = pen.art;
  const s = size * (0.35 + 0.65 * t);
  for (let k = 0; k < 5; k++) {
    const a = turn + (k / 5) * Math.PI * 2;
    const px = x + Math.cos(a) * s * 0.62;
    const py = y + Math.sin(a) * s * 0.62;
    const g = ctx.createRadialGradient(x, y, s * 0.1, px, py, s * 0.75);
    g.addColorStop(0, '#FFF4F6');
    g.addColorStop(0.45, '#F7A1B8');
    g.addColorStop(1, '#D83C6E');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(px, py, s * 0.58, s * 0.46, a, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = '#B8234F';
  ctx.beginPath();
  ctx.arc(x, y, s * 0.2, 0, Math.PI * 2);
  ctx.fill();
  gilt(pen, (c, paint) => {
    c.strokeStyle = paint;
    c.fillStyle = paint;
    c.lineWidth = 2;
    for (let k = 0; k < 7; k++) {
      const a = turn + (k / 7) * Math.PI * 2;
      const ex = x + Math.cos(a) * s * 0.42;
      const ey = y + Math.sin(a) * s * 0.42;
      c.beginPath();
      c.moveTo(x, y);
      c.lineTo(ex, ey);
      c.stroke();
      c.beginPath();
      c.arc(ex, ey, 3.2, 0, Math.PI * 2);
      c.fill();
    }
  });
}

function hoaDao(real: Pen, ink: string, p: number) {
  const pen = base(real);
  const ctx = pen.art;
  // Warm glow behind the branch.
  const glowT = span(p, 0, 0.2);
  const [gx, gy] = at(0.7, -10);
  const glow = ctx.createRadialGradient(gx, gy, 20, gx, gy, 620);
  glow.addColorStop(0, `rgba(255,214,170,${0.5 * glowT})`);
  glow.addColorStop(1, 'rgba(255,214,170,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(0, 0, W, H);
  // Spring sky: a rose wash rising to the rim.
  const sky = ctx.createRadialGradient(W / 2, H, H * 0.45, W / 2, H, H * 0.98);
  sky.addColorStop(0, 'rgba(250,190,200,0)');
  sky.addColorStop(0.55, `rgba(246,160,182,${0.28 * glowT})`);
  sky.addColorStop(1, `rgba(222,92,128,${0.42 * glowT})`);
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);
  // A warm spring moon behind the branch.
  const moonT = span(p, 0.05, 0.25);
  if (moonT > 0) {
    const [mx, my] = at(0.66, 24);
    const moon = ctx.createRadialGradient(mx - 30, my - 30, 10, mx, my, 112);
    moon.addColorStop(0, `rgba(255,246,214,${moonT})`);
    moon.addColorStop(0.7, `rgba(250,214,140,${moonT})`);
    moon.addColorStop(1, `rgba(236,176,96,${0.9 * moonT})`);
    ctx.fillStyle = moon;
    ctx.beginPath();
    ctx.arc(mx, my, 108, 0, Math.PI * 2);
    ctx.fill();
  }

  const trunk = curve([0.44, -82], [0.96, -8], -190);
  const twigs = [
    curve([0.7, -52], [0.93, -40], -30),
    curve([0.83, -26], [0.64, -2], 70),
    curve([0.93, -14], [0.97, 22], -50),
    curve([0.6, -64], [0.78, -74], 30),
    curve([0.46, 84], [0.8, 52], 160),
    curve([0.64, 66], [0.8, 76], -40),
  ];
  const bark = ink === '#2B2118' ? '#3A2416' : ink;
  brush(ctx, trunk, span(p, 0, 0.3), 26, 8, rgba(bark, 0.92));
  brush(ctx, trunk, span(p, 0, 0.3), 9, 3, rgba('#7A5236', 0.45));
  twigs.forEach((twig, i) =>
    brush(
      ctx,
      twig,
      span(p, 0.2 + i * 0.03, 0.34 + i * 0.03),
      i === 4 ? 18 : 9,
      3,
      rgba(bark, 0.9),
    ),
  );

  // Young leaves.
  const rand = rng(97);
  ctx.fillStyle = 'rgba(112,150,74,0.85)';
  for (let i = 0; i < 8 && i < span(p, 0.34, 0.44) * 8; i++) {
    const [x, y] = trunk(0.45 + rand() * 0.5);
    const a = -0.6 + rand() * 1.4;
    const len = 46 + rand() * 18;
    const mid = len / 2;
    const c = el(real, `sprout:${i}`, x + Math.cos(a) * mid, y + Math.sin(a) * mid, mid + 8).art;
    c.fillStyle = 'rgba(112,150,74,0.85)';
    leaf(c, x, y, a, len);
  }
  const spots = [
    ...Array.from({ length: 9 }, () => trunk(0.38 + rand() * 0.62)),
    ...twigs.flatMap((twig, k) =>
      Array.from({ length: k >= 4 ? 7 : 5 }, () => twig(0.15 + rand() * 0.85)),
    ),
  ];
  const open = span(p, 0.4, 0.72) * spots.length;
  spots.forEach(([x, y], i) => {
    const t = Math.min(1, Math.max(0, open - i));
    const ox = x + ((i * 37) % 44) - 22;
    const oy = y + ((i * 53) % 44) - 22;
    if (i % 4 === 3) {
      // A bud.
      if (t <= 0) return;
      const c = el(real, `bloom:${i}`, ox, oy, 20).art;
      c.fillStyle = '#C8325F';
      c.beginPath();
      c.ellipse(ox, oy, 9 * t, 13 * t, i, 0, Math.PI * 2);
      c.fill();
      return;
    }
    const size = 30 + ((i * 7) % 14);
    blossom(el(real, `bloom:${i}`, ox, oy, size * 1.25 + 6), ox, oy, size, i * 0.7, t);
  });
  // Petals drifting down.
  const fall = span(p, 0.7, 0.8);
  for (let i = 0; i < 10 && i < fall * 10; i++) {
    const [x, y] = at(0.5 + rand() * 0.4, -10 + rand() * 70);
    const c = el(real, `petal:${i}`, x, y, 14).art;
    c.fillStyle = 'rgba(240,128,160,0.85)';
    c.beginPath();
    c.ellipse(x, y, 10, 6, rand() * Math.PI, 0, Math.PI * 2);
    c.fill();
  }
}

// ——— Thư pháp: one brush word in a vermilion ensō, a blessing, gold leaf ———

let scratch: HTMLCanvasElement | undefined;

function thuPhap(real: Pen, ink: string, p: number) {
  const pen = base(real);
  const ctx = pen.art;
  const [cx, cy] = at(0.63, 4);
  // Ensō: a single brush circle, thick to thin.
  const ring = span(p, 0, 0.25);
  if (ring > 0) {
    const r = 190;
    const start = -Math.PI * 0.62;
    const steps = 90;
    ctx.lineCap = 'round';
    for (let i = 0; i < steps * ring; i++) {
      const a0 = start + (i / steps) * Math.PI * 1.86;
      const a1 = start + ((i + 1) / steps) * Math.PI * 1.86;
      ctx.strokeStyle = `rgba(196,54,38,${0.75 - (i / steps) * 0.35})`;
      ctx.lineWidth = 34 - (i / steps) * 24;
      ctx.beginPath();
      ctx.arc(cx, cy, r, a0, a1);
      ctx.stroke();
    }
  }
  // The word, written left to right, with dry-brush streaks cut out of it.
  const write = span(p, 0.2, 0.55);
  if (write > 0) {
    scratch ??= makeCanvas();
    const s = context(scratch);
    s.clearRect(0, 0, W, H);
    s.font = `300px ${BRUSH_FONT}, Lora, serif`;
    s.textAlign = 'center';
    s.textBaseline = 'middle';
    s.fillStyle = ink;
    const width = s.measureText('Phúc').width;
    s.save();
    s.beginPath();
    s.rect(cx - width / 2 - 40, 0, (width + 80) * write, H);
    s.clip();
    s.fillText('Phúc', cx, cy + 20);
    s.restore();
    const rand = rng(5);
    s.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 160; i++) {
      const x = cx - width / 2 + rand() * width;
      const y = cy - 150 + rand() * 300;
      s.strokeStyle = `rgba(0,0,0,${0.25 + rand() * 0.5})`;
      s.lineWidth = 1 + rand() * 2.5;
      s.beginPath();
      s.moveTo(x, y);
      s.lineTo(x + 30 + rand() * 60, y + 8 + rand() * 10);
      s.stroke();
    }
    s.globalCompositeOperation = 'source-over';
    el(real, 'word').art.drawImage(scratch, 0, 0);
  }
  // Ink splatter flicked from the brush.
  const flick = span(p, 0.5, 0.58);
  if (flick > 0) {
    const rand = rng(12);
    ctx.fillStyle = rgba(ink, 0.85 * flick);
    for (let i = 0; i < 14; i++) {
      ctx.beginPath();
      ctx.arc(cx + 170 + rand() * 120, cy - 120 + rand() * 120, 2 + rand() * 6, 0, Math.PI * 2);
      ctx.fill();
    }
  }
  const words = span(p, 0.55, 0.72);
  if (words > 0) {
    ctx.globalAlpha = words;
    for (const [text, r, deg, id] of [
      ['An khang', 0.56, -56, 'bless:0'],
      ['thịnh vượng', 0.56, 56, 'bless:1'],
    ] as const) {
      const [x, y] = at(r, deg);
      const c = el(real, id).art;
      c.save();
      c.globalAlpha = words;
      c.translate(x, y);
      c.rotate((deg * Math.PI) / 180);
      c.font = `86px ${BRUSH_FONT}, Lora, serif`;
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillStyle = rgba(ink, 0.9);
      c.fillText(text, 0, 0);
      c.restore();
    }
    ctx.globalAlpha = 1;
  }
  goldFlecks(pen, Math.round(span(p, 0.1, 0.4) * 260), 31, 0.9);
}

/** Everything on the front of the leaf, in the pen's current transform. */
function paintFront(pen: Pen, design: FanDesign, progress: number) {
  const { art, mask } = pen;
  const ink = paperOf(design.paper).ink;
  for (const ctx of [art, mask]) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(W / 2, H, H * 0.975, Math.PI, 0);
    ctx.arc(W / 2, H, H * 0.4, 0, Math.PI, true);
    ctx.closePath();
    ctx.clip();
  }
  if (design.pattern === 'hoa-dao') hoaDao(pen, ink, progress);
  else if (design.pattern === 'thu-phap') thuPhap(pen, ink, progress);
  else sonThuy(pen, ink, progress);
  if (design.pattern !== 'thu-phap')
    goldFlecks(base(pen), Math.round(span(progress, 0.1, 0.4) * 90), 19, 0.8);
  swallows(pen, span(progress, 0.7, 0.8));
  goldRim(base(pen));
  art.restore();
  mask.restore();

  const title = cleanTitle(design.text) || DEFAULT_TITLE;
  const chars = [...title].length;
  const brushTitle = design.pattern === 'thu-phap';
  const size = brushTitle ? (title.length > 22 ? 64 : 76) : title.length > 22 ? 52 : 64;
  textOnArc(
    // Only the calligraphy pattern lets its title fly apart.
    brushTitle ? el(pen, 'title').art : base(pen).art,
    title,
    0.88,
    brushTitle ? -40 : 36,
    brushTitle
      ? `${size}px ${BRUSH_FONT}, Lora, serif`
      : `italic 600 ${size}px Lora, Georgia, serif`,
    ink,
    Math.ceil(span(progress, 0.74, 0.92) * chars),
  );
  const [px, py] = brushTitle ? at(0.5, 30) : at(0.82, 62);
  seal(
    base(pen).art,
    px,
    py,
    brushTitle ? 80 : 70,
    ((brushTitle ? 30 : 62) * Math.PI) / 180,
    span(progress, 0.92, 1),
  );
}

/**
 * Front painting on a transparent background, drawn up to `progress`.
 * `mask` receives the gold leaf (metal); `hide` leaves out elements that are flying.
 */
export function drawArt(
  el: HTMLCanvasElement,
  maskEl: HTMLCanvasElement,
  design: FanDesign,
  progress = 1,
  hide: ReadonlySet<string> = new Set(),
) {
  const art = context(el);
  const mask = context(maskEl);
  // A smaller canvas (the draft while the ink runs in) gets the same painting, scaled down.
  const scale = el.width / W;
  art.setTransform(scale, 0, 0, scale, 0, 0);
  mask.setTransform(scale, 0, 0, scale, 0, 0);
  art.clearRect(0, 0, W, H);
  mask.fillStyle = 'rgb(0,235,0)';
  mask.fillRect(0, 0, W, H);
  hidden = hide;
  try {
    paintFront({ art, mask }, design, progress);
  } finally {
    hidden = new Set();
    art.setTransform(1, 0, 0, 1, 0, 0);
    mask.setTransform(1, 0, 0, 1, 0, 0);
  }
}

/** One element cut out of the finished painting, as a card. */
export interface Cutout {
  id: string;
  canvas: HTMLCanvasElement;
  /** Size in leaf units (the leaf radius is 1). */
  width: number;
  height: number;
  /** Polar spot of its middle on the flat leaf. */
  r: number;
  deg: number;
  /** Top-left corner on the leaf canvas, px. */
  x: number;
  y: number;
  /** Writing order, for words: the strokes come back in this order. */
  order: number;
}

function cutout(
  id: string,
  canvas: HTMLCanvasElement,
  x: number,
  y: number,
  order: number,
): Cutout {
  const dx = x + canvas.width / 2 - W / 2;
  const dy = H - (y + canvas.height / 2);
  return {
    id,
    canvas,
    width: canvas.width / H,
    height: canvas.height / H,
    r: Math.hypot(dx, dy) / H,
    deg: (Math.atan2(dx, dy) * 180) / Math.PI,
    x,
    y,
    order,
  };
}

/** Ids of the elements that fly for this design, in painting order. */
export function flyingIds(design: FanDesign): string[] {
  marks.clear();
  // Only the marks are wanted: paint nowhere.
  paintFront(nullPen(), design, 1);
  if (design.pattern === 'thu-phap') return ['word', 'bless:0', 'bless:1', 'title'];
  const prefix = design.pattern === 'hoa-dao' ? /^(sprout|bloom|petal):/ : /^leaf:/;
  return [...marks.keys()].filter((id) => prefix.test(id));
}

/** Draw one small element (a leaf, a blossom) on its own canvas, sized to it. */
export function cutElement(design: FanDesign, id: string, order: number): Cutout | null {
  const mark = marks.get(id);
  if (!mark) return null;
  const x0 = Math.floor(mark.x - mark.r);
  const y0 = Math.floor(mark.y - mark.r);
  const size = Math.ceil(mark.r * 2);
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const mask = document.createElement('canvas');
  mask.width = mask.height = size;
  const pen: Pen = { art: context(canvas), mask: context(mask) };
  pen.art.translate(-x0, -y0);
  pen.mask.translate(-x0, -y0);
  only = id;
  try {
    paintFront(pen, design, 1);
  } finally {
    only = undefined;
  }
  return cutout(id, canvas, x0, y0, order);
}

let wordCanvas: HTMLCanvasElement | undefined;

/**
 * Break a written word into its strokes: the joined-up pieces of ink (dots and accents
 * on their own), long ones cut where the brush runs on to the next letter.
 * A generator that pauses between steps, so the cutting can be spread over idle moments.
 */
export function* cutStrokes(
  design: FanDesign,
  id: string,
  order: number,
): Generator<void, Cutout[]> {
  if (!wordCanvas) {
    wordCanvas = makeCanvas();
    wordCanvas.getContext('2d', { willReadFrequently: true });
  }
  const ctx = context(wordCanvas);
  ctx.clearRect(0, 0, W, H);
  only = id;
  try {
    paintFront({ art: ctx, mask: nullPen().mask }, design, 1);
  } finally {
    only = undefined;
  }
  const image = ctx.getImageData(0, 0, W, H);
  const px = image.data;
  yield;
  // Label 2×2 cells of ink, 8-connected.
  const S = 2;
  const gw = W / S;
  const gh = H / S;
  const label = new Int32Array(gw * gh);
  const inked = (gx: number, gy: number) => {
    for (let y = gy * S; y < gy * S + S; y++)
      for (let x = gx * S; x < gx * S + S; x++) if (px[(y * W + x) * 4 + 3]! > 40) return true;
    return false;
  };
  const ink = new Uint8Array(gw * gh);
  for (let gy = 0; gy < gh; gy++)
    for (let gx = 0; gx < gw; gx++) ink[gy * gw + gx] = inked(gx, gy) ? 1 : 0;
  yield;
  interface Blob {
    cells: number[];
    x0: number;
    x1: number;
    y0: number;
    y1: number;
  }
  const blobs: Blob[] = [];
  const stack: number[] = [];
  for (let start = 0; start < ink.length; start++) {
    if (!ink[start] || label[start]) continue;
    const blob: Blob = { cells: [], x0: gw, x1: 0, y0: gh, y1: 0 };
    blobs.push(blob);
    label[start] = blobs.length;
    stack.push(start);
    while (stack.length) {
      const c = stack.pop()!;
      blob.cells.push(c);
      const cx = c % gw;
      const cy = (c / gw) | 0;
      blob.x0 = Math.min(blob.x0, cx);
      blob.x1 = Math.max(blob.x1, cx);
      blob.y0 = Math.min(blob.y0, cy);
      blob.y1 = Math.max(blob.y1, cy);
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const nx = cx + dx;
          const ny = cy + dy;
          if (nx < 0 || ny < 0 || nx >= gw || ny >= gh) continue;
          const n = ny * gw + nx;
          if (ink[n] && !label[n]) {
            label[n] = blobs.length;
            stack.push(n);
          }
        }
    }
  }
  yield;
  // Specks (dry-brush crumbs) join the nearest real stroke.
  const big = blobs.filter((b) => b.cells.length >= 40);
  if (!big.length) return [];
  const owner = new Map<Blob, Blob>();
  for (const b of blobs) {
    if (b.cells.length >= 40) {
      owner.set(b, b);
      continue;
    }
    const mx = (b.x0 + b.x1) / 2;
    const my = (b.y0 + b.y1) / 2;
    let best = big[0]!;
    let bestD = Infinity;
    for (const o of big) {
      const d = Math.hypot(Math.max(o.x0 - mx, 0, mx - o.x1), Math.max(o.y0 - my, 0, my - o.y1));
      if (d < bestD) {
        bestD = d;
        best = o;
      }
    }
    owner.set(b, best);
  }
  // Long joined-up strokes are cut where the brush runs thinnest (the hairline joins between
  // letters), never into even slices.
  const piece = new Map<number, string>();
  const groups = new Map<string, { cells: number[] }>();
  big.forEach((b, bi) => {
    const wide = b.x1 - b.x0 + 1;
    const owned = blobs.filter((o) => owner.get(o) === b);
    const column = new Int32Array(wide);
    for (const o of owned) for (const c of o.cells) column[(c % gw) - b.x0]!++;
    const cuts: number[] = [];
    const want = Math.max(0, Math.round(wide / 32) - 1);
    const candidates = [...column.keys()]
      .filter((x) => x >= 14 && x < wide - 14)
      .sort((a, c) => column[a]! - column[c]! || a - c);
    for (const x of candidates) {
      if (cuts.length >= want) break;
      if (cuts.every((other) => Math.abs(other - x) >= 18)) cuts.push(x);
    }
    cuts.sort((a, c) => a - c);
    for (const other of owned) {
      for (const c of other.cells) {
        let k = 0;
        while (k < cuts.length && (c % gw) - b.x0 >= cuts[k]!) k++;
        const key = `${bi}.${k}`;
        piece.set(c, key);
        let g = groups.get(key);
        if (!g) groups.set(key, (g = { cells: [] }));
        g.cells.push(c);
      }
    }
  });
  const out: Cutout[] = [];
  for (const [key, g] of groups) {
    yield;
    let x0 = gw;
    let x1 = 0;
    let y0 = gh;
    let y1 = 0;
    for (const c of g.cells) {
      const cx = c % gw;
      const cy = (c / gw) | 0;
      x0 = Math.min(x0, cx);
      x1 = Math.max(x1, cx);
      y0 = Math.min(y0, cy);
      y1 = Math.max(y1, cy);
    }
    // One cell of margin so the soft edge of the brush comes along.
    x0 = Math.max(0, x0 - 1);
    y0 = Math.max(0, y0 - 1);
    x1 = Math.min(gw - 1, x1 + 1);
    y1 = Math.min(gh - 1, y1 + 1);
    const cw = (x1 - x0 + 1) * S;
    const ch = (y1 - y0 + 1) * S;
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const c2 = context(canvas);
    const data = c2.createImageData(cw, ch);
    for (let gy = y0; gy <= y1; gy++)
      for (let gx = x0; gx <= x1; gx++) {
        // A cell belongs here if it is this piece's ink, or a faint edge next to it.
        const cell = gy * gw + gx;
        let mine = piece.get(cell) === key;
        if (!mine && !ink[cell])
          for (let dy = -1; dy <= 1 && !mine; dy++)
            for (let dx = -1; dx <= 1 && !mine; dx++)
              mine = piece.get((gy + dy) * gw + gx + dx) === key;
        if (!mine) continue;
        for (let y = gy * S; y < gy * S + S; y++)
          for (let x = gx * S; x < gx * S + S; x++) {
            const from = (y * W + x) * 4;
            const to = ((y - y0 * S) * cw + (x - x0 * S)) * 4;
            data.data[to] = px[from]!;
            data.data[to + 1] = px[from + 1]!;
            data.data[to + 2] = px[from + 2]!;
            data.data[to + 3] = px[from + 3]!;
          }
      }
    c2.putImageData(data, 0, 0);
    out.push(cutout(`${id}#${key}`, canvas, x0 * S, y0 * S, 0));
  }
  // Writing order: left to right (the arced title by its angle, which is the same thing).
  out.sort((a, b) => a.deg - b.deg);
  out.forEach((c, i) => (c.order = order + i));
  return out;
}

/** Back of the fan: a couplet, drawn mirrored so it reads right when the fan is turned round. */
export function drawBack(el: HTMLCanvasElement, design: FanDesign) {
  const ctx = context(el);
  ctx.clearRect(0, 0, W, H);
  const ink = paperOf(design.paper).ink;
  ctx.save();
  ctx.translate(W, 0);
  ctx.scale(-1, 1);
  textOnArc(ctx, 'Gió đưa cành trúc la đà', 0.84, 0, `78px ${BRUSH_FONT}, Lora, serif`, ink);
  textOnArc(
    ctx,
    'quạt nan Chàng Sơn mát cả trời quê',
    0.7,
    0,
    `66px ${BRUSH_FONT}, Lora, serif`,
    rgba(ink, 0.85),
  );
  const [px, py] = at(0.56, -22);
  seal(ctx, px, py, 54, (-22 * Math.PI) / 180);
  ctx.restore();
}

/** Wait for the fonts so the calligraphy does not fall back to Lora. */
export async function fontsReady() {
  try {
    await Promise.race([
      loadBrushFont().then(() =>
        Promise.all([
          document.fonts.load('italic 600 64px Lora'),
          document.fonts.load('700 30px Lora'),
          document.fonts.load(`80px ${BRUSH_FONT}`, 'Phúc thịnh vượng'),
        ]),
      ),
      new Promise((resolve) => setTimeout(resolve, 2500)),
    ]);
  } catch {
    // Lora is an acceptable fallback.
  }
}
