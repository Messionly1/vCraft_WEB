// "Mưa quạt": vài chục chiếc quạt nhỏ rơi qua màn hình trong ~2 giây, cho khoảnh khắc đáng mừng
// (Buyer chốt báo giá). Chỉ dùng transform / opacity (Web Animations API), không chặn thao tác,
// bỏ qua khi người dùng bật giảm chuyển động.

const COLOURS = ['#B3261E', '#D3AC72', '#8B5A2B', '#2F6B3A', '#2E5A88', '#E35D4F'];

function fanSvg(colour: string) {
  return (
    `<svg viewBox="0 0 24 24" width="100%" height="100%">` +
    `<path d="M2 13Q12 1 22 13L12 21Z" fill="${colour}"/>` +
    `<path d="M12 21 5 9M12 21 9 6M12 21V5M12 21 15 6M12 21 19 9" stroke="#FCF9F2" stroke-opacity=".55" stroke-width=".8"/>` +
    `</svg>`
  );
}

export function celebrate({ count = 32 }: { count?: number } = {}) {
  if (typeof document === 'undefined' || typeof Element.prototype.animate !== 'function') return;
  if (window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) return;
  const layer = document.createElement('div');
  layer.setAttribute('aria-hidden', 'true');
  layer.style.cssText = 'position:fixed;inset:0;pointer-events:none;overflow:hidden;z-index:60';
  const height = window.innerHeight;
  let longest = 0;
  for (let i = 0; i < count; i++) {
    const piece = document.createElement('span');
    const size = 14 + Math.random() * 14;
    piece.style.cssText = `position:absolute;top:-32px;left:${Math.random() * 100}%;width:${size}px;height:${size}px`;
    piece.innerHTML = fanSvg(COLOURS[i % COLOURS.length]!);
    layer.appendChild(piece);
    const duration = 1500 + Math.random() * 1100;
    const delay = Math.random() * 350;
    longest = Math.max(longest, duration + delay);
    const drift = (Math.random() - 0.5) * 160;
    const spin = (Math.random() - 0.5) * 720;
    piece.animate(
      [
        { transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
        { transform: `translate(${drift}px, ${height + 64}px) rotate(${spin}deg)`, opacity: 0.85 },
      ],
      { duration, delay, easing: 'cubic-bezier(0.25, 0.6, 0.45, 1)', fill: 'both' },
    );
  }
  document.body.appendChild(layer);
  window.setTimeout(() => layer.remove(), longest + 100);
}
