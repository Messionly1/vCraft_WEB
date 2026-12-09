// "Thiết kế quạt của bạn": các lựa chọn, câu mô tả gửi sang form yêu cầu báo giá,
// và bản nháp chuyển qua sessionStorage (người mua có thể phải đăng nhập giữa chừng).

export type PatternId = 'son-thuy' | 'hoa-dao' | 'thu-phap';
export type PaperId = 'do-nga' | 'giay-trang' | 'lua-do' | 'lua-ngoc';
export type TasselId = 'do' | 'vang' | 'ngoc';

export interface Paper {
  id: PaperId;
  label: string;
  base: string;
  edge: string;
  ink: string;
  silk: boolean;
}

export const PATTERNS: { id: PatternId; label: string }[] = [
  { id: 'son-thuy', label: 'Sơn thủy, trúc' },
  { id: 'hoa-dao', label: 'Hoa đào, chim én' },
  { id: 'thu-phap', label: 'Thư pháp' },
];

export const PAPERS: Paper[] = [
  {
    id: 'do-nga',
    label: 'Giấy dó ngà',
    base: '#E9D3A6',
    edge: '#F4E6C6',
    ink: '#2B2118',
    silk: false,
  },
  {
    id: 'giay-trang',
    label: 'Giấy trắng',
    base: '#EFEAE0',
    edge: '#FAF8F3',
    ink: '#2B2118',
    silk: false,
  },
  {
    id: 'lua-do',
    label: 'Lụa đỏ son',
    base: '#8A1F17',
    edge: '#A3342A',
    ink: '#F0CD84',
    silk: true,
  },
  {
    id: 'lua-ngoc',
    label: 'Lụa xanh ngọc',
    base: '#1E5A4F',
    edge: '#2A7062',
    ink: '#F1DEA6',
    silk: true,
  },
];

export const TASSELS: { id: TasselId; label: string; color: string }[] = [
  { id: 'do', label: 'Đỏ', color: '#B3261E' },
  { id: 'vang', label: 'Vàng', color: '#D4A62A' },
  { id: 'ngoc', label: 'Xanh ngọc', color: '#2F7A6B' },
];

export const DEFAULT_TITLE = 'Làng quạt Chàng Sơn';
export const TITLE_MAX = 28;

export interface FanDesign {
  pattern: PatternId;
  paper: PaperId;
  tassel: TasselId;
  /** Words painted along the rim; empty means the village name. */
  text: string;
}

export const DEFAULT_DESIGN: FanDesign = {
  pattern: 'son-thuy',
  paper: 'do-nga',
  tassel: 'do',
  text: '',
};

export const paperOf = (id: PaperId) => PAPERS.find((p) => p.id === id) ?? PAPERS[0]!;
export const tasselOf = (id: TasselId) => TASSELS.find((t) => t.id === id) ?? TASSELS[0]!;
export const patternOf = (id: PatternId) => PATTERNS.find((p) => p.id === id) ?? PATTERNS[0]!;

/** Rim words: trimmed, single spaces, at most TITLE_MAX characters. */
export function cleanTitle(text: string) {
  return text.replace(/\s+/g, ' ').trim().slice(0, TITLE_MAX);
}

/** The paragraph written into the RFQ description. */
export function designSummary(design: FanDesign) {
  const title = cleanTitle(design.text);
  const words = title ? `in dòng chữ "${title}" dọc viền quạt` : 'không in chữ riêng';
  return (
    `Mẫu quạt thiết kế trên vCraft: quạt xếp nếp nan tre, mặt ${paperOf(design.paper).label.toLowerCase()}, ` +
    `tranh ${patternOf(design.pattern).label.toLowerCase()}, ${words}, tua ${tasselOf(design.tassel).label.toLowerCase()}. ` +
    'Ảnh mẫu đính kèm.'
  );
}

export interface DesignDraft {
  summary: string;
  /** JPEG data URL of the fan, front view. */
  image: string;
}

const KEY = 'vcraft:fan-design';

export function saveDraft(draft: DesignDraft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
    return true;
  } catch {
    return false;
  }
}

export function readDraft(): DesignDraft | null {
  try {
    const raw = sessionStorage.getItem(KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<DesignDraft>;
    return typeof value.summary === 'string' &&
      typeof value.image === 'string' &&
      value.image.startsWith('data:image/')
      ? { summary: value.summary, image: value.image }
      : null;
  } catch {
    return null;
  }
}

export function clearDraft() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing to clear.
  }
}

/** Turn the stored snapshot back into a file for the upload endpoint. */
export function draftFile(draft: DesignDraft) {
  const [head, body = ''] = draft.image.split(',');
  const type = /data:([^;]+)/.exec(head ?? '')?.[1] ?? 'image/jpeg';
  const bytes = Uint8Array.from(atob(body), (c) => c.charCodeAt(0));
  return new File([bytes], 'mau-quat-vcraft.jpg', { type });
}
