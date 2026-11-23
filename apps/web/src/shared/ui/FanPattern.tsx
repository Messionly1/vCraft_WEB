import { useId } from 'react';
import { cn } from './cn';

const tileSizes = {
  sparse: 96,
  regular: 72,
  dense: 48,
};

export interface FanPatternProps {
  density?: keyof typeof tileSizes;
  opacity?: number;
  className?: string;
}

export function FanPattern({ density = 'regular', opacity = 0.1, className }: FanPatternProps) {
  const patternId = useId();
  const tileSize = tileSizes[density];

  return (
    <svg
      aria-hidden="true"
      className={cn('pointer-events-none absolute inset-0 h-full w-full', className)}
      opacity={opacity}
    >
      <defs>
        <pattern
          id={patternId}
          patternUnits="userSpaceOnUse"
          width={tileSize}
          height={tileSize}
          viewBox="0 0 64 64"
        >
          <path
            d="M10 26Q32 6 54 26L32 52ZM17 32Q32 19 47 32M24 41Q32 34 40 41M32 52 22 19M32 52V16M32 52 42 19"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </pattern>
      </defs>
      <rect width="100%" height="100%" fill={`url(#${patternId})`} />
    </svg>
  );
}
