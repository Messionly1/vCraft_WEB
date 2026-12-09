// Vẽ các texture của lá quạt bằng canvas: giấy (sợi dó), tranh mặt trước, thơ mặt sau.
// Toạ độ: lá quạt trải phẳng là nửa hình tròn, chốt ở giữa cạnh dưới, bán kính = chiều cao canvas.

const W = 2048;
const H = 1024;
const INK = '#2B2118';
const SEAL = '#B3261E';

function canvas() {
  const el = document.createElement('canvas');
  el.width = W;
  el.height = H;
  const ctx = el.getContext('2d');
  if (!ctx) throw new Error('2d canvas unavailable');
  return { el, ctx };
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

export function paintPaper() {
  const { el, ctx } = canvas();
  const g = ctx.createRadialGradient(W / 2, H, H * 0.3, W / 2, H, H);
  g.addColorStop(0, '#E9D3A6');
  g.addColorStop(1, '#F4E6C6');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);
  const rand = rng(7);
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
  // Rim band where the paper is folded over the edge.
  ctx.strokeStyle = 'rgba(168,115,58,0.45)';
  ctx.lineWidth = 16;
  ctx.beginPath();
  ctx.arc(W / 2, H, H * 0.985, Math.PI, 0);
  ctx.stroke();
  return el;
}

function textOnArc(
  ctx: CanvasRenderingContext2D,
  text: string,
  r: number,
  centreDeg: number,
  font: string,
  colour: string,
) {
  ctx.font = font;
  ctx.fillStyle = colour;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const radius = r * H;
  const total = ctx.measureText(text).width;
  let deg = centreDeg - ((total / radius) * 180) / Math.PI / 2;
  for (const ch of text) {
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

function seal(ctx: CanvasRenderingContext2D, x: number, y: number, size: number, tilt: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(tilt);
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

/** Front painting on a transparent background: ink-wash hills, sun, bamboo, swallows, title, seal. */
export function paintArt() {
  const { el, ctx } = canvas();
  // Keep the painting on the leaf only.
  ctx.save();
  ctx.beginPath();
  ctx.arc(W / 2, H, H * 0.97, Math.PI, 0);
  ctx.arc(W / 2, H, H * 0.4, 0, Math.PI, true);
  ctx.closePath();
  ctx.clip();

  const [sx, sy] = at(0.72, 28);
  const sun = ctx.createRadialGradient(sx, sy, 0, sx, sy, 92);
  sun.addColorStop(0, 'rgba(198,48,36,0.95)');
  sun.addColorStop(0.85, 'rgba(179,38,30,0.85)');
  sun.addColorStop(1, 'rgba(179,38,30,0)');
  ctx.fillStyle = sun;
  ctx.beginPath();
  ctx.arc(sx, sy, 92, 0, Math.PI * 2);
  ctx.fill();

  const hills = (base: number, amp: number, alpha: number, seed: number) => {
    const rand = rng(seed);
    const grad = ctx.createLinearGradient(0, base - amp * 1.6, 0, base + 80);
    grad.addColorStop(0, `rgba(43,33,24,${alpha})`);
    grad.addColorStop(1, 'rgba(43,33,24,0)');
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
  hills(H * 0.56, 150, 0.2, 3);
  hills(H * 0.66, 120, 0.32, 11);
  hills(H * 0.76, 90, 0.42, 23);

  // Bamboo on the left: two curved stalks with nodes, leaves in clusters near the top.
  ctx.lineCap = 'round';
  const stalk = (from: [number, number], to: [number, number], bend: number, width: number) => {
    const [x0, y0] = at(...from);
    const [x1, y1] = at(...to);
    const cx = (x0 + x1) / 2 + bend;
    const cy = (y0 + y1) / 2;
    const point = (t: number): [number, number] => [
      (1 - t) ** 2 * x0 + 2 * (1 - t) * t * cx + t * t * x1,
      (1 - t) ** 2 * y0 + 2 * (1 - t) * t * cy + t * t * y1,
    ];
    ctx.strokeStyle = 'rgba(43,33,24,0.74)';
    ctx.lineWidth = width;
    const nodes = 6;
    for (let k = 0; k < nodes; k++) {
      // A small gap between segments reads as the bamboo node.
      const a = k / nodes + 0.012;
      const b = (k + 1) / nodes - 0.012;
      ctx.beginPath();
      ctx.moveTo(...point(a));
      for (let t = a; t <= b; t += 0.02) ctx.lineTo(...point(t));
      ctx.stroke();
    }
    return point;
  };
  const tall = stalk([0.42, -66], [0.97, -44], -40, 13);
  const short = stalk([0.44, -58], [0.86, -34], -24, 9);
  ctx.fillStyle = 'rgba(43,33,24,0.72)';
  const rand = rng(41);
  for (const [path, from] of [
    [tall, 0.55],
    [short, 0.6],
  ] as const) {
    for (let i = 0; i < 14; i++) {
      const [x, y] = path(from + rand() * (1 - from));
      const a = (rand() > 0.5 ? 0.3 : 2.6) + (rand() - 0.5) * 0.9;
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(a);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.quadraticCurveTo(30, -10, 84 + rand() * 20, 0);
      ctx.quadraticCurveTo(30, 10, 0, 0);
      ctx.fill();
      ctx.restore();
    }
  }

  // Swallows.
  ctx.strokeStyle = 'rgba(43,33,24,0.8)';
  ctx.lineWidth = 5;
  for (const [r, deg, s] of [
    [0.86, -6, 1],
    [0.9, 4, 0.8],
    [0.8, 10, 0.7],
  ] as const) {
    const [x, y] = at(r, deg);
    ctx.beginPath();
    ctx.moveTo(x - 30 * s, y);
    ctx.quadraticCurveTo(x - 12 * s, y - 16 * s, x, y);
    ctx.quadraticCurveTo(x + 12 * s, y - 16 * s, x + 30 * s, y);
    ctx.stroke();
  }
  ctx.restore();

  textOnArc(ctx, 'Làng quạt Chàng Sơn', 0.9, 36, 'italic 600 64px Lora, Georgia, serif', INK);
  const [px, py] = at(0.83, 60);
  seal(ctx, px, py, 70, (60 * Math.PI) / 180);
  return el;
}

/** Back of the fan: a couplet, drawn mirrored so it reads right when the fan is turned round. */
export function paintBack() {
  const { el, ctx } = canvas();
  ctx.translate(W, 0);
  ctx.scale(-1, 1);
  textOnArc(ctx, 'Gió đưa cành trúc la đà', 0.84, 0, 'italic 58px Lora, Georgia, serif', INK);
  textOnArc(
    ctx,
    'quạt nan Chàng Sơn mát cả trời quê',
    0.7,
    0,
    'italic 50px Lora, Georgia, serif',
    'rgba(43,33,24,0.85)',
  );
  const [px, py] = at(0.58, -20);
  seal(ctx, px, py, 54, (-20 * Math.PI) / 180);
  return el;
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
