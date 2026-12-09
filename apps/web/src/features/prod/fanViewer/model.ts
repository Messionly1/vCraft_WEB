// Mô hình quạt xem 3D ở trang chi tiết sản phẩm (SCR-06): các lớp cấu tạo, góc nhìn dựng sẵn,
// và cách nối mỗi lớp với công đoạn trong nhật ký lô (stageName của Milestone).

export type LayerId = 'ribs' | 'leaf' | 'art' | 'rivet';

export interface FanLayer {
  id: LayerId;
  label: string;
  /** Short note shown when the lot has no matching milestone. */
  note: string;
  /** Depth in the exploded view, in layer units (front is positive). */
  depth: number;
}

/** Leaf label follows the product material: silk, cloth or paper. */
export function leafLabel(material?: string | null) {
  const text = (material ?? '').toLowerCase();
  if (text.includes('lụa')) return 'Lụa căng';
  if (text.includes('vải')) return 'Vải bồi';
  return 'Giấy bồi';
}

export function fanLayers(material?: string | null): FanLayer[] {
  return [
    {
      id: 'ribs',
      label: 'Nan tre',
      note: 'Tre già chẻ thành nan, vót mỏng đều tay rồi phơi khô để nan không cong vênh.',
      depth: -1,
    },
    {
      id: 'leaf',
      label: leafLabel(material),
      note: 'Lớp mặt quạt được bồi lên khung nan, gấp nếp theo từng nan.',
      depth: 0,
    },
    {
      id: 'art',
      label: 'Tranh vẽ',
      note: 'Hoa văn vẽ tay hoặc in lên mặt quạt sau khi bồi khô.',
      depth: 1,
    },
    {
      id: 'rivet',
      label: 'Đinh chốt',
      note: 'Khoan lỗ đầu nan, xâu chốt để quạt xòe khép nhẹ mà không lỏng.',
      depth: 2,
    },
  ];
}

const STAGE_KEYWORDS: Record<LayerId, string[]> = {
  rivet: ['chốt', 'khoan'],
  art: ['vẽ', 'hoa văn'],
  leaf: ['bồi', 'giấy', 'vải', 'lụa'],
  ribs: ['nan', 'tre', 'nứa'],
};

/** Which layer a production stage built, or null for stages that touch the whole fan. */
export function layerOfStage(stageName: string): LayerId | null {
  const name = ` ${stageName.toLowerCase()} `;
  // Order matters: "Khoan lỗ, xâu chốt, ghép khung" is the rivet (it also says "khung"),
  // and "Bồi giấy" must win over the generic paper words in the art stage.
  for (const id of ['rivet', 'art', 'leaf', 'ribs'] as const) {
    if (STAGE_KEYWORDS[id].some((word) => name.includes(word))) return id;
  }
  return null;
}

export interface View {
  rx: number;
  ry: number;
  zoom: number;
  /** Camera shift in % of the stage, before zoom. */
  x: number;
  y: number;
}

export type PresetId = 'overview' | 'art' | 'back' | 'ribs' | 'rivet';

export const PRESETS: { id: PresetId; label: string; view: View; explode: number }[] = [
  { id: 'overview', label: 'Toàn cảnh', view: { rx: 12, ry: 0, zoom: 1, x: 0, y: 0 }, explode: 0 },
  { id: 'art', label: 'Mặt tranh', view: { rx: 0, ry: 0, zoom: 1.65, x: 0, y: 12 }, explode: 0 },
  { id: 'back', label: 'Mặt sau', view: { rx: 10, ry: 180, zoom: 1, x: 0, y: 0 }, explode: 0 },
  {
    id: 'ribs',
    label: 'Nan tre',
    view: { rx: 18, ry: -34, zoom: 1.05, x: 0, y: 0 },
    explode: 0.65,
  },
  {
    id: 'rivet',
    label: 'Đinh chốt',
    view: { rx: 8, ry: -24, zoom: 2.6, x: 0, y: -30 },
    explode: 0.3,
  },
];

export const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** Spread limits of the fan, in degrees. */
export const SPREAD_MIN = 24;
export const SPREAD_MAX = 168;

/** Rib angles (deg, 0 = straight up) for a fan of `count` ribs opened to `spread` degrees. */
export function ribAngles(count: number, spread: number) {
  const s = clamp(spread, 0, 180);
  if (count < 2) return [0];
  return Array.from({ length: count }, (_, i) => -s / 2 + (s * i) / (count - 1));
}

/** Pixels between two layers in the exploded view. */
export function layerGap(explode: number) {
  return 3 + clamp(explode, 0, 1) * 56;
}
