// Sinh ảnh minh họa cho xưởng hư cấu dùng ở K7 (không phải ảnh chụp, không lấy ảnh của xưởng nào).
// Màu và họa tiết nan quạt theo design token (05-ui-spec §2). Chạy lại (từ apps/api): npx tsx prisma/seed/assets/workshops/xuong-hoa-an-minh-hoa/generate.ts
import { mkdirSync } from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';

const W = 1600;
const H = 1200;
const images = [
  { file: 'gallery/01-san-xuong-mh.jpg', fan: '#C1904F', rib: '#6E4622', caption: 'Sân xưởng' },
  { file: 'gallery/02-ban-lam-nan-mh.jpg', fan: '#E4CBA0', rib: '#8B5A2B', caption: 'Bàn làm nan' },
  { file: 'gallery/03-gian-phoi-mh.jpg', fan: '#E35D4F', rib: '#8C1C16', caption: 'Giàn phơi quạt' },
  { file: 'products/01-quat-giay-mau-mh.jpg', fan: '#B3261E', rib: '#523419', caption: 'Quạt giấy mẫu' },
];

function fan(cx: number, cy: number, r: number, inner: number, color: string, rib: string) {
  const ribs = 13;
  const start = Math.PI * 1.08;
  const end = Math.PI * 1.92;
  const point = (radius: number, angle: number) => `${cx + radius * Math.cos(angle)} ${cy + radius * Math.sin(angle)}`;
  const leaf = `M${point(inner, start)} L${point(r, start)} A${r} ${r} 0 0 1 ${point(r, end)} L${point(inner, end)} A${inner} ${inner} 0 0 0 ${point(inner, start)}Z`;
  const lines = Array.from({ length: ribs }, (_, i) => {
    const a = start + ((end - start) * i) / (ribs - 1);
    return `<line x1="${cx}" y1="${cy}" x2="${cx + (r - 6) * Math.cos(a)}" y2="${cy + (r - 6) * Math.sin(a)}" stroke="${rib}" stroke-width="7" stroke-linecap="round"/>`;
  }).join('');
  const folds = Array.from({ length: ribs - 1 }, (_, i) => {
    const a = start + ((end - start) * (i + 0.5)) / (ribs - 1);
    return `<line x1="${cx + inner * Math.cos(a)}" y1="${cy + inner * Math.sin(a)}" x2="${cx + r * Math.cos(a)}" y2="${cy + r * Math.sin(a)}" stroke="#2B2118" stroke-opacity="0.12" stroke-width="3"/>`;
  }).join('');
  return `${lines}<path d="${leaf}" fill="${color}" stroke="${rib}" stroke-width="6"/>${folds}<circle cx="${cx}" cy="${cy}" r="22" fill="${rib}"/>`;
}

function svg({ fan: color, rib, caption }: (typeof images)[number]) {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}">
  <defs>
    <pattern id="p" patternUnits="userSpaceOnUse" width="120" height="120" viewBox="0 0 64 64">
      <path d="M10 26Q32 6 54 26L32 52ZM17 32Q32 19 47 32M24 41Q32 34 40 41M32 52 22 19M32 52V16M32 52 42 19" fill="none" stroke="#8B5A2B" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
    </pattern>
  </defs>
  <rect width="100%" height="100%" fill="#F7F1E3"/>
  <rect width="100%" height="100%" fill="url(#p)" opacity="0.12"/>
  ${fan(800, 900, 620, 220, color, rib)}
  <!-- Nhãn ở giữa ảnh để ảnh bìa (cắt phần giữa) và thumbnail vuông vẫn thấy chữ "Ảnh minh họa" -->
  <rect x="${W / 2 - 380}" y="${H / 2 - 50}" width="760" height="100" rx="20" fill="#FCF9F2" fill-opacity="0.94" stroke="#DCCBA8" stroke-width="3"/>
  <text x="${W / 2}" y="${H / 2 + 16}" text-anchor="middle" font-family="Segoe UI, Be Vietnam Pro, Arial, sans-serif" font-size="44" font-weight="700" fill="#2B2118">Ảnh minh họa · ${caption}</text>
</svg>`;
}

void (async () => {
  for (const image of images) {
    const out = path.join(__dirname, image.file);
    mkdirSync(path.dirname(out), { recursive: true });
    await sharp(Buffer.from(svg(image))).jpeg({ quality: 82, mozjpeg: true }).toFile(out);
    console.log('wrote', image.file);
  }
})();
