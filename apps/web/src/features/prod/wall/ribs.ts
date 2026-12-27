import { LEAF, fanPolygon, leafFrame, ribAngles } from './fanShape';

// The ribs are the same on every fan. Inline SVG meant about 45 elements per fan, close to 1,000 on a
// full wall, all of them styled and laid out before the products could show. One shared background
// image draws them without adding any element.

/** Share of the photo frame added on each side; `.vc-leaf-ribs` uses the same value as its inset. */
export const RIBS_MARGIN = 0.04;

const W = 150;
const H = W / LEAF.aspect;
const n = (value: number) => Number(value.toFixed(2));

/** Bamboo ribs, pleats, guards and rivet of the LEAF fan as a standalone SVG document. */
export function ribsSvg(): string {
  const { pivot, radius } = leafFrame();
  const px = pivot.x * W;
  const py = pivot.y * W;
  const r = radius * W;
  const angles = ribAngles();
  const ray = (a: number, from: number, to: number) =>
    `M${n(px + from * r * Math.sin(a))} ${n(py - from * r * Math.cos(a))}` +
    `L${n(px + to * r * Math.sin(a))} ${n(py - to * r * Math.cos(a))}`;
  const pleats = angles.slice(1, -1);
  const rays = (list: number[], from: number, to: number) =>
    list.map((a) => ray(a, from, to)).join('');
  const edge = fanPolygon()
    .slice(0, LEAF.outerSteps)
    .map(([x, y]) => `${n((x / 100) * W)},${n((y / 100) * H)}`)
    .join(' ');
  const stroke = (d: string, colour: string, width: number, extra = '') =>
    `<path d="${d}" stroke="${colour}" stroke-width="${width}"${extra}/>`;
  const round = ' stroke-linecap="round"';
  const box = [
    n(-RIBS_MARGIN * W),
    n(-RIBS_MARGIN * H),
    n((1 + 2 * RIBS_MARGIN) * W),
    n((1 + 2 * RIBS_MARGIN) * H),
  ].join(' ');
  return (
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box}" preserveAspectRatio="none">` +
    `<style>*{vector-effect:non-scaling-stroke;fill:none}circle{fill:#523419}</style>` +
    stroke(
      rays(
        pleats.filter((_, i) => i % 2 === 0),
        LEAF.inner,
        1,
      ),
      'rgb(255 250 235/.35)',
      1,
    ) +
    stroke(
      rays(
        pleats.filter((_, i) => i % 2 === 1),
        LEAF.inner,
        1,
      ),
      'rgb(43 33 24/.22)',
      1,
    ) +
    stroke(rays(angles, 0, LEAF.inner), '#b8925a', 2.2, round) +
    `<polyline points="${edge}" stroke="rgb(110 70 34/.55)" stroke-width="1.4"/>` +
    stroke(rays([angles[0]!, angles[angles.length - 1]!], 0, 1.02), '#6e4622', 3, round) +
    `<circle cx="${n(px)}" cy="${n(py)}" r="2.4" stroke="#d3ac72" stroke-width="1"/>` +
    `</svg>`
  );
}

/** The ribs as a CSS `background-image` value. */
export function ribsImage(): string {
  return `url("data:image/svg+xml,${encodeURIComponent(ribsSvg())}")`;
}
