/** Which ink vignette suits a production stage, read from its (free-text) name. */
export type InkScene =
  'bamboo' | 'split' | 'dry' | 'drill' | 'paper' | 'paint' | 'finish' | 'inspect' | 'done';

const RULES: [InkScene, RegExp][] = [
  ['split', /chẻ|vót/],
  ['dry', /phơi|sấy/],
  ['drill', /khoan|xâu|chốt|ghép/],
  ['paper', /bồi|dán|giấy|vải/],
  ['paint', /vẽ|in |in$|hoa văn|thư pháp/],
  ['inspect', /kiểm/],
  ['done', /thành phẩm|đóng gói|giao/],
  ['finish', /hoàn thiện/],
  ['bamboo', /tre|nứa|chọn/],
];

export function inkScene(stageName: string): InkScene {
  const name = stageName.normalize('NFC').toLowerCase();
  return RULES.find(([, rule]) => rule.test(name))?.[0] ?? 'finish';
}
