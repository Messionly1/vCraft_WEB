import { Link, type LinkProps } from 'react-router-dom';
import { cn } from './cn';

/** A compact, readable destination link for section headers and work queues. */
export function ActionLink({ className, children, ...props }: LinkProps) {
  return (
    <Link
      {...props}
      className={cn(
        'group inline-flex min-h-touch items-center gap-2 rounded-control border border-paper-edge bg-paper-light px-3 text-sm font-semibold text-brand-dark shadow-card transition-colors hover:border-brand-300 hover:bg-brand-50',
        className,
      )}
    >
      {children}
      <span
        aria-hidden="true"
        className="transition-transform group-hover:translate-x-0.5 motion-reduce:transition-none"
      >
        →
      </span>
    </Link>
  );
}
