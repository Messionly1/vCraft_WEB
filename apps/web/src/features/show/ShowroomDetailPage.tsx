import { lazy, Suspense, useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { formatVnd } from '../../shared/lib/format';
import { take } from '../../shared/lib/prefetch';
import { handoffMedia, mediaName, mediaStyle } from '../../shared/lib/viewTransition';
import {
  Card,
  CardBody,
  ErrorBanner,
  ImageFrame,
  Lightbox,
  Skeleton,
  StatusBadge,
} from '../../shared/ui';
import { getShowroom, showroomKey } from './api';
import {
  gridClass,
  linkClass,
  showroomColumns,
  ShowroomSkeleton,
  ShowroomTags,
} from './showroomUi';
import { useShowroomLoad } from './useShowroomLoad';

const ShowroomMap = lazy(() => import('./ShowroomMap'));

const mapPlaceholder = (
  <div role="status" className="relative">
    <Skeleton className="h-60 rounded-card" />
    <span className="absolute left-4 top-4">Đang tải bản đồ</span>
  </div>
);

// The Leaflet chunk (~50 KB gzip) is below the fold; loading it early competes with the cover (NFR-02.5).
function MapWhenNear({ children }: { children: ReactNode }) {
  const anchor = useRef<HTMLDivElement>(null);
  const [near, setNear] = useState(typeof IntersectionObserver === 'undefined');
  useEffect(() => {
    const node = anchor.current;
    if (near || !node) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) setNear(true);
      },
      { rootMargin: '400px' },
    );
    observer.observe(node);
    return () => observer.disconnect();
  }, [near]);
  return <div ref={anchor}>{near ? children : mapPlaceholder}</div>;
}
const weekdays = ['Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy', 'Chủ nhật'];
const pageClass = 'mx-auto w-full min-w-0 max-w-page px-4 py-8 sm:py-12';
const proseClass = 'whitespace-pre-line break-words leading-relaxed text-ink-muted';

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="space-y-4 border-t border-paper-dark pt-7">
      <h2 className="text-2xl font-semibold text-brand-dark">{title}</h2>
      {children}
    </section>
  );
}

function ProductGrid({ products }: { products: Schemas['ProductCard'][] }) {
  return (
    <ul className="grid grid-cols-[repeat(auto-fill,minmax(min(100%,13rem),1fr))] gap-4">
      {products.map((product) => (
        <Card as="li" key={product.id} interactive className="overflow-visible">
          <Link
            to={`/san-pham/${product.id}`}
            className="group block h-full min-h-touch overflow-hidden rounded-card"
          >
            <ImageFrame
              image={product.thumbnail}
              alt={product.name}
              variant="thumb"
              ratio="1/1"
              fit="contain"
            />
            <CardBody>
              <h4
                className="line-clamp-2 break-words font-semibold text-brand-dark group-hover:underline"
                title={product.name}
              >
                {product.name}
              </h4>
              <p className="text-sm text-ink-muted">
                Giá tham khảo {formatVnd(product.referencePrice)} / chiếc
              </p>
            </CardBody>
          </Link>
        </Card>
      ))}
    </ul>
  );
}

function OpeningHours({ showroom }: { showroom: Schemas['ShowroomPublic'] }) {
  return (
    <Block title="Giờ mở cửa">
      <StatusBadge
        label={showroom.isOpenNow ? 'Đang mở cửa' : 'Hiện đóng cửa'}
        tone={showroom.isOpenNow ? 'success' : 'neutral'}
      />
      <dl className="max-w-lg divide-y divide-paper-dark rounded-card border border-paper-edge bg-paper-light px-4">
        {weekdays.map((day, index) => {
          const hours = showroom.openingHours.find(({ weekday }) => weekday === index + 1);
          return (
            <div className="flex items-baseline justify-between gap-3 py-2.5 text-sm" key={day}>
              <dt className="font-medium">{day}</dt>
              <dd className="text-right text-ink-muted">
                {hours?.isClosed
                  ? 'Nghỉ'
                  : hours?.openTime && hours.closeTime
                    ? `${hours.openTime} – ${hours.closeTime}`
                    : 'Chưa cập nhật'}
              </dd>
            </div>
          );
        })}
      </dl>
    </Block>
  );
}

