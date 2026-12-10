import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { Schemas } from '../api/client';
import { ProtectedImage } from './ProtectedImage';
import { Skeleton } from './Skeleton';
import { cn } from './cn';

export interface ImageFrameProps {
  image?: Schemas['ImageRef'] | null;
  variant?: 'thumb' | 'medium' | 'large';
  ratio?: '1/1' | '4/3' | '3/2' | '16/9' | 'auto';
  /**
   * `cover` (mặc định) cắt ảnh cho kín khung. `contain` hiện trọn ảnh, phần thừa phủ bằng chính ảnh làm mờ:
   * dùng cho ảnh sản phẩm, chứng nhận, nơi ảnh ngang 2:1 trong khung vuông bị cắt mất nửa.
   */
  fit?: 'cover' | 'contain';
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

// Cạnh dài (px) của từng bản ảnh: Sharp thu `fit: inside`, không phóng to (design §7.1, media.processing.ts).
const VARIANT_EDGE = { thumb: 300, medium: 800, large: 1600 } as const;
// Không phóng ảnh: bản nào thiếu điểm ảnh so với khung (kể cả 10-15 %) là nhìn thấy mờ ở ảnh có chữ,
// hoa văn nhỏ. Thà tải bản lớn hơn.
const UPSCALE_TOLERANCE = 1;
// Màn DPR 3 (iPhone) nhân khung lên 3 lần thì thẻ 1 cột 358 px cần ~1.074 px, tức bản large 1.600 px
// cho mọi thẻ qua 4G (NFR-02.4). Từ 1,5x trở lên mắt khó thấy khác biệt, nên giới hạn ở đó.
export const MAX_PIXEL_RATIO = 1.5;

type Size = { width: number; height: number };

/** Kích thước thật của một bản ảnh, suy từ tỉ lệ ảnh gốc. Không biết tỉ lệ thì coi là vuông. */
export function variantSize(variant: keyof typeof VARIANT_EDGE, image: Partial<Size>): Size {
  const width = image.width || 1;
  const height = image.height || 1;
  const longest = Math.max(width, height);
  const scale = image.width && image.height ? Math.min(1, VARIANT_EDGE[variant] / longest) : 1;
  return image.width && image.height
    ? { width: width * scale, height: height * scale }
    : { width: VARIANT_EDGE[variant], height: VARIANT_EDGE[variant] };
}

/**
 * Bản nhỏ nhất đủ nét để phủ khung `frame` (CSS px, `object-cover`) trên màn hình hiện tại,
 * không nhỏ hơn bản trang chọn. Thumb 300 px kéo giãn trong thẻ rộng 550 px trên desktop thì mờ;
 * ở 360 px thẻ khoảng 330 px vẫn dùng thumb (NFR-02.4).
 */
export function sharpVariant(
  variant: 'thumb' | 'medium',
  frame: Size,
  image: Partial<Size>,
  pixelRatio: number,
): 'thumb' | 'medium' | 'large' {
  const ratio = Math.min(pixelRatio || 1, MAX_PIXEL_RATIO) / UPSCALE_TOLERANCE;
  const order = ['thumb', 'medium', 'large'] as const;
  for (const candidate of order.slice(order.indexOf(variant))) {
    const size = variantSize(candidate, image);
    if (size.width >= frame.width * ratio && size.height >= frame.height * ratio) return candidate;
  }
  return 'large';
}

/** Kích thước ảnh khi nằm trọn trong khung (`object-contain`). */
export function containSize(frame: Size, image: Partial<Size>): Size {
  if (!image.width || !image.height) return frame;
  const scale = Math.min(frame.width / image.width, frame.height / image.height);
  return { width: image.width * scale, height: image.height * scale };
}

/**
 * Bề rộng ảnh (CSS px) cần có để phủ kín khung với `object-cover`: ảnh ngang hơn khung bị cắt hai bên,
 * nên cần rộng hơn khung. Dùng làm `sizes` để trình duyệt chọn đúng bản trong `srcSet`.
 */
export function coverWidth(frame: Size, image: Partial<Size>): number {
  const aspect = image.width && image.height ? image.width / image.height : 1;
  return Math.ceil(Math.max(frame.width, frame.height * aspect));
}

function FramePicture({
  image,
  variant,
  alt,
  priority,
  sizes,
  fit,
}: {
  image: Schemas['ImageRef'];
  variant: 'thumb' | 'medium' | 'large';
  alt: string;
  priority: boolean;
  sizes?: string;
  fit: 'cover' | 'contain';
}) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const [anchor, inView] = useNearViewport(priority || image.isPrivate);
  // Bề rộng thật của khung, đo trước khi gắn <img> để không tải nhầm bản nhỏ rồi tải lại.
  // useLayoutEffect chạy trước khi vẽ, nên ảnh ưu tiên (LCP) không bị trễ.
  const measures = !image.isPrivate;
  const [frame, setFrame] = useState<Size | null>(null);
  useLayoutEffect(() => {
    if (measures && inView && frame === null && anchor.current) {
      setFrame({ width: anchor.current.clientWidth, height: anchor.current.clientHeight });
    }
  }, [measures, inView, frame, anchor]);
  if (status === 'error') return <ImageFallback />;

