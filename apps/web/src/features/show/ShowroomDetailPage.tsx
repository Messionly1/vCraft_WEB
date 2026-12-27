import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { excerpt, usePageTitle } from '../../shared/lib/pageTitle';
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
  type LightboxItem,
} from '../../shared/ui';
import { getShowroom, showroomKey, showroomPath } from './api';
import { gridClass, linkClass, showroomColumns, ShowroomSkeleton } from './showroomUi';
import { ActionBar } from './detail/ActionBar';
import { ShowroomCatalog } from './catalog/ShowroomCatalog';
import { PhotoGrid, ZoomableImage } from './detail/PhotoGrid';
import { SectionNav } from './detail/SectionNav';
import { ShowroomHero } from './detail/ShowroomHero';
import { LacquerFrame } from '../../shared/ui/themes/frames';
import { ThemeStrip } from '../../shared/ui/themes/ThemedHero';
import { certificateCaption, showroomSections, splitLead } from './detail/sections';
import { useShowroomLoad } from './useShowroomLoad';
import { useWorkshopPalette } from './palette/useWorkshopPalette';
import './palette/palette.css';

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
// ~75 Vietnamese characters a line (36rem; this font's ch is wider than an average letter):
// long lines across the wide column tire the eye.
const proseClass = 'max-w-[36rem] whitespace-pre-line break-words leading-relaxed text-ink-muted';

