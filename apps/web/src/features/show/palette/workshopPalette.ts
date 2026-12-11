import { colourKey, type Swatch } from '../../prod/wall/swatch';

// "Sắc màu của xưởng" (SCR-03): each workshop's page takes its accent from its own product photos,
// read in the browser like the fan wall's "Xếp theo màu". Pure so it can be tested.

export interface WorkshopPalette {
  /** Colour of the most common hue family among colourful photos; null when photos are mostly neutral. */
  accent: string | null;
  /** Up to `max` colours, one per hue family, in wall order (reds first, neutrals last). */
  chips: string[];
}

const FAMILY = 30;

export function workshopPalette(swatches: (Swatch | null | undefined)[], max = 6): WorkshopPalette {
  const known = swatches.filter((swatch): swatch is Swatch => Boolean(swatch));
  const families = new Map<number, Swatch[]>();
  for (const swatch of known) {
    const family = swatch.hue === null ? -1 : Math.floor(((swatch.hue + 15) % 360) / FAMILY);
    families.set(family, [...(families.get(family) ?? []), swatch]);
  }
  let accent: string | null = null;
  let most = 0;
  for (const [family, members] of families) {
    if (family === -1) continue;
    if (members.length > most) {
      most = members.length;
      accent = members[0]!.css;
    }
  }
  const chips = [...families.values()]
    .map((members) => members[0]!)
    .sort((a, b) => colourKey(a) - colourKey(b))
    .slice(0, max)
    .map(({ css }) => css);
  return { accent, chips };
}
