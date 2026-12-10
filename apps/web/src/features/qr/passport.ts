// "Hộ chiếu chiếc quạt" (SCR-QR, FR-QR-03): cuộn qua nhật ký thì chiếc quạt 3D dựng dần đúng theo
// các công đoạn đã ghi. Công đoạn được nhận theo tên (9 công đoạn mẫu hoặc tên tự đặt có từ khóa).
import type { Schemas } from '../../shared/api/client';
import { BUILT, type FanBuild } from '../home/fan3d/layers';

type Milestone = Schemas['Milestone'];
export type PassportFocus = 'ribs' | 'rivet' | 'art' | 'overview';

export const EMPTY_BUILD: FanBuild = { ribs: 0, rivet: 0, leaf: 0, art: 0 };

// Specific names first: "Phơi / sấy nan" must not fall into the generic bamboo rule.
const RULES: { test: RegExp; build: Partial<FanBuild>; focus: PassportFocus }[] = [
  { test: /hoàn thiện|kiểm|thành phẩm|đóng gói/i, build: BUILT, focus: 'overview' },
  { test: /vẽ|hoa văn|tranh|in hoa|in họa/i, build: { ribs: 1, leaf: 1, art: 1 }, focus: 'art' },
  { test: /bồi|giấy|vải|lụa/i, build: { ribs: 1, leaf: 1 }, focus: 'overview' },
  { test: /khoan|chốt|ghép|khung/i, build: { ribs: 1, rivet: 1 }, focus: 'rivet' },
  { test: /phơi|sấy/i, build: { ribs: 1 }, focus: 'ribs' },
  { test: /chẻ|vót/i, build: { ribs: 0.7 }, focus: 'ribs' },
  { test: /tre|nứa|nan/i, build: { ribs: 0.35 }, focus: 'ribs' },
];

export function stageRule(stageName: string) {
  return RULES.find(({ test }) => test.test(stageName));
}

const ORDER: (keyof FanBuild)[] = ['ribs', 'rivet', 'leaf', 'art'];

/** Fan built after the first `reached` milestones; a completed batch ends fully built. */
export function passportAt(
  stageNames: string[],
  reached: number,
  completed: boolean,
): { build: FanBuild; focus: PassportFocus } {
  const n = stageNames.length;
  const k = Math.min(n, Math.max(0, reached));
  if (completed && n > 0 && k === n) return { build: { ...BUILT }, focus: 'overview' };
  const known = stageNames.some((name) => stageRule(name));
  if (!known) {
    // A log with only custom names: build the layers in order, evenly over the milestones.
    const level = n ? (k / n) * ORDER.length : 0;
    const build = { ...EMPTY_BUILD };
    ORDER.forEach((key, i) => (build[key] = Math.min(1, Math.max(0, level - i))));
    return { build, focus: 'overview' };
  }
  const build = { ...EMPTY_BUILD };
  let focus: PassportFocus = 'overview';
  for (const name of stageNames.slice(0, k)) {
    const rule = stageRule(name);
    if (!rule) continue;
    for (const key of ORDER) build[key] = Math.max(build[key], rule.build[key] ?? 0);
    focus = rule.focus;
  }
  return { build, focus };
}

/** Canonical text of the log: every public field of every milestone, in order. */
export function canonicalLog(batchCode: string, milestones: Milestone[]) {
  return JSON.stringify({
    batch: batchCode,
    milestones: milestones.map((m) => [
      m.id,
      m.stageName,
      m.performedDate,
      m.description,
      m.images.map((image) => image.id),
      m.createdAt,
    ]),
  });
}

/** SHA-256 of the log as hex, or null where Web Crypto is unavailable (plain-HTTP LAN). */
export async function logFingerprint(batchCode: string, milestones: Milestone[]) {
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) return null;
  const digest = await subtle.digest(
    'SHA-256',
    new TextEncoder().encode(canonicalLog(batchCode, milestones)),
  );
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** "a1b2c3d4 e5f6…" groups of 8 so the hash can be read aloud and compared. */
export function groupHex(hex: string) {
  return hex.match(/.{1,8}/g)?.join(' ') ?? hex;
}