  // Ảnh nằm trọn trong khung chỉ cần đủ nét cho phần ảnh hiện ra, không phải cả khung.
  const target = frame !== null && fit === 'contain' ? containSize(frame, image) : frame;
  const shown =
    measures && target !== null && variant !== 'large'
      ? sharpVariant(variant, target, image, window.devicePixelRatio)
      : variant;
  // Bản large 1.600 px chỉ cần khi khung đủ rộng; màn hẹp lấy medium 800 px (NFR-02.5).
  const srcSet =
    variant === 'large' && !image.isPrivate
      ? {
          // Bề rộng thật của từng bản (ảnh dọc hẹp hơn cạnh dài), để trình duyệt chọn đúng.
          srcSet: `${image.urls.medium} ${Math.round(variantSize('medium', image).width)}w, ${image.urls.large} ${Math.round(variantSize('large', image).width)}w`,
          // Đã đo khung thì khai đúng bề rộng cần (ảnh 16:9 trong khung 4:3 cần rộng hơn khung).
          sizes:
            target !== null
              ? `${fit === 'contain' ? Math.ceil(target.width) : coverWidth(target, image)}px`
              : (sizes ?? '100vw'),
        }
      : undefined;
  // Không có IntersectionObserver (render tĩnh, môi trường cũ): không đo được, dùng bản trang chọn.
  const ready = !measures || frame !== null || typeof IntersectionObserver === 'undefined';

  const imageProps = {
    src: image.urls[shown],
    alt: image.alt?.trim() || alt,
    width: image.width,
    height: image.height,
    // A priority image is the LCP element: Chrome only counts it once it is visible, so it
    // skips the fade-in (opacity 0 until onLoad + re-render costs ~0.3 s at 4× CPU, NFR-01.1).
    className: cn(
      'relative h-full w-full',
      fit === 'contain' ? 'object-contain' : 'object-cover',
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
        {fit === 'contain' && status === 'loaded' && !image.isPrivate && (
          // Nền: chính ảnh bản thumb (đã có trong cache), phóng to và làm mờ để lấp hai bên.
          <img
            src={image.urls.thumb}
            alt=""
            aria-hidden="true"
            draggable={false}
            className="absolute inset-0 h-full w-full scale-110 object-cover opacity-60 blur-xl"
          />
        )}
        {image.isPrivate ? (
          <ProtectedImage {...imageProps} priority={priority} />
        ) : !inView || !ready ? null : (
          <img
            {...imageProps}
            {...srcSet}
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
  sizes,
  fit = 'cover',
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
          variant={variant}
          alt={alt}
          priority={priority}
          sizes={sizes}
          fit={fit}
        />
      ) : (
        <ImageFallback />
      )}
    </div>
  );
}
