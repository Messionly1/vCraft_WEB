import { useEffect, useRef, useState } from 'react';
import { fetchProtectedBlob } from '../api/client';
import { cn } from './cn';

export interface ProtectedImageProps {
  src: string;
  alt: string;
  className?: string;
  onLoad?(): void;
  onError?(): void;
  width?: number;
  height?: number;
  priority?: boolean;
  'data-loaded'?: string;
}

export function ProtectedImage(props: ProtectedImageProps) {
  return <ProtectedImageSource key={props.src} {...props} />;
}

function ProtectedImageSource({
  src,
  alt,
  className,
  onLoad,
  onError,
  width,
  height,
  priority = false,
  'data-loaded': loaded,
}: ProtectedImageProps) {
  const frame = useRef<HTMLSpanElement>(null);
  const [url, setUrl] = useState<string>();
  const errorHandler = useRef(onError);
  useEffect(() => {
    errorHandler.current = onError;
  }, [onError]);

  useEffect(() => {
    const controller = new AbortController();
    let objectUrl: string | undefined;
    let observer: IntersectionObserver | undefined;

    async function load() {
      try {
        const blob = await fetchProtectedBlob(src, controller.signal);
        controller.signal.throwIfAborted();
        objectUrl = URL.createObjectURL(blob);
        setUrl(objectUrl);
      } catch {
        if (!controller.signal.aborted) errorHandler.current?.();
      }
    }

    const target = frame.current;
    if (priority || typeof IntersectionObserver === 'undefined' || !target) {
      void load();
    } else {
      observer = new IntersectionObserver(
        (entries, currentObserver) => {
          if (!entries.some((entry) => entry.isIntersecting)) return;
          currentObserver.disconnect();
          if (!controller.signal.aborted) void load();
        },
        { rootMargin: '200px' },
      );
      observer.observe(target);
    }

    return () => {
      observer?.disconnect();
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [src, priority]);

  return (
    <span ref={frame} className="block h-full w-full">
      {url && (
        <img
          src={url}
          alt={alt}
          className={cn('h-full w-full', className)}
          width={width}
          height={height}
          decoding="async"
          draggable={false}
          onLoad={onLoad}
          onError={onError}
          data-loaded={loaded}
        />
      )}
    </span>
  );
}