function Gallery({ images, name }: { images: Schemas['ImageRef'][]; name: string }) {
  const [open, setOpen] = useState<number | null>(null);
  return (
    <>
      <ul className={gridClass}>
        {images.map((image, index) => (
          <li key={image.id}>
            <button
              type="button"
              onClick={() => setOpen(index)}
              aria-label={`Xem ảnh ${index + 1} cỡ lớn`}
              className="group block w-full overflow-hidden rounded-card focus-visible:shadow-focus"
            >
              <ImageFrame
                image={image}
                alt={name}
                variant="medium"
                ratio="4/3"
                className="motion-safe:transition-transform motion-safe:duration-base group-hover:scale-105"
              />
            </button>
          </li>
        ))}
      </ul>
      <Lightbox
        images={images}
        index={open}
        onIndexChange={setOpen}
        onClose={() => setOpen(null)}
        alt={name}
      />
    </>
  );
}

function WorkshopContent({ showroom }: { showroom: Schemas['ShowroomPublic'] }) {
  const {
    id,
    name,
    coverImage,
    story,
    familyHistory,
    artisans,
    certificates,
    gallery,
    featuredProducts,
    products,
    productTotal,
    recentBatches,
    address,
    latitude,
    longitude,
    openingHours,
    contactPhone,
    contactEmail,
    otherLinks,
    acceptsVisitors,
  } = showroom;
  return (
    <article className={`${pageClass} space-y-8`}>
      <header className="space-y-4">
        <Link to="/showroom" className={linkClass}>
          Về danh bạ hộ
        </Link>
        <div style={mediaStyle(mediaName('showroom', showroom.slug))}>
          <ImageFrame
            image={coverImage}
            alt={name}
            variant="large"
            ratio="16/9"
            priority
            sizes="(min-width: 1152px) 1120px, 100vw"
            className="rounded-card"
          />
        </div>
        <h1 className="break-words text-3xl font-bold text-brand-dark sm:text-5xl">{name}</h1>
        <ShowroomTags categories={showroom.categories} stages={showroom.stages} />
      </header>
      <div className={showroomColumns}>
        <div className="min-w-0 space-y-8">
          <Block title="Câu chuyện làm nghề">
            <p className={proseClass}>{story}</p>
          </Block>
          {familyHistory?.trim() && (
            <Block title="Lịch sử gia đình">
              <p className={proseClass}>{familyHistory}</p>
            </Block>
          )}
          {artisans.length > 0 && (
            <Block title="Nghệ nhân">
              <ul className={gridClass}>
                {artisans.map((artisan, index) => (
                  <li
                    key={artisan.id ?? index}
                    className="overflow-hidden rounded-card border border-paper-edge bg-paper-light"
                  >
                    <ImageFrame
                      image={artisan.portrait}
                      alt={artisan.name}
                      variant="thumb"
                      ratio="4/3"
                    />
                    <div className="space-y-1 p-4">
                      <h3 className="break-words font-semibold text-brand-dark">{artisan.name}</h3>
                      {artisan.bio && <p className={proseClass}>{artisan.bio}</p>}
                    </div>
                  </li>
                ))}
              </ul>
            </Block>
          )}
          {certificates.length > 0 && (
            <Block title="Chứng nhận">
              <ul className={gridClass}>
                {certificates.map((certificate) => (
                  <li
                    key={certificate.id}
                    className="overflow-hidden rounded-card border border-paper-edge bg-paper-light"
                  >
                    <ImageFrame
                      image={certificate.image}
                      alt={certificate.name}
                      variant="thumb"
                      ratio="4/3"
                      fit="contain"
                    />
                    <div className="space-y-1 p-4">
                      <h3 className="break-words font-semibold text-brand-dark">
                        {certificate.name}
                      </h3>
                      {(certificate.issuer || certificate.issuedYear) && (
                        <p className="break-words text-sm text-ink-muted">
                          {[certificate.issuer, certificate.issuedYear].filter(Boolean).join(' · ')}
                        </p>
                      )}
                    </div>
                  </li>
                ))}
              </ul>
            </Block>
          )}
          {gallery.length > 0 && (
            <Block title="Thư viện ảnh">
              <Gallery images={gallery} name={name} />
            </Block>
          )}
          {(featuredProducts.length > 0 || products.length > 0) && (
            <Block title="Bộ sưu tập sản phẩm">
              {featuredProducts.length > 0 && (
                <>
                  <h3 className="font-semibold text-brand-dark">Sản phẩm nổi bật</h3>
                  <ProductGrid products={featuredProducts} />
                </>
              )}
              {products.length > 0 && (
                <>
                  <h3 className="font-semibold text-brand-dark">Sản phẩm trong bộ sưu tập</h3>
                  <ProductGrid products={products} />
                </>
              )}
              {productTotal > 24 && (
                <Link to={`/san-pham?showroomId=${id}`} className={linkClass}>
                  Xem tất cả
                </Link>
              )}
            </Block>
          )}
          {recentBatches.length > 0 && (
            <Block title="Lô gần đây">
              <ul className="space-y-2">
                {recentBatches.map((batch) => (
                  <li key={batch.code}>
                    <Link to={batch.publicUrl} className={linkClass}>
                      <span className="min-w-0">
                        {batch.productName} · {batch.code}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Block>
          )}
        </div>
        <aside className="min-w-0 space-y-8">
          <Block title="Vị trí trên bản đồ">
            <p className="break-words text-ink-muted">{address}</p>
            <MapWhenNear>
              <Suspense fallback={mapPlaceholder}>
                <ShowroomMap latitude={latitude} longitude={longitude} name={name} />
              </Suspense>
            </MapWhenNear>
          </Block>
          {openingHours.length > 0 && <OpeningHours showroom={showroom} />}
          <Block title="Liên hệ">
            <p>
              Điện thoại{' '}
              <a className={linkClass} href={`tel:${contactPhone}`}>
                {contactPhone}
              </a>
            </p>
            {contactEmail && (
              <p className="break-words">
                Email{' '}
                <a className={linkClass} href={`mailto:${contactEmail}`}>
                  {contactEmail}
                </a>
              </p>
            )}
            {otherLinks?.trim() && (
              <p className={proseClass}>
                {/^https?:\/\/\S+$/i.test(otherLinks.trim()) ? (
                  <a className={linkClass} href={otherLinks.trim()}>
                    {otherLinks.trim()}
                  </a>
                ) : (
                  otherLinks
                )}
              </p>
            )}
            <div>
              <StatusBadge
                label={acceptsVisitors ? 'Có nhận khách tham quan' : 'Không nhận khách tham quan'}
                tone={acceptsVisitors ? 'success' : 'neutral'}
              />
            </div>
          </Block>
        </aside>
      </div>
    </article>
  );
}

export default function ShowroomDetailPage() {
  const { slug = '' } = useParams();
  const load = useCallback(
    (signal: AbortSignal) => take(showroomKey(slug), () => getShowroom(slug, signal)),
    [slug],
  );
  const { result, retry } = useShowroomLoad(load);
  const media = handoffMedia(useLocation().state);
  if (result?.data) return <WorkshopContent showroom={result.data} />;
  const unavailable = result?.error instanceof ApiError && result.error.code === 'ERR-SHOW-06';
  return (
    <section className={pageClass}>
      {result ? (
        <>
          <h1 className="sr-only">Showroom</h1>
          <ErrorBanner
            title={unavailable ? 'Không tìm thấy showroom' : 'Không tải được showroom'}
            error={
              result.error instanceof ApiError ? result.error.message : 'Vui lòng thử lại sau.'
            }
            onRetry={unavailable ? undefined : retry}
            action={
              unavailable && (
                <Link to="/showroom" className={linkClass}>
                  Về danh bạ hộ
                </Link>
              )
            }
          />
        </>
      ) : (
        <>
          <h1 className="sr-only">Showroom</h1>
          <ShowroomSkeleton
            detail
            cover={
              <div style={mediaStyle(mediaName('showroom', slug))}>
                {media ? (
                  <ImageFrame
                    image={media}
                    variant="thumb"
                    alt=""
                    ratio="16/9"
                    className="rounded-card"
                  />
                ) : (
                  <Skeleton className="aspect-video rounded-card" />
                )}
              </div>
            }
          />
        </>
      )}
    </section>
  );
}
