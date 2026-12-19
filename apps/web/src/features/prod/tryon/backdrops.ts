// Three ready-made rooms for "Treo thử quạt", drawn on a canvas so the screen and the exported
// picture are the same image. Plain shapes and gradients, no photos.

export type BackdropId = 'voi' | 'nhung' | 'go';

export const BACKDROPS: { id: BackdropId; label: string }[] = [
  { id: 'voi', label: 'Tường vôi' },
  { id: 'nhung', label: 'Sân khấu nhung' },
  { id: 'go', label: 'Sảnh gỗ' },
];

/** Deterministic noise so the walls have texture but redraw identically. */
function rng(seed: number) {
  let s = seed;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function limeWall(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const wall = ctx.createLinearGradient(0, 0, 0, h);
  wall.addColorStop(0, '#efe0b9');
  wall.addColorStop(0.72, '#e6d1a0');
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, w, h);
  const rand = rng(7);
  for (let i = 0; i < 900; i += 1) {
    ctx.fillStyle = `rgba(150,110,50,${rand() * 0.05})`;
    ctx.fillRect(rand() * w, rand() * h * 0.75, 2 + rand() * 30, 1 + rand() * 12);
  }
  // Light from a window on the left.
  const light = ctx.createRadialGradient(w * 0.15, h * 0.2, 0, w * 0.15, h * 0.2, w * 0.7);
  light.addColorStop(0, 'rgba(255,248,225,0.55)');
  light.addColorStop(1, 'rgba(255,248,225,0)');
  ctx.fillStyle = light;
  ctx.fillRect(0, 0, w, h);
  // Wooden wainscot and floor.
  ctx.fillStyle = '#7a4a26';
  ctx.fillRect(0, h * 0.76, w, h * 0.24);
  ctx.fillStyle = '#5e3519';
  ctx.fillRect(0, h * 0.76, w, h * 0.012);
  for (let x = 0; x < w; x += w / 14) {
    ctx.fillStyle = 'rgba(0,0,0,0.12)';
    ctx.fillRect(x, h * 0.772, 2, h * 0.23);
  }
  const shade = ctx.createLinearGradient(0, h * 0.7, 0, h * 0.78);
  shade.addColorStop(0, 'rgba(0,0,0,0)');
  shade.addColorStop(1, 'rgba(60,30,10,0.18)');
  ctx.fillStyle = shade;
  ctx.fillRect(0, h * 0.7, w, h * 0.08);
}

function velvetStage(ctx: CanvasRenderingContext2D, w: number, h: number) {
  ctx.fillStyle = '#3a0c0c';
  ctx.fillRect(0, 0, w, h);
  // Back curtain folds.
  const folds = 22;
  for (let i = 0; i < folds; i += 1) {
    const x = (w / folds) * i;
    const g = ctx.createLinearGradient(x, 0, x + w / folds, 0);
    g.addColorStop(0, '#5c1010');
    g.addColorStop(0.5, '#8e1c18');
    g.addColorStop(1, '#4a0b0b');
    ctx.fillStyle = g;
    ctx.fillRect(x, 0, w / folds + 1, h * 0.8);
  }
  // Spotlight.
  const spot = ctx.createRadialGradient(w / 2, h * 0.42, 0, w / 2, h * 0.42, w * 0.45);
  spot.addColorStop(0, 'rgba(255,220,160,0.35)');
  spot.addColorStop(1, 'rgba(255,220,160,0)');
  ctx.fillStyle = spot;
  ctx.fillRect(0, 0, w, h);
  // Gold valance with tassels.
  ctx.fillStyle = '#b8862e';
  ctx.fillRect(0, 0, w, h * 0.07);
  ctx.fillStyle = '#7a1212';
  for (let x = 0; x < w; x += w / 16) {
    ctx.beginPath();
    ctx.moveTo(x, h * 0.07);
    ctx.quadraticCurveTo(x + w / 32, h * 0.16, x + w / 16, h * 0.07);
    ctx.fill();
  }
  // Side curtains.
  for (const side of [0, 1]) {
    const x0 = side ? w * 0.86 : 0;
    const g = ctx.createLinearGradient(x0, 0, x0 + w * 0.14, 0);
    g.addColorStop(side ? 1 : 0, '#3d0909');
    g.addColorStop(0.5, '#9c2119');
    g.addColorStop(side ? 0 : 1, '#5e1010');
    ctx.fillStyle = g;
    ctx.fillRect(x0, 0, w * 0.14, h);
  }
  // Stage floor.
  const floor = ctx.createLinearGradient(0, h * 0.8, 0, h);
  floor.addColorStop(0, '#2a1408');
  floor.addColorStop(1, '#170a04');
  ctx.fillStyle = floor;
  ctx.fillRect(0, h * 0.8, w, h * 0.2);
  ctx.fillStyle = '#c9963f';
  ctx.fillRect(0, h * 0.8, w, h * 0.006);
}

function woodHall(ctx: CanvasRenderingContext2D, w: number, h: number) {
  const base = ctx.createLinearGradient(0, 0, w, h);
  base.addColorStop(0, '#8a5a32');
  base.addColorStop(1, '#6b4224');
  ctx.fillStyle = base;
  ctx.fillRect(0, 0, w, h);
  const rand = rng(11);
  const panels = 6;
  for (let i = 0; i < panels; i += 1) {
    const x = (w / panels) * i;
    ctx.fillStyle = 'rgba(0,0,0,0.18)';
    ctx.fillRect(x, 0, 3, h * 0.82);
    for (let k = 0; k < 40; k += 1) {
      ctx.strokeStyle = `rgba(40,20,8,${0.05 + rand() * 0.08})`;
      ctx.lineWidth = 1 + rand() * 2;
      ctx.beginPath();
      const gx = x + rand() * (w / panels);
      ctx.moveTo(gx, 0);
      ctx.bezierCurveTo(gx + 8, h * 0.3, gx - 8, h * 0.55, gx + 4, h * 0.82);
      ctx.stroke();
    }
  }
  // Warm lamps.
  for (const lx of [0.2, 0.8]) {
    const lamp = ctx.createRadialGradient(w * lx, h * 0.12, 0, w * lx, h * 0.12, w * 0.3);
    lamp.addColorStop(0, 'rgba(255,214,140,0.45)');
    lamp.addColorStop(1, 'rgba(255,214,140,0)');
    ctx.fillStyle = lamp;
    ctx.fillRect(0, 0, w, h);
  }
  // Red-lacquer rail and floor.
  ctx.fillStyle = '#8e2a1c';
  ctx.fillRect(0, h * 0.82, w, h * 0.025);
  ctx.fillStyle = '#3e2412';
  ctx.fillRect(0, h * 0.845, w, h * 0.155);
}

export function drawBackdrop(ctx: CanvasRenderingContext2D, w: number, h: number, id: BackdropId) {
  if (id === 'nhung') velvetStage(ctx, w, h);
  else if (id === 'go') woodHall(ctx, w, h);
  else limeWall(ctx, w, h);
}

/** A backdrop as a PNG data URL (screen size), for the stage background. */
export function backdropUrl(id: BackdropId, w = 1600, h = 1000) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  if (!ctx) return '';
  drawBackdrop(ctx, w, h, id);
  return canvas.toDataURL('image/jpeg', 0.9);
}
