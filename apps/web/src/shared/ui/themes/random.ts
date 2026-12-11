// Seeded randomness for the theme art: the same seed draws the same crackle, flecks and motes on
// every render and on the server, so nothing jumps between renders.

/** mulberry32: small, fast, good enough for decoration. Returns a function giving 0…1. */
export function seeded(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/**
 * Eggshell inlay (khảm vỏ trứng): a jittered grid of small four-sided chips inside a circle, each
 * shrunk toward its centre so dark lacquer shows in the cracks. Returns one SVG path per shade.
 */
export function eggshellChips(
  cx: number,
  cy: number,
  r: number,
  cell: number,
  seed: number,
  shades = 3,
): string[] {
  const rand = seeded(seed);
  const n = Math.ceil((2 * r) / cell) + 1;
  const x0 = cx - r;
  const y0 = cy - r;
  const jitter = cell * 0.32;
  const pts: [number, number][][] = [];
  for (let j = 0; j <= n; j++) {
    const row: [number, number][] = [];
    for (let i = 0; i <= n; i++) {
      row.push([
        x0 + i * cell + (rand() - 0.5) * 2 * jitter,
        y0 + j * cell + (rand() - 0.5) * 2 * jitter,
      ]);
    }
    pts.push(row);
  }
  const paths = Array.from({ length: shades }, () => '');
  const gap = Math.max(0.6, cell * 0.09);
  for (let j = 0; j < n; j++) {
    for (let i = 0; i < n; i++) {
      const quad = [pts[j]![i]!, pts[j]![i + 1]!, pts[j + 1]![i + 1]!, pts[j + 1]![i]!];
      const mx = quad.reduce((s, p) => s + p[0], 0) / 4;
      const my = quad.reduce((s, p) => s + p[1], 0) / 4;
      if (Math.hypot(mx - cx, my - cy) > r - cell * 0.4) continue;
      // Some chips split diagonally, like a shell crushed under the palette knife.
      const pieces =
        rand() < 0.35
          ? [
              [quad[0]!, quad[1]!, quad[2]!],
              [quad[0]!, quad[2]!, quad[3]!],
            ]
          : [quad];
      for (const piece of pieces) {
        const px = piece.reduce((s, p) => s + p[0], 0) / piece.length;
        const py = piece.reduce((s, p) => s + p[1], 0) / piece.length;
        const d = piece
          .map(([x, y], k) => {
            const len = Math.hypot(x - px, y - py) || 1;
            const sx = x - ((x - px) / len) * gap;
            const sy = y - ((y - py) / len) * gap;
            return `${k ? 'L' : 'M'}${sx.toFixed(1)} ${sy.toFixed(1)}`;
          })
          .join('');
        paths[Math.floor(rand() * shades)] += `${d}Z`;
      }
    }
  }
  return paths;
}

/** Scattered gold-leaf flecks: small rotated squares. */
export function goldFlecks(
  width: number,
  height: number,
  count: number,
  seed: number,
): { x: number; y: number; s: number; a: number; o: number }[] {
  const rand = seeded(seed);
  return Array.from({ length: count }, () => ({
    x: Math.round(rand() * width),
    y: Math.round(rand() * height),
    s: 1.5 + rand() * 4.5,
    a: Math.round(rand() * 90),
    o: 0.25 + rand() * 0.6,
  }));
}
