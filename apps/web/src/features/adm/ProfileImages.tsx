import { useState } from 'react';
import type { Schemas } from '../../shared/api/client';
import { ProtectedImage } from '../../shared/ui';
import { heading, Modal, panel, secondary } from './ui';

type ImageRef = Schemas['ImageRef'];
type Variant = keyof ImageRef['urls'];

function ProfileImage({
  image,
  variant,
  alt,
  priority = false,
}: {
  image: ImageRef;
  variant: Variant;
  alt: string;
  priority?: boolean;
}) {
  const [status, setStatus] = useState<'loading' | 'loaded' | 'error'>('loading');
  const thumbnail = variant === 'thumb';
  const imageProps = {
    src: image.urls[variant],
    alt,
    className: thumbnail
      ? 'h-28 w-full object-cover'
      : 'mx-auto max-h-[65vh] max-w-full object-contain',
    onError: () => setStatus('error'),
  };

  if (status === 'error')
    return <span className="block p-2 text-sm text-accent">Không tải được {alt}.</span>;
  if (!image.isPrivate) return <img {...imageProps} loading={priority ? 'eager' : undefined} />;

  return (
    <span className={thumbnail ? 'relative block h-28' : 'block'}>
      <ProtectedImage {...imageProps} priority={priority} onLoad={() => setStatus('loaded')} />
      {status === 'loading' && (
        <span
          className={`${thumbnail ? 'absolute inset-0 grid place-items-center' : 'block'} p-2 text-sm text-ink-muted`}
        >
          Đang tải ảnh…
        </span>
      )}
    </span>
  );
}

export function ProfileImages({
  title,
  images,
  size,
}: {
  title: string;
  images: ImageRef[];
  size: 'medium' | 'large';
}) {
  const [selected, setSelected] = useState<ImageRef>();
  return (
    <section className={panel}>
      <h2 className={heading}>{title}</h2>
      {images.length === 0 ? (
        <p className="text-ink-muted">Chưa có ảnh.</p>
      ) : (
        <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
          {images.map((image, i) => (
            <li key={image.id}>
              <button
                type="button"
                className="min-h-11 w-full min-w-[44px] overflow-hidden rounded-md border border-paper-dark"
                aria-label={`Xem ${title.toLowerCase()} ${i + 1}`}
                onClick={() => setSelected(image)}
              >
                <ProfileImage
                  key={image.urls.thumb}
                  image={image}
                  variant="thumb"
                  alt={image.alt || `${title} ${i + 1}`}
                />
              </button>
            </li>
          ))}
        </ul>
      )}
      {selected && (
        <Modal title={title} close={() => setSelected(undefined)}>
          <ProfileImage
            key={selected.urls[size]}
            image={selected}
            variant={size}
            alt={selected.alt || title}
            priority
          />
          <button
            type="button"
            aria-label="Đóng ảnh"
            className={secondary + ' mt-4 min-h-11 min-w-[44px]'}
            onClick={() => setSelected(undefined)}
          >
            Đóng ảnh
          </button>
        </Modal>
      )}
    </section>
  );
}
