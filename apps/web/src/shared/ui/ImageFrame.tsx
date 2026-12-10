import { useEffect, useRef, useState } from 'react';
import type { Schemas } from '../api/client';
import { ProtectedImage } from './ProtectedImage';
import { Skeleton } from './Skeleton';
import { cn } from './cn';

export interface ImageFrameProps {
  image?: Schemas['ImageRef'] | null;
  variant?: 'thumb' | 'medium' | 'large';
  ratio?: '1/1' | '4/3' | '3/2' | '16/9' | 'auto';
  alt: string;
  priority?: boolean;
  /** Chỉ cho `variant="large"`: bề rộng hiển thị để màn hẹp tự chọn bản medium (mặc định 100vw). */
  sizes?: string;
  className?: string;
}

const RATIOS = {
  '1/1': 'aspect-square',
  '4/3': 'aspect-[4/3]',
  '3/2': 'aspect-[3/2]',
  '16/9': 'aspect-video',
};

function ImageFallback() {
  return (
    <div className="absolute inset-0 grid place-items-center text-ink-muted">
      <svg
        aria-hidden="true"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.5"
        className="h-6 w-6"
      >
        <rect x="3" y="4" width="18" height="16" rx="2" />
        <circle cx="9" cy="9" r="1.5" />
        <path d="m3 17 5-4 4 3 4-5 5 5" strokeLinejoin="round" />
      </svg>
      <span className="sr-only">Không tải được ảnh</span>
    </div>
  );
}

// Native loading="lazy" still fetches images up to ~2500 px below the fold on slow networks,
// which breaks NFR-02.4 and competes with the cover image (NFR-02.5). Mount <img> only near the viewport.
const NEAR_VIEWPORT = '200px';

function useNearViewport(eager: boolean) {
  const anchor = useRef<HTMLDivElement>(null);
  const [inView, setInView] = useState(eager || typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const node = anchor.current;
    if (inView || !node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setInView(true);
          observer.disconnect();
        }
      },
      { rootMargin: NEAR_VIEWPORT },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [inView]);
  return [anchor, inView] as const;
}

function FramePicture({
  image,
  src,
  alt,
  priority,
  sizes,
}: {
  image: Schemas['ImageRef'];
  src: string;
  alt: string;
  priority: boolean;
  sizes?: string;
}) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [anchor, inView] = useNearViewport(priority || image.isPrivate);
  if (status === 'error') return <ImageFallback />;

  const imageProps = {
    src,
    alt: image.alt?.trim() || alt,
    width: image.width,
    height: image.height,
    // A priority image is the LCP element: Chrome only counts it once it is visible, so it
    // skips the fade-in (opacity 0 until onLoad + re-render costs ~0.3 s at 4× CPU, NFR-01.1).
    className: cn(
      'h-full w-full object-cover',
      !priority && 'motion-safe:transition-opacity motion-safe:duration-base',
      priority || status === 'loaded' ? 'opacity-100' : 'opacity-0',
    ),
    onLoad: () => setStatus('loaded'),
    onError: () => setStatus('error'),
  } as const;

  return (
    <>
      {status === 'loading' && <Skeleton className="absolute inset-0 rounded-none" />}
      <div ref={anchor} className="absolute inset-0">
        {image.isPrivate ? (
          <ProtectedImage {...imageProps} priority={priority} />
        ) : !inView ? null : (
          <img
            {...imageProps}
            {...(sizes ? { srcSet: `${image.urls.medium} 800w, ${src} 1600w`, sizes } : {})}
            loading={priority ? 'eager' : 'lazy'}
            {...(priority ? { fetchpriority: 'high' } : {})}
            decoding="async"
            draggable={false}
          />
        )}
      </div>
    </>
  );
}

export function ImageFrame({
  image,
  variant = 'thumb',
  ratio = '4/3',
  alt,
  priority = false,
  sizes = '100vw',
  className,
}: ImageFrameProps) {
  const size =
    ratio === 'auto' && image?.width && image.height
      ? { aspectRatio: `${image.width} / ${image.height}` }
      : undefined;
  const src = image?.urls[variant];

  return (
    <div
      className={cn(
        'relative overflow-hidden bg-paper-dark',
        !size && RATIOS[ratio === 'auto' ? '4/3' : ratio],
        className,
      )}
      style={size}
    >
      {image && src ? (
        <FramePicture
          key={`${image.isPrivate}:${src}`}
          image={image}
          src={src}
          alt={alt}
          priority={priority}
          // Bản large 1.600 px chỉ cần khi khung đủ rộng; màn hẹp lấy medium 800 px (NFR-02.5)
          sizes={variant === 'large' && !image.isPrivate ? sizes : undefined}
        />
      ) : (
        <ImageFallback />
      )}
    </div>
  );
}
