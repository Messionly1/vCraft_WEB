// Xưởng thiết kế quạt (SCR-01): nét vẽ tay bằng cọ mực và ước lượng giờ công cho mẫu đang chọn.
// Thuần (không DOM, không three.js) để kiểm thử được; InkPad.tsx vẽ các nét này lên canvas.
import { R_INNER } from './geometry';
import { cleanTitle, paperOf, type FanDesign, type PatternId } from './design';

// ——— Giờ công ———

export interface HourLine {
  label: string;
  hours: number;
}

const PAINT_HOURS: Record<PatternId, number> = {
  'son-thuy': 2,
  'hoa-dao': 2.5,
  'thu-phap': 1,
};

/**
 * Rough hand-work hours for ONE fan of this design, by layer. Illustrative figures guessed from the
 * stage names, not measured at the workshops; drying in the sun (2–3 days) is not counted.
 */
export function craftHours(design: FanDesign, inked: boolean): HourLine[] {
  const lines: HourLine[] = [
    { label: 'Chọn tre, chẻ và vót nan', hours: 1.5 },
    { label: 'Khoan lỗ, xâu chốt, ghép khung', hours: 0.5 },
    {
      label: `Bồi ${paperOf(design.paper).label.toLowerCase()}`,
      hours: paperOf(design.paper).silk ? 1.5 : 1,
    },
    { label: 'Vẽ tranh trên mặt quạt', hours: PAINT_HOURS[design.pattern] },
  ];
  if (cleanTitle(design.text)) lines.push({ label: 'Viết dòng chữ dọc viền', hours: 0.5 });
  if (inked) lines.push({ label: 'Chép nét vẽ tay của bạn', hours: 1 });
  lines.push({ label: 'Buộc tua, hoàn thiện', hours: 0.25 });
  return lines;
}

export const totalHours = (lines: HourLine[]) => lines.reduce((sum, line) => sum + line.hours, 0);

/** 2.5 → "2,5"; 4 → "4". */
export function formatHours(hours: number) {
  return (Math.round(hours * 100) / 100).toString().replace('.', ',');
}

// ——— Cọ mực ———
// Toạ độ nét vẽ là toạ độ texture lá quạt chuẩn hoá: x, y trong 0…1 của canvas 2:1 (textures.ts),
// chốt quạt ở (0,5; 1), bán kính lá = 1 đơn vị chiều cao.

export const INKS = [
  { id: 'muc', label: 'Mực tàu', color: '#1E1914' },
  { id: 'son', label: 'Đỏ son', color: '#B3261E' },
  { id: 'cham', label: 'Xanh chàm', color: '#24477A' },
  { id: 'nhu', label: 'Nhũ vàng', color: '#B8892B' },
] as const;
export type InkId = (typeof INKS)[number]['id'];

/** Brush tip width, as a fraction of the leaf radius. */
export const BRUSHES = [
  { id: 'manh', label: 'Nét mảnh', size: 0.008 },
  { id: 'vua', label: 'Nét vừa', size: 0.018 },
  { id: 'dam', label: 'Nét đậm', size: 0.034 },
] as const;
export type BrushId = (typeof BRUSHES)[number]['id'];

/** A point of a stroke: position and the tip width there (both in leaf-height units). */
export type InkPoint = [x: number, y: number, width: number];

export interface Stroke {
  ink: InkId;
  points: InkPoint[];
}

/** Polar radius (leaf-height units) of a normalised texture point. */
export function leafRadius(x: number, y: number) {
  // x spans two leaf radii (the canvas is 2:1), y one.
  const dx = (x - 0.5) * 2;
  const dy = 1 - y;
  return Math.hypot(dx, dy);
}

/** Whether a normalised point lies on the paper of the leaf (not on the bare ribs, not off the rim). */
export function onLeaf(x: number, y: number) {
  const r = leafRadius(x, y);
  return y <= 1 && r >= R_INNER && r <= 1;
}

/**
 * Tip width for the next point: a brush thins when it moves fast and swells when it lingers,
 * eased towards the target so the line does not jitter. `speed` is leaf-heights per second.
 */
export function brushWidth(size: number, speed: number, previous?: number) {
  const target = size * Math.min(1.5, Math.max(0.35, 1.5 - speed * 0.9));
  return previous === undefined ? target : previous + (target - previous) * 0.35;
}

export const inkColor = (id: InkId) => INKS.find((ink) => ink.id === id)?.color ?? INKS[0].color;
