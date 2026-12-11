import type { Swatch } from '../wall/swatch';

// Names of the colour groups a photo falls into when the fan wall is sorted by colour
// (`colourKey` in ../wall/swatch.ts walks the wheel from crimson). Named after fan papers and dyes.

const GROUPS: [number, string][] = [
  [20, 'đỏ son'],
  [45, 'cam đất'],
  [70, 'vàng nghệ'],
  [170, 'xanh lá tre'],
  [260, 'xanh chàm'],
  [345, 'tím, hồng sen'],
  [360, 'đỏ son'],
];

export function colourGroup(swatch: Swatch | null): string | undefined {
  if (!swatch) return undefined;
  if (swatch.hue === null) return 'màu mộc (giấy dó, tre, nâu, trắng, đen)';
  const hue = ((swatch.hue % 360) + 360) % 360;
  return GROUPS.find(([limit]) => hue < limit)?.[1];
}
