import { useEffect, useRef, useState } from 'react';
import { cn } from '../../../shared/ui';
import { sealLines } from './detailLogic';

// Con dấu son of the workshop: its name cut into a red square seal, one or two words a line, pressed onto
// the page when it scrolls into view (same press as the QR trace seal, index.css `.vc-seal-press`).

export function ShowroomSeal({ name, className }: { name: string; className?: string }) {
  const lines = sealLines(name);
  const ref = useRef<SVGSVGElement>(null);
  const [pressed, setPressed] = useState(false);
  useEffect(() => {
    const node = ref.current;
    if (!node || typeof IntersectionObserver === 'undefined') {
      setPressed(true);
      return;
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setPressed(true);
          observer.disconnect();
        }
      },
      { threshold: 0.5 },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, []);
  // Font size from the longest line (≈0.6 em per character in Lora bold) and the line count.
  const longest = Math.max(...lines.map((line) => line.join(' ').length), 1);
  const size = Math.min(26, 70 / (longest * 0.6), 66 / Math.max(lines.length, 1));
  const top = 50 - ((lines.length - 1) * size * 1.15) / 2;
  const filterId = `vc-seal-ink-${name.length}`;
  return (
    <svg
      ref={ref}
      viewBox="0 0 100 100"
      role="img"
      aria-label={`Dấu son của ${name}`}
      className={cn('vc-seal', pressed ? 'vc-seal-press' : 'opacity-0', className)}
    >
      <defs>
        <filter id={filterId}>
          <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="2" seed={name.length} />
          <feDisplacementMap in="SourceGraphic" scale="2.4" />
        </filter>
      </defs>
      <g filter={`url(#${filterId})`}>
        <rect x="4" y="4" width="92" height="92" rx="7" className="fill-accent" />
        <rect
          x="10"
          y="10"
          width="80"
          height="80"
          rx="4"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.6"
          className="text-paper-light"
        />
        {lines.map((line, r) => (
          <text
            key={r}
            x="50"
            y={top + r * size * 1.15}
            textAnchor="middle"
            dominantBaseline="middle"
            fontSize={size}
            className="fill-paper-light font-display font-bold"
          >
            {line.join(' ')}
          </text>
        ))}
      </g>
    </svg>
  );
}
