// "Đóng dấu son": một con triện đỏ đập xuống giữa màn hình, loang mực rồi mờ đi trong ~1,8 giây, cho
// khoảnh khắc mang tính xác nhận (Admin duyệt hồ sơ Artisan, Buyer chốt báo giá). Chỉ trang trí: kết quả
// thật vẫn hiển thị trên trang. Dùng Web Animations API (transform / opacity), không chặn thao tác;
// rung nhẹ trên điện thoại hỗ trợ, có tiếng "cộp" khi người dùng đã bật âm thanh. Giảm chuyển động:
// dấu hiện tại chỗ rồi mờ đi, không đập, không rung.
import { playCraftSound } from '../lib/fanSound';

const INK = '#B3261E';

/** Split the seal text into at most two short lines, the way a square seal is carved. */
export function sealLines(text: string): string[] {
  const words = text.trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return words;
  const half = Math.ceil(words.length / 2);
  return [words.slice(0, half).join(' '), words.slice(half).join(' ')];
}

function sealSvg(lines: string[]) {
  const y = lines.length === 1 ? [62] : [48, 80];
  const size = lines.some((line) => line.length > 6) ? 17 : 21;
  const text = lines
    .map(
      (line, i) =>
        `<text x="60" y="${y[i]}" text-anchor="middle" font-family="Lora, Georgia, serif" font-weight="700" font-size="${size}" fill="${INK}">${escape(line)}</text>`,
    )
    .join('');
  return (
    `<svg viewBox="0 0 120 120" width="100%" height="100%">` +
    `<defs><filter id="vc-stamp-ink"><feTurbulence type="fractalNoise" baseFrequency=".7" numOctaves="2" seed="7"/>` +
    `<feColorMatrix values="0 0 0 0 1 0 0 0 0 1 0 0 0 0 1 0 0 0 -1.1 1.55"/><feComposite in="SourceGraphic" operator="in"/></filter></defs>` +
    `<g filter="url(#vc-stamp-ink)">` +
    `<rect x="6" y="6" width="108" height="108" rx="10" fill="none" stroke="${INK}" stroke-width="7"/>` +
    `<rect x="15" y="15" width="90" height="90" rx="5" fill="none" stroke="${INK}" stroke-width="1.6"/>` +
    `${text}</g></svg>`
  );
}

function escape(value: string) {
  return value.replace(/[&<>"]/g, (c) => `&#${c.charCodeAt(0)};`);
}

export function stampSeal(text: string) {
  if (typeof document === 'undefined' || typeof Element.prototype.animate !== 'function') return;
  const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText =
    'position:fixed;inset:0;display:grid;place-items:center;pointer-events:none;z-index:60';
  const seal = document.createElement('div');
  seal.style.cssText =
    'position:relative;width:min(42vw,11rem);aspect-ratio:1;transform:rotate(-8deg);mix-blend-mode:multiply';
  const splash = document.createElement('span');
  splash.style.cssText = `position:absolute;inset:-12%;border-radius:22%;background:radial-gradient(circle,rgb(179 38 30 / .22),rgb(179 38 30 / 0) 70%);opacity:0`;
  seal.innerHTML = sealSvg(sealLines(text));
  seal.prepend(splash);
  layer.appendChild(seal);
  document.body.appendChild(layer);

  const hold = 1100;
  if (reduced) {
    seal.animate(
      [{ opacity: 0 }, { opacity: 1, offset: 0.15 }, { opacity: 1, offset: 0.8 }, { opacity: 0 }],
      {
        duration: hold + 600,
        fill: 'both',
      },
    );
    window.setTimeout(() => layer.remove(), hold + 700);
    return;
  }
  const impact = 260;
  seal.animate(
    [
      { transform: 'translateY(-14vh) scale(2.3) rotate(-22deg)', opacity: 0 },
      { transform: 'translateY(0) scale(0.92) rotate(-8deg)', opacity: 1, offset: 0.62 },
      { transform: 'scale(1.03) rotate(-8deg)', opacity: 1, offset: 0.8 },
      { transform: 'scale(1) rotate(-8deg)', opacity: 1 },
    ],
    { duration: impact + 160, easing: 'cubic-bezier(0.55, 0, 0.75, 0.4)', fill: 'both' },
  );
  splash.animate(
    [
      { transform: 'scale(0.6)', opacity: 0 },
      { transform: 'scale(1)', opacity: 1, offset: 0.25 },
      { transform: 'scale(1.35)', opacity: 0 },
    ],
    { duration: 700, delay: impact, easing: 'ease-out', fill: 'both' },
  );
  seal.animate([{ opacity: 1 }, { opacity: 0 }], {
    duration: 500,
    delay: impact + hold,
    easing: 'ease-in',
    fill: 'forwards',
  });
  window.setTimeout(() => {
    playCraftSound('chot');
    navigator.vibrate?.(30);
  }, impact);
  window.setTimeout(() => layer.remove(), impact + hold + 550);
}
