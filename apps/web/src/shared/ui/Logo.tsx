import { cn } from './cn';

export interface LogoProps {
  variant?: 'full' | 'mark';
  size?: number;
  className?: string;
}

export function Logo({
  variant = 'full',
  size = variant === 'full' ? 160 : 48,
  className,
}: LogoProps) {
  const full = variant === 'full';
  const viewWidth = full ? 160 : 48;

  return (
    <svg
      role="img"
      aria-label="vCraft"
      viewBox={`0 0 ${viewWidth} 48`}
      width={size}
      height={(size * 48) / viewWidth}
      className={cn('shrink-0', className)}
    >
      <path
        d="M24 42 4 16Q24-4 44 16L24 42ZM24 42 13 9M24 42V6M24 42 35 9"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      {full && (
        <text
          x="53"
          y="35"
          fill="currentColor"
          fontSize="32"
          className="font-display font-bold"
          aria-hidden="true"
        >
          vCraft
        </text>
      )}
    </svg>
  );
}
