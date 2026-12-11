// Phiếu đặt chế tác (SCR-13): thông số quạt theo ý người mua, bản vẽ kỹ thuật và tỉ trọng công.
// Hợp đồng RFQ không có trường số nan, chiều dài nan, chất liệu mặt hay vị trí logo, nên các thông số
// này đi vào mô tả bằng MỘT câu (thay câu cũ nếu có), như SizeHelper làm với kích thước.

export type Face = 'giay-do' | 'lua' | 'vai';
export type LogoSpot = 'khong' | 'giua' | 'trai' | 'phai';

export interface FanSpec {
  ribs: number;
  /** Rib length in cm (= length of the folded fan). */
  ribCm: number;
  face: Face;
  logo: LogoSpot;
}

export const RIBS_MIN = 10;
export const RIBS_MAX = 40;
export const RIB_CM_MIN = 15;
export const RIB_CM_MAX = 60;

export const FACES: { id: Face; label: string }[] = [
  { id: 'giay-do', label: 'Giấy dó' },
  { id: 'lua', label: 'Lụa' },
  { id: 'vai', label: 'Vải' },
];

export const LOGO_SPOTS: { id: LogoSpot; label: string }[] = [
  { id: 'khong', label: 'Không in' },
  { id: 'giua', label: 'Giữa mặt quạt' },
  { id: 'trai', label: 'Góc trái' },
  { id: 'phai', label: 'Góc phải' },
];

export const DEFAULT_SPEC: FanSpec = { ribs: 20, ribCm: 25, face: 'giay-do', logo: 'giua' };

/** Paper band: the leaf covers the outer part of the ribs (as on the partner workshops' fans). */
export const LEAF_SHARE = 0.55;

// Stops at the first full stop: the generated line has none inside, and the buyer may keep writing
// after it on the same line ("… giữa mặt quạt. Giao trước Tết.").
const SENTENCE = /Thông số chế tác: [^\n.]*\./;

/** The one line written into the description. */
export function specSentence(spec: FanSpec) {
  const face = FACES.find((f) => f.id === spec.face)!.label.toLowerCase();
  const logo =
    spec.logo === 'khong'
      ? 'không in logo'
      : `in logo ở ${LOGO_SPOTS.find((l) => l.id === spec.logo)!.label.toLowerCase()}`;
  return (
    `Thông số chế tác: ${spec.ribs} nan, nan dài ${spec.ribCm} cm ` +
    `(mặt quạt cao khoảng ${Math.round(spec.ribCm * LEAF_SHARE)} cm), mặt ${face}, ${logo}.`
  );
}

/** Spec read back from a description that already holds the line, so editing a request keeps it. */
export function readSpec(description: string): FanSpec | null {
  const line = SENTENCE.exec(description)?.[0];
  if (!line) return null;
  const ribs = Number(/(\d+) nan,/.exec(line)?.[1]);
  const ribCm = Number(/nan dài (\d+) cm/.exec(line)?.[1]);
  if (!ribs || !ribCm) return null;
  const face = FACES.find((f) => line.includes(`mặt ${f.label.toLowerCase()},`))?.id ?? 'giay-do';
  const logo =
    LOGO_SPOTS.find((l) => l.id !== 'khong' && line.includes(l.label.toLowerCase()))?.id ?? 'khong';
  return { ribs, ribCm, face, logo };
}

/** Description with the spec line put in (replacing an older one); null if it would pass 5.000 characters. */
export function describeWithSpec(description: string, spec: FanSpec, max = 5000) {
  const line = specSentence(spec);
  const next = SENTENCE.test(description)
    ? description.replace(SENTENCE, line)
    : description.trim()
      ? `${description.trimEnd()}\n${line}`
      : line;
  return next.length > max ? null : next;
}

// ——— Tỉ trọng công ———

export interface Share {
  label: string;
  weight: number;
  /** Percent of the whole, rounded so that all shares add up to 100. */
  percent: number;
}

/** Relative hand-work of a stage, guessed from its name (stages come from the API). */
function stageWeight(name: string, face: Face) {
  const n = name.toLowerCase();
  if (n.includes('vót') || n.includes('chẻ')) return 20;
  if (n.includes('bồi')) return face === 'giay-do' ? 18 : 24;
  if (n.includes('vẽ') || n.includes('in ') || n.includes('hoa văn') || n.includes('viết'))
    return 24;
  if (n.includes('khoan') || n.includes('chốt') || n.includes('ghép')) return 10;
  if (n.includes('tre') || n.includes('nứa')) return 8;
  if (n.includes('phơi') || n.includes('sấy') || n.includes('nhuộm')) return 6;
  return 6;
}

/**
 * Share of materials and of each chosen stage in the value of one fan. Proportions only, never a price:
 * prices come from the workshops' sealed bids (FR-BID).
 */
export function laborShares(stageNames: string[], face: Face): Share[] {
  const items = [
    {
      label: `Nguyên liệu (tre, ${face === 'giay-do' ? 'giấy dó' : face === 'lua' ? 'lụa' : 'vải'}, hồ, chốt)`,
      weight: face === 'lua' ? 30 : 20,
    },
    ...stageNames.map((label) => ({ label, weight: stageWeight(label, face) })),
  ];
  const total = items.reduce((sum, item) => sum + item.weight, 0);
  const shares = items.map((item) => ({
    ...item,
    percent: Math.floor((item.weight / total) * 100),
  }));
  // Hand the rounding leftovers to the biggest shares so the bar adds up to 100 %.
  let left = 100 - shares.reduce((sum, s) => sum + s.percent, 0);
  for (const s of [...shares].sort((a, b) => b.weight - a.weight)) {
    if (left <= 0) break;
    s.percent++;
    left--;
  }
  return shares;
}
