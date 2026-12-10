import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { useAuth } from '../../../shared/auth/AuthProvider';
import { cn } from '../../../shared/ui';
import { canRequestQuoteFromProduct } from '../../prod/productQuoteAction';
import { directionsUrl } from './sections';

const action =
  'inline-flex min-h-touch min-w-0 flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-control px-3 text-sm font-semibold transition-colors motion-reduce:transition-none focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark';

function Icon({ path }: { path: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      className="h-5 w-5 shrink-0"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d={path} />
    </svg>
  );
}

const PHONE =
  'M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2';
const ROUTE =
  'M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21Zm0-9a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5Z';
const QUOTE = 'M4 5h16v11H8l-4 4V5Zm4 4h8M8 12h5';

/**
 * The three things a visitor comes to do: call, find the way, ask for a wholesale quote. The quote
 * button follows the product page rule: Guest and Buyer only (Admin never creates requests, GV-01;
 * an Artisan, including the owner, does not buy).
 * `docked`: fixed to the bottom of the screen (phones and tablets); otherwise a stacked block for the aside.
 */
export function ActionBar({
  showroom,
  docked,
}: {
  showroom: Pick<Schemas['ShowroomPublic'], 'contactPhone' | 'latitude' | 'longitude' | 'name'>;
  docked: boolean;
}) {
  const { status, user } = useAuth();
  const canQuote = canRequestQuoteFromProduct(status, user?.role ?? null);
  const actions = (
    <>
      <a
        href={`tel:${showroom.contactPhone}`}
        className={cn(
          action,
          'border border-paper-edge bg-paper-light text-brand-dark hover:border-brand-dark',
        )}
      >
        <Icon path={PHONE} />
        Gọi
      </a>
      <a
        href={directionsUrl(showroom.latitude, showroom.longitude)}
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          action,
          'border border-paper-edge bg-paper-light text-brand-dark hover:border-brand-dark',
        )}
      >
        <Icon path={ROUTE} />
        Chỉ đường
        <span className="sr-only">(mở OpenStreetMap trong thẻ mới)</span>
      </a>
      {canQuote && (
        <Link
          to="/mua-si/yeu-cau/moi"
          className={cn(
            action,
            docked ? 'flex-[1.4]' : 'order-first basis-full',
            'bg-accent text-paper-light hover:bg-accent-dark',
          )}
        >
          <Icon path={QUOTE} />
          <span className={docked ? 'sm:hidden' : 'hidden'}>Báo giá sỉ</span>
          <span className={docked ? 'hidden sm:inline' : undefined}>Gửi yêu cầu báo giá</span>
        </Link>
      )}
    </>
  );

  if (docked) {
    return (
      <div
        role="region"
        data-dock-bar
        aria-label={`Liên hệ ${showroom.name}`}
        className="fixed inset-x-0 bottom-0 z-30 border-t border-paper-edge bg-paper/95 px-3 pb-[max(0.5rem,env(safe-area-inset-bottom))] pt-2 shadow-raised backdrop-blur lg:hidden"
      >
        <div className="mx-auto flex max-w-page gap-2">{actions}</div>
      </div>
    );
  }
  return <div className="hidden flex-wrap gap-2 lg:flex">{actions}</div>;
}
