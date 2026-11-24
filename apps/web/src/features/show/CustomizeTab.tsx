import { useState, type ReactNode } from 'react';
import { z } from 'zod';
import type { Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { Button, ButtonLink, EmptyState, ErrorBanner, ImageFrame, Skeleton } from '../../shared/ui';
import { listMyProducts } from '../prod/api';
import { setShowroomCollection } from './api';
import {
  MAX_FEATURED_PRODUCTS,
  mergeCollectionOrder,
  moveItem,
  toggleFeaturedProduct,
} from './helpers';
import { SaveForm, useSave, type Showroom } from './showroomForm';

type Product = Schemas['MyProductListItem'];
type CollectionInput = Schemas['CollectionInput'];
type Direction = -1 | 1;

const collectionSchema = z.object({
  featuredProductIds: z.array(z.uuid()).max(MAX_FEATURED_PRODUCTS),
  collectionOrder: z.array(z.uuid()),
});

async function loadPublicProducts(signal: AbortSignal) {
  const products = new Map<string, Product>();
  let lastPage = 1;
  for (let page = 1; page <= lastPage; page += 1) {
    const { items, meta } = await listMyProducts({ status: 'PUBLIC', page }, signal);
    for (const product of items) products.set(product.id, product);
    lastPage = Math.ceil(meta.total / meta.pageSize);
  }
  return products;
}

function collectionValues(
  showroom: Showroom,
  products: ReadonlyMap<string, Product>,
): CollectionInput {
  return {
    featuredProductIds: showroom.featuredProductIds.filter((id) => products.has(id)),
    collectionOrder: mergeCollectionOrder(showroom.collectionProductIds, products.keys()),
  };
}

function ProductRow({
  product,
  index,
  count,
  onMove,
  children,
}: {
  product: Product;
  index: number;
  count: number;
  onMove: (direction: Direction) => void;
  children?: ReactNode;
}) {
  return (
    <li className="min-w-0 rounded-card border border-paper-edge marker:text-sm marker:text-ink-muted">
      <div className="flex min-w-0 flex-wrap items-center gap-x-3 gap-y-2 p-2">
        <div className="flex min-w-0 flex-[1_1_10rem] items-center gap-2">
          <ImageFrame
            image={product.thumbnail}
            alt={product.name}
            variant="thumb"
            ratio="1/1"
            className="w-12 shrink-0 rounded-control"
          />
          <span className="min-w-0 [overflow-wrap:anywhere]">{product.name}</span>
        </div>
        <div className="flex min-w-0 flex-wrap items-center gap-2">
          {children}
          <Button
            variant="secondary"
            disabled={index === 0}
            aria-label={`Đưa ${product.name} lên`}
            onClick={() => onMove(-1)}
          >
            Lên
          </Button>
          <Button
            variant="secondary"
            disabled={index === count - 1}
            aria-label={`Đưa ${product.name} xuống`}
            onClick={() => onMove(1)}
          >
            Xuống
          </Button>
        </div>
      </div>
    </li>
  );
}

function CustomizeForm({
  showroom,
  products,
}: {
  showroom: Showroom;
  products: ReadonlyMap<string, Product>;
}) {
  const form = useSave();
  const [values, setValues] = useState(() => collectionValues(showroom, products));
  const { featuredProductIds, collectionOrder } = values;
  const atLimit = featuredProductIds.length >= MAX_FEATURED_PRODUCTS;

  function move(field: keyof CollectionInput, index: number, direction: Direction) {
    setValues((previous) => ({
      ...previous,
      [field]: moveItem(previous[field], index, direction),
    }));
    form.clearField('collection');
  }

  function toggle(id: string) {
    setValues((previous) => ({
      ...previous,
      featuredProductIds: toggleFeaturedProduct(previous.featuredProductIds, id),
    }));
    form.clearField('collection');
  }

  function submit() {
    void form.submit(
      () => setShowroomCollection(values),
      (updated) => setValues(collectionValues(updated, products)),
      collectionSchema.safeParse(values).success
        ? {}
        : { collection: 'Kiểm tra danh sách sản phẩm nổi bật và thứ tự bộ sưu tập.' },
    );
  }

  return (
    <SaveForm form={form} label="Lưu tùy biến" onSubmit={submit}>
      {form.fields.collection && <ErrorBanner error={form.fields.collection} />}
      <section className="grid min-w-0 gap-2">
        <h3 className="font-semibold">Sản phẩm nổi bật</h3>
        <p className="text-sm text-ink-muted">Tối đa 6 sản phẩm nổi bật</p>
        {featuredProductIds.length === 0 && (
          <p className="text-sm text-ink-muted">Chưa chọn sản phẩm nổi bật.</p>
        )}
        {featuredProductIds.length > 0 && (
          <ol aria-label="Thứ tự sản phẩm nổi bật" className="grid min-w-0 list-decimal gap-2 pl-6">
            {featuredProductIds.map((id, index) => (
              <ProductRow
                key={id}
                product={products.get(id)!}
                index={index}
                count={featuredProductIds.length}
                onMove={(direction) => move('featuredProductIds', index, direction)}
              />
            ))}
          </ol>
        )}
      </section>
      <section className="grid min-w-0 gap-2">
        <h3 className="font-semibold">Thứ tự bộ sưu tập</h3>
        <ol aria-label="Thứ tự bộ sưu tập" className="grid min-w-0 list-decimal gap-2 pl-6">
          {collectionOrder.map((id, index) => {
            const product = products.get(id)!;
            const featured = featuredProductIds.includes(id);
            return (
              <ProductRow
                key={id}
                product={product}
                index={index}
                count={collectionOrder.length}
                onMove={(direction) => move('collectionOrder', index, direction)}
              >
                <label className="flex min-h-touch items-center gap-2 text-sm">
                  <input
                    type="checkbox"
                    className="h-4 w-4 shrink-0 cursor-pointer accent-brand disabled:cursor-not-allowed"
                    aria-label={`Nổi bật: ${product.name}`}
                    checked={featured}
                    disabled={atLimit && !featured}
                    onChange={() => toggle(id)}
                  />
                  Nổi bật
                </label>
              </ProductRow>
            );
          })}
        </ol>
      </section>
    </SaveForm>
  );
}

export function CustomizeTab({ showroom }: { showroom: Showroom }) {
  const { resource, reload } = useLoad(loadPublicProducts);
  if (resource.status === 'loading') {
    return (
      <div role="status" aria-label="Đang tải sản phẩm công khai" className="grid gap-2">
        {[0, 1, 2].map((row) => (
          <div
            key={row}
            className="flex flex-wrap items-center gap-2 rounded-card border border-paper-edge p-2"
          >
            <div className="flex min-w-0 flex-[1_1_10rem] items-center gap-2">
              <Skeleton className="aspect-square w-12 shrink-0" />
              <Skeleton className="h-4 w-24 max-w-full" />
            </div>
            <Skeleton className="min-h-touch w-28" />
          </div>
        ))}
      </div>
    );
  }
  if (resource.status === 'error') return <ErrorBanner error={resource.error} onRetry={reload} />;
  if (resource.data.size === 0) {
    return (
      <EmptyState
        title="Chưa có sản phẩm công khai"
        action={<ButtonLink to="/xuong/san-pham">Quản lý sản phẩm</ButtonLink>}
      />
    );
  }
  return <CustomizeForm showroom={showroom} products={resource.data} />;
}
