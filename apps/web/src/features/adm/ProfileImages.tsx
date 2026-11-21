import { useEffect, useState } from 'react';
import { API_BASE, refreshSession, tokenStore, type Schemas } from '../../shared/api/client';
import { heading, Modal, panel, secondary } from './ui';

type ImageRef = Schemas['ImageRef'];
type Variant = keyof ImageRef['urls'];

async function privateImage(src: string, signal: AbortSignal) {
  const origin = window.location.origin;
  const url = new URL(src.startsWith('/media/') ? API_BASE + src : src, origin + API_BASE + '/');
  if (url.origin !== origin) throw new Error('Unexpected private image origin');
  const fetchImage = (token: string | null) =>
    fetch(url, {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
      signal,
      redirect: 'error',
    });
  let response = await fetchImage(tokenStore.get());
  if (response.status === 401 && (await refreshSession()))
    response = await fetchImage(tokenStore.get());
  if (!response.ok) throw new Error('Image request failed');
  return response.blob();
}

function ProfileImage({ image, variant, alt }: { image: ImageRef; variant: Variant; alt: string }) {
  const src = image.urls[variant];
  const [local, setLocal] = useState<string>();
  const [failed, setFailed] = useState(false);
  useEffect(() => {
    if (!image.isPrivate) return;
    const controller = new AbortController();
    let url: string | undefined;
    void privateImage(src, controller.signal)
      .then((blob) => {
        if (controller.signal.aborted) return;
        url = URL.createObjectURL(blob);
        setLocal(url);
      })
      .catch(() => {
        if (!controller.signal.aborted) setFailed(true);
      });
    return () => {
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [src, image.isPrivate]);
  if (failed) return <span className="p-2 text-sm text-accent">Không tải được {alt}.</span>;
  if (image.isPrivate && !local)
    return <span className="p-2 text-sm text-ink-muted">Đang tải ảnh…</span>;
  return (
    <img
      src={image.isPrivate ? local : src}
      alt={alt}
      onError={() => setFailed(true)}
      className={
        variant === 'thumb'
          ? 'h-28 w-full object-cover'
          : 'mx-auto max-h-[65vh] max-w-full object-contain'
      }
    />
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
                className="w-full overflow-hidden rounded-md border border-paper-dark"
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
          />
          <button className={secondary + ' mt-4'} onClick={() => setSelected(undefined)}>
            Đóng ảnh
          </button>
        </Modal>
      )}
    </section>
  );
}
