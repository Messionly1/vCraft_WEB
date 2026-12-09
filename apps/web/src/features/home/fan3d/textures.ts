// Vẽ texture lá quạt bằng canvas: giấy (sợi dó hoặc vân lụa), tranh mặt trước, thơ mặt sau.
// Toạ độ: lá quạt trải phẳng là nửa hình tròn, chốt ở giữa cạnh dưới, bán kính = chiều cao canvas.
// Tranh vẽ theo `progress` 0…1 để quạt "tự vẽ" từng nét khi mới xòe.
import { DEFAULT_TITLE, cleanTitle, paperOf, type FanDesign, type Paper } from './design';

export const TEX_W = 2048;
export const TEX_H = 1024;
const W = TEX_W;
const H = TEX_H;
const SEAL = '#B3261E';

export function makeCanvas() {
  const el = document.createElement('canvas');
  el.width = W;
  el.height = H;
  return el;
}

function context(el: HTMLCanvasElement) {
  const ctx = el.getContext('2d');
  if (!ctx) throw new Error('2d canvas unavailable');
  return ctx;
}

/** Canvas point of polar (r, deg) with 0° straight up. */
function at(r: number, deg: number): [number, number] {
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

export function drawPaper(el: HTMLCanvasElement, paper: Paper) {
  const ctx = context(el);
  const g = ctx.createRadialGradient(W / 2, H, H * 0.3, W / 2, H, H);
  g.addColorStop(0, paper.base);
  g.addColorStop(1, paper.edge);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rand = rng(7);
  if (paper.silk) {
    // Silk: fine threads along the arcs and a soft sheen.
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
    // Dó fibres: short, faint, mostly radial strokes.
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
  // Rim band where the paper is folded over the edge.
  ctx.strokeStyle = paper.silk ? 'rgba(212,166,42,0.7)' : 'rgba(168,115,58,0.45)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(W / 2, H, H * 0.985, Math.PI, 0);
  ctx.stroke();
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
) {
  if (t <= 0) return;
  const scale = 1 + (1 - t) * 0.6;
  ctx.save();
  ctx.globalAlpha = t;
  ctx.translate(x, y);
  ctx.rotate(tilt);
  ctx.scale(scale, scale);
  ctx.fillStyle = SEAL;
  ctx.fillRect(-size / 2, -size / 2, size, size);
  ctx.strokeStyle = '#FBF4E4';
  ctx.lineWidth = size * 0.06;
  ctx.strokeRect(-size * 0.36, -size * 0.36, size * 0.72, size * 0.72);
  ctx.fillStyle = '#FBF4E4';
  ctx.font = `700 ${size * 0.42}px Lora, Georgia, serif`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText('Sơn', 0, size * 0.04);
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

/** Stroke a curve up to `upTo` (0…1), with small gaps for bamboo nodes when `nodes` > 0. */
function strokeCurve(
  ctx: CanvasRenderingContext2D,
  point: (t: number) => [number, number],
  upTo: number,
  nodes = 0,
) {
  const parts = Math.max(1, nodes);
  for (let k = 0; k < parts; k++) {
    const a = k / parts + (nodes ? 0.012 : 0);
    const b = Math.min((k + 1) / parts - (nodes ? 0.012 : 0), upTo);
    if (b <= a) break;
    ctx.beginPath();
    ctx.moveTo(...point(a));
    for (let t = a; t <= b; t += 0.01) ctx.lineTo(...point(t));
    ctx.lineTo(...point(b));
    ctx.stroke();
  }
}

function leaf(ctx: CanvasRenderingContext2D, x: number, y: number, angle: number, len: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.36, -len * 0.12, len, 0);
  ctx.quadraticCurveTo(len * 0.36, len * 0.12, 0, 0);
  ctx.fill();
  ctx.restore();
}

function swallows(ctx: CanvasRenderingContext2D, ink: string, t: number) {
  ctx.strokeStyle = rgba(ink, 0.8);
  ctx.lineWidth = 5;
  const birds = [
    [0.86, -6, 1],
    [0.9, 4, 0.8],
    [0.8, 10, 0.7],
  ] as const;
  birds.forEach(([r, deg, s], i) => {
    if (t * birds.length <= i) return;
    const [x, y] = at(r, deg);
    ctx.beginPath();
    ctx.moveTo(x - 30 * s, y);
    ctx.quadraticCurveTo(x - 12 * s, y - 16 * s, x, y);
    ctx.quadraticCurveTo(x + 12 * s, y - 16 * s, x + 30 * s, y);
    ctx.stroke();
  });
}

function hills(ctx: CanvasRenderingContext2D, ink: string, t: number) {
  const layer = (base: number, amp: number, alpha: number, seed: number) => {
    const rand = rng(seed);
    const grad = ctx.createLinearGradient(0, base - amp * 1.6, 0, base + 80);
    grad.addColorStop(0, rgba(ink, alpha * t));
    grad.addColorStop(1, rgba(ink, 0));
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(0, H);
    let x = 0;
    ctx.lineTo(0, base);
    while (x < W) {
      const step = 140 + rand() * 180;
      const peak = base - amp * (0.4 + rand() * 0.9);
      ctx.quadraticCurveTo(x + step / 2, peak, x + step, base - rand() * amp * 0.3);
      x += step;
    }
    ctx.lineTo(W, H);
    ctx.closePath();
    ctx.fill();
  };
  layer(H * 0.56, 150, 0.2, 3);
  layer(H * 0.66, 120, 0.32, 11);
  layer(H * 0.76, 90, 0.42, 23);
}

function sun(ctx: CanvasRenderingContext2D, t: number) {
  if (t <= 0) return;
  const [sx, sy] = at(0.72, 28);
  const r = 92 * (0.4 + 0.6 * t);
  const g = ctx.createRadialGradient(sx, sy, 0, sx, sy, r);
  g.addColorStop(0, `rgba(198,48,36,${0.95 * t})`);
  g.addColorStop(0.85, `rgba(179,38,30,${0.85 * t})`);
  g.addColorStop(1, 'rgba(179,38,30,0)');
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(sx, sy, r, 0, Math.PI * 2);
  ctx.fill();
}

function sonThuy(ctx: CanvasRenderingContext2D, ink: string, p: number) {
  hills(ctx, ink, span(p, 0, 0.28));
  sun(ctx, span(p, 0.2, 0.36));
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(ink, 0.74);
  const tall = curve([0.42, -66], [0.97, -44], -40);
  const short = curve([0.44, -58], [0.86, -34], -24);
  ctx.lineWidth = 13;
  strokeCurve(ctx, tall, span(p, 0.3, 0.52), 6);
  ctx.lineWidth = 9;
  strokeCurve(ctx, short, span(p, 0.36, 0.56), 6);
  ctx.fillStyle = rgba(ink, 0.72);
  const rand = rng(41);
  const leaves = span(p, 0.52, 0.7) * 28;
  let n = 0;
  for (const [path, from] of [
    [tall, 0.55],
    [short, 0.6],
  ] as const) {
    for (let i = 0; i < 14; i++) {
      const [x, y] = path(from + rand() * (1 - from));
      const a = (rand() > 0.5 ? 0.3 : 2.6) + (rand() - 0.5) * 0.9;
      const len = 84 + rand() * 20;
      if (n++ < leaves) leaf(ctx, x, y, a, len);
    }
  }
  swallows(ctx, ink, span(p, 0.66, 0.76));
}

function hoaDao(ctx: CanvasRenderingContext2D, ink: string, p: number) {
  ctx.lineCap = 'round';
  ctx.strokeStyle = rgba(ink, 0.82);
  const trunk = curve([0.46, -80], [0.95, -6], -180);
  const twigA = curve([0.7, -50], [0.92, -40], -30);
  const twigB = curve([0.82, -24], [0.62, -4], 60);
  const twigC = curve([0.92, -12], [0.97, 18], -40);
  ctx.lineWidth = 16;
  strokeCurve(ctx, trunk, span(p, 0, 0.3));
  ctx.lineWidth = 7;
  strokeCurve(ctx, twigA, span(p, 0.22, 0.34));
  strokeCurve(ctx, twigB, span(p, 0.26, 0.38));
  strokeCurve(ctx, twigC, span(p, 0.3, 0.42));
  // Blossoms: five round petals, pink with a darker heart, opening one after another.
  const rand = rng(97);
  const spots = [
    ...Array.from({ length: 9 }, () => trunk(0.35 + rand() * 0.65)),
    ...Array.from({ length: 5 }, () => twigA(0.2 + rand() * 0.8)),
    ...Array.from({ length: 5 }, () => twigB(0.2 + rand() * 0.8)),
    ...Array.from({ length: 5 }, () => twigC(0.2 + rand() * 0.8)),
  ];
  const open = span(p, 0.36, 0.7) * spots.length;
  spots.forEach(([x, y], i) => {
    const t = Math.min(1, Math.max(0, open - i));
    if (t <= 0) return;
    const size = (18 + ((i * 7) % 10)) * t;
    const ox = x + ((i * 37) % 40) - 20;
    const oy = y + ((i * 53) % 40) - 20;
    for (let k = 0; k < 5; k++) {
      const a = (k / 5) * Math.PI * 2 + i;
      ctx.fillStyle = 'rgba(232,128,150,0.88)';
      ctx.beginPath();
      ctx.arc(
        ox + Math.cos(a) * size * 0.75,
        oy + Math.sin(a) * size * 0.75,
        size * 0.6,
        0,
        Math.PI * 2,
      );
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(179,38,30,0.9)';
    ctx.beginPath();
    ctx.arc(ox, oy, size * 0.28, 0, Math.PI * 2);
    ctx.fill();
  });
  swallows(ctx, ink, span(p, 0.66, 0.78));
}

function thuPhap(ctx: CanvasRenderingContext2D, ink: string, p: number) {
  // Two large words written stroke by stroke (character by character), then a smaller line.
  const words = ['Phúc', 'An'];
  ctx.fillStyle = rgba(ink, 0.92);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = 'italic 600 230px Lora, Georgia, serif';
  const [x1, y1] = at(0.66, -26);
  const [x2, y2] = at(0.66, 26);
  const first = span(p, 0, 0.32);
  const second = span(p, 0.3, 0.55);
  const draw = (word: string, x: number, y: number, t: number) => {
    if (t <= 0) return;
    const chars = [...word];
    const shown = Math.ceil(t * chars.length);
    const full = ctx.measureText(word).width;
    let cx = x - full / 2;
    chars.slice(0, shown).forEach((ch, i) => {
      const w = ctx.measureText(ch).width;
      ctx.globalAlpha = i === shown - 1 ? Math.min(1, t * chars.length - i) : 1;
      ctx.fillText(ch, cx + w / 2, y);
      cx += w;
    });
    ctx.globalAlpha = 1;
  };
  draw(words[0]!, x1, y1, first);
  draw(words[1]!, x2, y2, second);
  // A thin brush line under the words.
  ctx.strokeStyle = rgba(ink, 0.5);
  ctx.lineWidth = 4;
  ctx.lineCap = 'round';
  strokeCurve(ctx, curve([0.5, -40], [0.5, 40], 0), span(p, 0.55, 0.7));
  swallows(ctx, ink, span(p, 0.66, 0.76));
}

/** Front painting on a transparent background, drawn up to `progress`. */
export function drawArt(el: HTMLCanvasElement, design: FanDesign, progress = 1) {
  const ctx = context(el);
  ctx.clearRect(0, 0, W, H);
  const ink = paperOf(design.paper).ink;
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, H, H * 0.97, Math.PI, 0);
  ctx.arc(W / 2, H, H * 0.4, 0, Math.PI, true);
  ctx.closePath();
  ctx.clip();
  if (design.pattern === 'hoa-dao') hoaDao(ctx, ink, progress);
  else if (design.pattern === 'thu-phap') thuPhap(ctx, ink, progress);
  else sonThuy(ctx, ink, progress);
  ctx.restore();

  const title = cleanTitle(design.text) || DEFAULT_TITLE;
  const chars = [...title].length;
  const size = title.length > 22 ? 52 : 64;
  textOnArc(
    ctx,
    title,
    0.9,
    36,
    `italic 600 ${size}px Lora, Georgia, serif`,
    ink,
    Math.ceil(span(progress, 0.74, 0.92) * chars),
  );
  const [px, py] = at(0.83, 62);
  seal(ctx, px, py, 70, (62 * Math.PI) / 180, span(progress, 0.92, 1));
}

/** Back of the fan: a couplet, drawn mirrored so it reads right when the fan is turned round. */
export function drawBack(el: HTMLCanvasElement, design: FanDesign) {
  const ctx = context(el);
  ctx.clearRect(0, 0, W, H);
  const ink = paperOf(design.paper).ink;
  ctx.save();
  ctx.translate(W, 0);
  ctx.scale(-1, 1);
  textOnArc(ctx, 'Gió đưa cành trúc la đà', 0.84, 0, 'italic 58px Lora, Georgia, serif', ink);
  textOnArc(
    ctx,
    'quạt nan Chàng Sơn mát cả trời quê',
    0.7,
    0,
    'italic 50px Lora, Georgia, serif',
    rgba(ink, 0.85),
  );
  const [px, py] = at(0.58, -20);
  seal(ctx, px, py, 54, (-20 * Math.PI) / 180);
  ctx.restore();
}

/** Wait for the display font so the calligraphy does not fall back to Georgia. */
export async function fontsReady() {
  try {
    await Promise.race([
      Promise.all([
        document.fonts.load('italic 600 64px Lora'),
        document.fonts.load('700 30px Lora'),
      ]),
      new Promise((resolve) => setTimeout(resolve, 1500)),
    ]);
  } catch {
    // Georgia is an acceptable fallback.
  }
}
