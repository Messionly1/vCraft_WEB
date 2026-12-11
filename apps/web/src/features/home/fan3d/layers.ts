// Khối "Cấu tạo chiếc quạt" ở trang chủ: các lớp của quạt và góc nhìn dựng sẵn.
// Tên công đoạn khớp 9 công đoạn mẫu trong seed (prod.seed.ts STAGES).

import type { CraftSound } from '../../../shared/lib/fanSound';

export type LayerId = 'ribs' | 'leaf' | 'art' | 'rivet';

/** Sound each layer makes when picked (shared/lib/fanSound.ts). */
export const LAYER_SOUND: Record<LayerId, CraftSound> = {
  ribs: 'tre',
  leaf: 'giay',
  art: 'mau',
  rivet: 'chot',
};

export interface FanLayer {
  id: LayerId;
  label: string;
  note: string;
  stages: string[];
}

export const LAYERS: FanLayer[] = [
  {
    id: 'ribs',
    label: 'Nan tre',
    note: 'Tre già chẻ thành nan, vót mỏng đều tay rồi phơi khô để nan không cong vênh. Hai nan cái ngoài cùng bản to, giữ dáng cho cả chiếc quạt.',
    stages: ['Chọn tre / nứa', 'Chẻ & vót nan', 'Phơi / sấy nan'],
  },
  {
    id: 'leaf',
    label: 'Giấy bồi',
    note: 'Giấy dó hoặc vải được bồi lên khung nan rồi gấp theo từng nan: nếp lồi, nếp lõm nối nhau để quạt xếp gọn.',
    stages: ['Bồi giấy / vải'],
  },
  {
    id: 'art',
    label: 'Tranh vẽ',
    note: 'Vẽ tay hoặc in khi giấy đã khô: sơn thủy, trúc, chim én, chữ thư pháp và con dấu đỏ của hộ làm.',
    stages: ['Vẽ / in hoa văn'],
  },
  {
    id: 'rivet',
    label: 'Đinh chốt',
    note: 'Khoan lỗ đầu nan, xâu chốt để quạt xòe khép nhẹ tay mà không lỏng. Quạt quà tặng buộc thêm tua đỏ ở chốt.',
    stages: ['Khoan lỗ, xâu chốt, ghép khung'],
  },
];

export type PresetId = 'overview' | 'art' | 'back' | 'ribs' | 'rivet';

export interface CameraPose {
  /** Camera position and the point it looks at, in fan units (leaf radius 1). */
  position: [number, number, number];
  target: [number, number, number];
}

export const PRESETS: { id: PresetId; label: string; pose: CameraPose; explode: number }[] = [
  {
    id: 'overview',
    label: 'Toàn cảnh',
    pose: { position: [0, 0.7, 3.4], target: [0, 0.42, 0] },
    explode: 0,
  },
  {
    id: 'art',
    label: 'Mặt tranh',
    // Same framing as the back view, mirrored: at 1.8 the leaf overflowed the canvas.
    pose: { position: [0, 0.75, 3.3], target: [0, 0.42, 0] },
    explode: 0,
  },
  {
    id: 'back',
    label: 'Mặt sau',
    pose: { position: [0, 0.75, -3.3], target: [0, 0.42, 0] },
    explode: 0,
  },
  {
    id: 'ribs',
    label: 'Nan tre',
    pose: { position: [-2.3, 0.3, -2.2], target: [0, 0.35, 0] },
    explode: 0.7,
  },
  {
    id: 'rivet',
    label: 'Đinh chốt',
    pose: { position: [0.85, 0.4, 1.3], target: [0, 0.12, 0] },
    explode: 0,
  },
];

export const SPREAD_MIN = 16;
export const SPREAD_MAX = 170;
export const SPREAD_OPEN = 150;

/** How far each layer is built, 0 … 1 (QR trace "Hộ chiếu chiếc quạt"). */
export interface FanBuild {
  ribs: number;
  rivet: number;
  leaf: number;
  art: number;
}

export const BUILT: FanBuild = { ribs: 1, rivet: 1, leaf: 1, art: 1 };
