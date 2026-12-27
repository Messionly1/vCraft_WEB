import { useCallback, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { useAuth } from '../../shared/auth/AuthProvider';
import { excerpt, usePageTitle } from '../../shared/lib/pageTitle';
import { ApiError, type Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { formatVnd } from '../../shared/lib/format';
import { take } from '../../shared/lib/prefetch';
import { handoffMedia, mediaName, mediaStyle } from '../../shared/lib/viewTransition';
import {
  ButtonLink,
  Card,
  ErrorBanner,
  ImageFrame,
  PageHeader,
  Skeleton,
  SkeletonText,
  cn,
} from '../../shared/ui';
import { Loupe } from '../../shared/ui/Loupe';
import { getProduct, productKey } from './api';
import { SizePreview } from './size/SizePreview';
import { parseLengthCm } from './size/size';
import { canRequestQuoteFromProduct } from './productQuoteAction';
import { sampleFromProduct } from '../../shared/lib/sampleBook';
import { SampleBookDock, SampleButton } from './wall/SampleBook';
import { Backlight } from './detail/Backlight';
import { SilkScroll } from '../../shared/ui/themes/frames';
import { ThemeStrip } from '../../shared/ui/themes/ThemedHero';
import { BatchTags } from './detail/BatchTags';
import { FanOpening } from './detail/FanOpening';
import { WholesaleJourney } from '../../shared/ui/WholesaleJourney';
import { SameWorkshop } from './detail/SameWorkshop';
import { ShowroomSeal } from './detail/ShowroomSeal';
import { WholesaleEstimator } from './detail/WholesaleEstimator';
import './detail/detail.css';

const catalogPath = '/san-pham';
const detailColumns = 'grid min-w-0 gap-6 md:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]';

function ProductGallery({
  id,
  images,
  name,
}: Pick<Schemas['ProductPublic'], 'id' | 'images' | 'name'>) {
  const [activeIndex, setActiveIndex] = useState(0);

  return (
    <div className="grid min-w-0 content-start gap-3">
      {/* Backlight outside the view-transition box: a view-transition-name makes a stacking
          context, which would keep the lit photo under the dark sheet. */}
      <SilkScroll>
        <Backlight>
          <div style={mediaStyle(mediaName('product', id))}>
            <FanOpening playKey={activeIndex}>
              <Loupe image={images[activeIndex]}>
                <ImageFrame
                  image={images[activeIndex]}
                  variant="medium"
                  alt={name}
                  ratio="4/3"
                  priority={activeIndex === 0}
                  className="rounded-card"
                />
              </Loupe>
            </FanOpening>
          </div>
        </Backlight>
      </SilkScroll>
      {images.length > 1 && (
        <ul className="flex flex-wrap gap-2" aria-label="Ảnh sản phẩm">
          {images.map((image, index) => (
            <li key={image.id}>
              <button
                type="button"
                aria-label={`Xem ảnh ${index + 1}${image.alt ? `, ${image.alt}` : ''}`}
                aria-pressed={index === activeIndex}
                onClick={() => setActiveIndex(index)}
                className={cn(
                  'block min-h-touch min-w-touch w-16 rounded-control border-2 p-0.5',
                  index === activeIndex
                    ? 'border-brand-dark'
                    : 'border-paper-edge hover:border-brand',
                )}
              >
                <ImageFrame
                  image={image}
                  variant="thumb"
                  alt={name}
                  ratio="4/3"
                  className="rounded-control"
                />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function ProductDetail({ product }: { product: Schemas['ProductPublic'] }) {
  const { status: authStatus, user } = useAuth();
  const { name, category, description, material, dimensions, showroom, recentBatches } = product;
  const lengthCm = parseLengthCm(dimensions);

  return (
    <>
      <PageHeader eyebrow="Làng quạt Chàng Sơn" title={name} className="pb-0" />
      <WholesaleJourney
        current="sample"
        links={
          canRequestQuoteFromProduct(authStatus, user?.role ?? null)
            ? {
                request: `/mua-si/yeu-cau/moi?referenceProductId=${encodeURIComponent(product.id)}`,
              }
            : {}
        }
        note="Chọn mẫu làm điểm khởi đầu cho một yêu cầu báo giá sỉ; đây chưa phải giá chốt."
      />
      <div className={detailColumns}>
        <ProductGallery id={product.id} images={product.images} name={name} />
        <Card padded className="vc-detail-info grid min-w-0 content-start gap-4 break-words">
          <ShowroomSeal name={showroom.name} className="vc-detail-seal" />
          <p className="pr-20 text-ink-muted">{category.name}</p>
          <div>
            <p className="text-sm text-ink-muted">Giá tham khảo</p>
            <p className="text-2xl font-semibold text-brand-dark">
              {formatVnd(product.referencePrice)}
            </p>
          </div>
          {description?.trim() && <p className="whitespace-pre-line">{description}</p>}
          {(material?.trim() || dimensions?.trim()) && (
            <dl className="grid gap-2">
              {material?.trim() && (
                <div>
                  <dt className="text-sm font-medium text-ink-muted">Chất liệu</dt>
                  <dd>{material}</dd>
                </div>
              )}
              {dimensions?.trim() && (
                <div>
                  <dt className="text-sm font-medium text-ink-muted">Kích thước</dt>
                  <dd>{dimensions}</dd>
                  {lengthCm && <SizePreview lengthCm={lengthCm} className="mt-2 grid gap-1" />}
                </div>
              )}
            </dl>
          )}
          <div>
            <p className="text-sm text-ink-muted">Hộ làm</p>
            {showroom.slug ? (
              <Link
                to={`/showroom/${encodeURIComponent(showroom.slug)}`}
                className="inline-flex min-h-touch min-w-touch max-w-full items-center font-medium text-brand underline hover:text-brand-dark"
              >
                <span className="min-w-0 break-words">{showroom.name}</span>
              </Link>
            ) : (
              <p>{showroom.name}</p>
            )}
          </div>
          {/* Truyền sản phẩm mẫu sang form tạo yêu cầu (trường referenceProductId của API RFQ). */}
          <div className="flex flex-wrap gap-2">
            {canRequestQuoteFromProduct(authStatus, user?.role ?? null) && (
              <ButtonLink
                to={`/mua-si/yeu-cau/moi?referenceProductId=${encodeURIComponent(product.id)}`}
                className="text-center"
              >
                Yêu cầu báo giá theo mẫu này
              </ButtonLink>
            )}
            <SampleButton sample={sampleFromProduct(product)} />
          </div>
        </Card>
      </div>
      <WholesaleEstimator
        productId={product.id}
        name={name}
        price={product.referencePrice}
        canQuote={canRequestQuoteFromProduct(authStatus, user?.role ?? null)}
      />
      <BatchTags batches={recentBatches} />
      <SameWorkshop product={product} />
    </>
  );
}

export default function PublicProductDetailPage() {
  const { productId = '' } = useParams();
  const loadProduct = useCallback(
    (signal: AbortSignal) => take(productKey(productId), () => getProduct(productId, signal)),
    [productId],
  );
  const { resource, reload } = useLoad(loadProduct);
  const product = resource.status === 'ready' ? resource.data : undefined;
  usePageTitle(
    product && `${product.name} – ${product.showroom.name}`,
    excerpt(product?.description),
  );
  // The card the visitor came from hands over its thumbnail, so the image is there at once.
  const media = handoffMedia(useLocation().state);

  if (
    resource.status === 'error' &&
    resource.error instanceof ApiError &&
    resource.error.code === 'ERR-PROD-04'
  ) {
    return (
      <section role="alert" className="mx-auto max-w-xl px-4 py-16 text-center">
        <h1 className="font-display text-3xl font-semibold text-brand-dark">
          Không tìm thấy sản phẩm
        </h1>
        <p className="mt-3 text-ink-muted">Sản phẩm có thể đã được ẩn hoặc không còn tồn tại.</p>
        <ButtonLink to={catalogPath} className="mt-8">
          Về danh sách sản phẩm
        </ButtonLink>
      </section>
    );
  }

  return (
    <>
      <ThemeStrip theme="lua" />
      <section className="mx-auto grid w-full max-w-page min-w-0 gap-6 px-4 py-6 sm:px-6 sm:py-8">
        {resource.status === 'loading' && (
          <div className="grid gap-6" role="status" aria-label="Đang tải chi tiết sản phẩm">
            <h1 className="sr-only">Chi tiết sản phẩm</h1>
            <Skeleton className="h-8 w-2/3" />
            <div className={detailColumns}>
              <div className="grid content-start gap-3">
                <div style={mediaStyle(mediaName('product', productId))}>
                  {media ? (
                    <ImageFrame
                      image={media}
                      variant="thumb"
                      alt=""
                      ratio="4/3"
                      className="rounded-card"
                    />
                  ) : (
                    <Skeleton className="aspect-[4/3] w-full rounded-card" />
                  )}
                </div>
                <div className="flex flex-wrap gap-2">
                  {[0, 1, 2].map((item) => (
                    <Skeleton key={item} className="aspect-[4/3] w-16" />
                  ))}
                </div>
              </div>
              <Card padded>
                <SkeletonText lines={6} />
              </Card>
            </div>
            <Card padded className="grid gap-2">
              <Skeleton className="h-6 w-32" />
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {[0, 1, 2].map((item) => (
                  <Skeleton key={item} className="h-20" />
                ))}
              </div>
            </Card>
          </div>
        )}
        {resource.status === 'error' && (
          <>
            <PageHeader title="Chi tiết sản phẩm" className="pb-0" />
            <ErrorBanner error={resource.error} onRetry={reload} />
          </>
        )}
        {resource.status === 'ready' && <ProductDetail key={productId} product={resource.data} />}
        <SampleBookDock />
      </section>
    </>
  );
}