function Block({ id, title, children }: { id?: string; title: string; children: ReactNode }) {
  return (
    <section id={id} className="space-y-4 border-t border-paper-dark pt-7">
      <span className="vc-shop-rule" aria-hidden="true" />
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

function WorkshopContent({ showroom }: { showroom: Schemas['ShowroomPublic'] }) {
  const {
    id,
    name,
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
  const sections = useMemo(() => showroomSections(showroom), [showroom]);
  const { lead, rest } = splitLead(story);
  const galleryItems = useMemo<LightboxItem[]>(
    () => gallery.map((image) => ({ image, alt: image.alt || name })),
    [gallery, name],
  );
  const certificateItems = useMemo<LightboxItem[]>(
    () =>
      certificates.flatMap((certificate) =>
        certificate.image
          ? [
              {
                image: certificate.image,
                alt: certificate.name,
                caption: certificateCaption(certificate),
              },
            ]
          : [],
      ),
    [certificates],
  );
  const [certificateIndex, setCertificateIndex] = useState<number | null>(null);
  const [featured, ...otherArtisans] = artisans;
  // "Sắc màu của xưởng": accent read from this workshop's own product photos (decoration only).
  const photoUrls = useMemo(
    () =>
      [...featuredProducts, ...products]
        .flatMap(({ thumbnail }) =>
          thumbnail && !thumbnail.isPrivate ? [thumbnail.urls.thumb] : [],
        )
        .filter((url, index, all) => all.indexOf(url) === index)
        .slice(0, 12),
    [featuredProducts, products],
  );
  const palette = useWorkshopPalette(photoUrls);
  return (
    <article
      className={`${pageClass} space-y-6 pb-28 lg:pb-12`}
      style={palette.accent ? ({ '--shop-accent': palette.accent } as CSSProperties) : undefined}
    >
      <header className="space-y-4">
        <Link to="/showroom" className={linkClass}>
          Về danh bạ hộ
        </Link>
        <div>
          <LacquerFrame>
            <ShowroomHero showroom={showroom} />
          </LacquerFrame>
          <div className="vc-shop-band" aria-hidden="true" />
        </div>
        {/* Rendered (hidden) before the photos are read, so the line never pushes the page down. */}
        {photoUrls.length > 1 && (
          <p className="vc-shop-palette" data-ready={palette.chips.length > 1}>
            <span className="vc-shop-chips" aria-hidden="true">
              {palette.chips.map((colour) => (
                <span key={colour} style={{ background: colour }} />
              ))}
            </span>
            Sắc màu của xưởng
          </p>
        )}
      </header>
      <SectionNav sections={sections} />
      <div className={showroomColumns}>
        <div className="min-w-0 space-y-8">
          <Block id="cau-chuyen" title="Câu chuyện làm nghề">
            <p className="max-w-[36rem] whitespace-pre-line break-words font-display text-lg leading-relaxed text-ink first-letter:float-left first-letter:mr-2 first-letter:font-display first-letter:text-6xl first-letter:font-bold first-letter:leading-[0.85] first-letter:text-accent sm:text-xl">
              {lead}
            </p>
            {rest && <p className={proseClass}>{rest}</p>}
          </Block>
          {familyHistory?.trim() && (
            <Block title="Lịch sử gia đình">
              <p className={proseClass}>{familyHistory}</p>
            </Block>
          )}
          {featured && (
            <Block id="nghe-nhan" title="Nghệ nhân">
              <div className="overflow-hidden rounded-card border border-paper-edge bg-paper-light sm:grid sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
                <ImageFrame
                  image={featured.portrait}
                  alt={featured.name}
                  variant="medium"
                  ratio="4/3"
                  className="h-full"
                />
                <div className="space-y-3 p-5 sm:p-6">
                  <p className="text-xs font-semibold uppercase tracking-wider text-accent">
                    Người giữ nghề
                  </p>
                  <h3 className="break-words font-display text-2xl font-semibold text-brand-dark">
                    {featured.name}
                  </h3>
                  {featured.bio && (
                    <blockquote className="border-l-4 border-brand-light pl-4 text-ink-muted">
                      <p className="whitespace-pre-line break-words leading-relaxed">
                        {featured.bio}
                      </p>
                    </blockquote>
                  )}
                </div>
              </div>
              {otherArtisans.length > 0 && (
                <ul className={gridClass}>
                  {otherArtisans.map((artisan, index) => (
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
                        <h3 className="break-words font-semibold text-brand-dark">
                          {artisan.name}
                        </h3>
                        {artisan.bio && <p className={proseClass}>{artisan.bio}</p>}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </Block>
          )}
          {certificates.length > 0 && (
            <Block id="chung-nhan" title="Chứng nhận">
              <ul className={gridClass}>
                {certificates.map((certificate) => {
                  const position = certificateItems.findIndex(
                    (item) => item.image.id === certificate.image?.id,
                  );
                  return (
                    <li
                      key={certificate.id}
                      className="overflow-hidden rounded-card border border-paper-edge bg-paper-light"
                    >
                      {position >= 0 ? (
                        <ZoomableImage
                          items={certificateItems}
                          position={position}
                          onOpen={setCertificateIndex}
                        />
                      ) : (
                        <ImageFrame
                          image={certificate.image}
                          alt={certificate.name}
                          variant="thumb"
                          ratio="4/3"
                          fit="contain"
                        />
                      )}
                      <div className="space-y-1 p-4">
                        <h3 className="break-words font-semibold text-brand-dark">
                          {certificate.name}
                        </h3>
                        {(certificate.issuer || certificate.issuedYear) && (
                          <p className="break-words text-sm text-ink-muted">
                            {[certificate.issuer, certificate.issuedYear]
                              .filter(Boolean)
                              .join(' · ')}
                          </p>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
              <Lightbox
                items={certificateItems}
                index={certificateIndex}
                onIndexChange={setCertificateIndex}
                label={`Chứng nhận của ${name}`}
              />
            </Block>
          )}
          {gallery.length > 0 && (
            <Block id="thu-vien-anh" title="Thư viện ảnh">
              <PhotoGrid items={galleryItems} label={`Thư viện ảnh của ${name}`} />
            </Block>
          )}
          {(featuredProducts.length > 0 || products.length > 0) && (
            <Block id="san-pham" title="Bộ sưu tập sản phẩm">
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
              <ShowroomCatalog showroom={showroom} />
            </Block>
          )}
          {recentBatches.length > 0 && (
            <Block id="lo-gan-day" title="Lô gần đây">
              <p className="text-sm text-ink-muted">
                Mỗi lô có mã QR riêng: quét hoặc mở để xem từng công đoạn làm ra lô quạt.
              </p>
              <ul className="grid gap-3 sm:grid-cols-2">
                {recentBatches.map((batch) => (
                  <li key={batch.code}>
                    <Link
                      to={batch.publicUrl}
                      className="group flex min-h-touch items-center gap-3 rounded-card border border-paper-edge bg-paper-light p-4 transition-colors hover:border-brand-dark motion-reduce:transition-none"
                    >
                      <span
                        aria-hidden="true"
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-control bg-paper-dark text-brand-dark"
                      >
                        <svg viewBox="0 0 24 24" className="h-6 w-6" fill="currentColor">
                          <path d="M3 3h8v8H3V3Zm2 2v4h4V5H5Zm8-2h8v8h-8V3Zm2 2v4h4V5h-4ZM3 13h8v8H3v-8Zm2 2v4h4v-4H5Zm8-2h2v2h-2v-2Zm4 0h4v2h-4v-2Zm-4 4h2v4h-2v-4Zm4 2h4v2h-4v-2Zm2-4h2v2h-2v-2Z" />
                        </svg>
                      </span>
                      <span className="min-w-0 flex-1 space-y-1">
                        <span className="block break-words font-semibold text-brand-dark group-hover:underline">
                          {batch.productName}
                        </span>
                        <span className="flex flex-wrap items-center gap-2 text-xs">
                          <span className="font-mono text-ink-muted">{batch.code}</span>
                          <StatusBadge kind="batch" status={batch.status} />
                        </span>
                      </span>
                      <span
                        aria-hidden="true"
                        className="text-xl text-brand-dark transition-transform group-hover:translate-x-1 motion-reduce:transition-none"
                      >
                        →
                      </span>
                      <span className="sr-only">Xem truy xuất</span>
                    </Link>
                  </li>
                ))}
              </ul>
            </Block>
          )}
        </div>
        <aside className="min-w-0 space-y-8">
          <div className="z-10 hidden bg-paper py-2 lg:sticky lg:top-32 lg:block">
            <ActionBar showroom={showroom} docked={false} />
          </div>
          <Block id="lien-he" title="Liên hệ">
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
          <Block title="Vị trí trên bản đồ">
            <p className="break-words text-ink-muted">{address}</p>
            <MapWhenNear>
              <Suspense fallback={mapPlaceholder}>
                <ShowroomMap latitude={latitude} longitude={longitude} name={name} />
              </Suspense>
            </MapWhenNear>
          </Block>
          {openingHours.length > 0 && <OpeningHours showroom={showroom} />}
        </aside>
      </div>
      <ActionBar showroom={showroom} docked />
    </article>
  );
}

export default function ShowroomDetailPage() {
  const { slug = '' } = useParams();
  const load = useCallback(
    (signal: AbortSignal) => take(showroomKey(slug), () => getShowroom(slug, signal)),
    [slug],
  );
  const { result, retry } = useShowroomLoad(load, [showroomPath(slug)]);
  usePageTitle(result?.data?.name, excerpt(result?.data?.story));
  const media = handoffMedia(useLocation().state);
  const strip = <ThemeStrip theme="sonmai" />;
  if (result?.data)
    return (
      <>
        {strip}
        <WorkshopContent showroom={result.data} />
      </>
    );
  const unavailable = result?.error instanceof ApiError && result.error.code === 'ERR-SHOW-06';
  return (
    <>
      {strip}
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
    </>
  );
}
