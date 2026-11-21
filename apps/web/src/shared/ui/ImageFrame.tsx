import { useState } from 'react';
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

function FramePicture({
  image,
  src,
  alt,
  priority,
}: {
  image: Schemas['ImageRef'];
  src: string;
  alt: string;
  priority: boolean;
}) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  if (status === 'error') return <ImageFallback />;

  const imageProps = {
    src,
    alt: image.alt ?? alt,
    width: image.width,
    height: image.height,
    className: cn(
      'h-full w-full object-cover motion-safe:transition-opacity duration-base',
      status === 'loaded' ? 'opacity-100' : 'opacity-0',
    ),
    onLoad: () => setStatus('loaded'),
    onError: () => setStatus('error'),
  } as const;

  return (
    <>
      {status === 'loading' && <Skeleton className="absolute inset-0 rounded-none" />}
      <div className="absolute inset-0">
        {image.isPrivate ? (
          <ProtectedImage {...imageProps} priority={priority} />
        ) : (
          <img
            {...imageProps}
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
        />
      ) : (
        <ImageFallback />
      )}
    </div>
  );
}
