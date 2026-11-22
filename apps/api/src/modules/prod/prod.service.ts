import type { ProductStatus } from '@prisma/client';
import type { Tx } from '../../shared/db/prisma';
import { lockRow, withTx } from '../../shared/db/tx';
import { AppError } from '../../shared/http/errors';
import { PAGE_SIZE, skipTake, toPage } from '../../shared/http/pagination';
import { sysErrors } from '../../shared/http/sys.errors';
import { cached, hashQuery, invalidate } from '../../shared/redis/cache';
import * as media from '../media';
import { listRecentBatches } from '../qr';
import { prodErrors } from './prod.errors';
import {
  toCategory,
  toMyProduct,
  toMyProductListItem,
  toProcessStage,
  toProductCard,
  toProductPublic,
} from './prod.mapper';
import { normalizeProductName } from './prod.normalize';
import * as repository from './prod.repository';
import type {
  ListMyProductsQuery,
  ListProductsQuery,
  ProductInput,
  ProductUpdateInput,
} from './prod.schemas';

export function listCategories() {
  return cached('cache:categories', async () => ({
    items: (await repository.findActiveCategories()).map(toCategory),
  }));
}

export function listProcessStages() {
  return cached('cache:stages', async () => ({
    items: (await repository.findStages()).map(toProcessStage),
  }));
}

async function toPublicCards(rows: repository.PublicProductRow[]) {
  const images = await media.listFor(
    'PRODUCT',
    rows.map(({ id }) => id),
  );
  return rows.map((row) => toProductCard(row, images.get(row.id)?.[0]));
}

export function listProducts(query: ListProductsQuery) {
  return cached(`cache:products:${hashQuery(query)}`, async () => {
    const size = PAGE_SIZE.products;
    const { rows, total } = await repository.listPublicProducts(query, skipTake(query.page, size));
    return toPage(await toPublicCards(rows), total, query.page, size);
  });
}

export function getProduct(id: string) {
  const productId = id.toLowerCase();
  return cached(`cache:product:${productId}`, async () => {
    const product = await repository.findPublicProduct(productId);
    if (!product) throw prodErrors.create('ERR-PROD-04');
    const [images, recentBatches] = await Promise.all([
      media.listFor('PRODUCT', [product.id]),
      listRecentBatches({ productId: product.id }),
    ]);
    return toProductPublic(product, images.get(product.id) ?? [], recentBatches);
  });
}

export async function listLatestPublic(n: number) {
  return toPublicCards(await repository.listNewestPublicProducts(n));
}

export async function listShowroomCollection(showroomId: string) {
  const { featured, products, total } = await repository.listShowroomPublicProducts(showroomId);
  const images = await media.listFor(
    'PRODUCT',
    [...featured, ...products].map(({ id }) => id),
  );
  const toCard = (row: repository.PublicProductRow) => toProductCard(row, images.get(row.id)?.[0]);
  return {
    featuredProducts: featured.map(toCard),
    products: products.map(toCard),
    productTotal: total,
  };
}

function invalidateProduct(id: string, showroomSlug: string | null | undefined) {
  return invalidate(
    `cache:product:${id}`,
    ...(showroomSlug ? [`cache:showroom:${showroomSlug}`] : []),
  );
}

const maxImages = 10;
const nextStatuses: Record<ProductStatus, ProductStatus[]> = {
  DRAFT: ['PUBLIC'],
  PUBLIC: ['HIDDEN'],
  HIDDEN: ['PUBLIC'],
};
const statusLabels: Record<ProductStatus, string> = {
  DRAFT: 'Nháp',
  PUBLIC: 'Công khai',
  HIDDEN: 'Ẩn',
};

interface ArtisanShowroom {
  showroomId: string;
  uploaderId: string;
}

export function canTransitionProduct(from: ProductStatus, to: ProductStatus): boolean {
  return from === to || nextStatuses[from].includes(to);
}

async function checkCategory(tx: Tx, categoryId: string): Promise<void> {
  if (!(await repository.isActiveCategory(tx, categoryId))) {
    throw prodErrors.create('ERR-PROD-05');
  }
}

function checkImageLimit(images: media.MediaInput[] | undefined): void {
  if (images && images.length > maxImages) throw prodErrors.create('ERR-PROD-06');
}

function checkPublicPrice(status: ProductStatus, referencePrice: number | null | undefined): void {
  if (status === 'PUBLIC' && referencePrice == null) {
    throw prodErrors.create('ERR-PROD-01', {
      details: {
        fields: [{ field: 'referencePrice', code: 'required', message: 'Cần nhập giá tham khảo.' }],
      },
    });
  }
}

async function writeProductImages(
  tx: Tx,
  product: repository.ProductRow,
  uploaderId: string,
  images?: media.MediaInput[],
) {
  if (images !== undefined) {
    await media.attach(tx, 'PRODUCT', product.id, images, {
      context: 'PRODUCT',
      uploaderId,
      max: maxImages,
    });
  }
  // Đọc trong transaction để ảnh và version trả về thuộc cùng một lần ghi.
  const attachments = await repository.findProductImages(tx, product.id);
  if (product.status === 'PUBLIC' && attachments.length === 0) {
    throw prodErrors.create('ERR-PROD-02');
  }
  return attachments.map(({ alt, media: asset }) => media.toImageRef({ ...asset, alt }));
}

export async function createProduct(
  { showroomId, uploaderId }: ArtisanShowroom,
  input: ProductInput,
) {
  const { images, ...data } = input;
  checkImageLimit(images);
  checkPublicPrice(data.status, data.referencePrice);
  const { result, showroomSlug } = await withTx(async (tx) => {
    await checkCategory(tx, data.categoryId);
    // Tuần tự hóa việc lấy vị trí cuối giữa các lần tạo của cùng showroom.
    if (!(await lockRow(tx, 'Showroom', showroomId))) throw sysErrors.create('ERR-SYS-01');
    const product = await repository.createProduct(tx, {
      ...data,
      showroomId,
      nameNormalized: normalizeProductName(data.name),
      collectionOrder: await repository.nextCollectionOrder(tx, showroomId),
      publishedAt: data.status === 'PUBLIC' ? new Date() : null,
    });
    const result = toMyProduct(product, await writeProductImages(tx, product, uploaderId, images));
    const showroomSlug =
      product.status === 'PUBLIC' ? await repository.findShowroomSlug(tx, showroomId) : undefined;
    return { result, showroomSlug };
  });
  await invalidateProduct(result.id, showroomSlug);
  return result;
}

export async function updateProduct(
  { showroomId, uploaderId }: ArtisanShowroom,
  id: string,
  { images, version, ...data }: ProductUpdateInput,
) {
  const { result, showroomSlug } = await withTx(async (tx) => {
    // Cùng khóa với thao tác đặt bộ sưu tập và các lần công khai khác.
    if (!(await lockRow(tx, 'Showroom', showroomId))) throw prodErrors.create('ERR-PROD-04');
    const existing = await repository.findOwnProduct(showroomId, id, tx);
    if (!existing) throw prodErrors.create('ERR-PROD-04');
    if (existing.version !== version) throw sysErrors.create('ERR-SYS-04');

    const status = data.status ?? existing.status;
    if (!canTransitionProduct(existing.status, status)) {
      // fill() của defineErrors chỉ thay tham số dạng {ascii}; tên tham số tiếng Việt phải tự thay chuỗi
      const message = prodErrors.messages['ERR-PROD-09']
        .replace('{trạng thái hiện tại}', statusLabels[existing.status])
        .replace('{trạng thái mới}', statusLabels[status]);
      throw new AppError('ERR-PROD-09', message);
    }
    checkImageLimit(images);
    checkPublicPrice(
      status,
      data.referencePrice === undefined ? existing.referencePrice : data.referencePrice,
    );
    if (status === 'PUBLIC' || data.categoryId !== undefined) {
      await checkCategory(tx, data.categoryId ?? existing.categoryId);
    }

    const firstPublication = status === 'PUBLIC' && !existing.publishedAt;
    const updated = await repository.updateProduct(tx, existing.id, version, {
      ...data,
      nameNormalized: normalizeProductName(data.name ?? existing.name),
      ...(firstPublication
        ? {
            publishedAt: new Date(),
            collectionOrder: await repository.nextCollectionOrder(tx, showroomId),
          }
        : {}),
      ...(existing.status === 'PUBLIC' && status !== 'PUBLIC' ? { featuredOrder: null } : {}),
    });
    if (!updated) {
      if (!(await repository.findOwnProduct(showroomId, id, tx))) {
        throw prodErrors.create('ERR-PROD-04');
      }
      throw sysErrors.create('ERR-SYS-04');
    }
    const result = toMyProduct(updated, await writeProductImages(tx, updated, uploaderId, images));
    const showroomSlug =
      existing.status === 'PUBLIC' || status === 'PUBLIC'
        ? await repository.findShowroomSlug(tx, showroomId)
        : undefined;
    return { result, showroomSlug };
  });
  await invalidateProduct(result.id, showroomSlug);
  return result;
}

export async function deleteProduct(showroomId: string, id: string): Promise<void> {
  const productId = id.toLowerCase();
  const showroomSlug = await withTx(async (tx) => {
    if (!(await lockRow(tx, 'Showroom', showroomId))) throw prodErrors.create('ERR-PROD-04');
    if (!(await repository.lockOwnProductForDeletion(tx, showroomId, productId))) {
      throw prodErrors.create('ERR-PROD-04');
    }
    if (await repository.countProductBatches(tx, productId)) throw prodErrors.create('ERR-PROD-03');
    await media.detachAll(tx, 'PRODUCT', productId);
    if (!(await repository.deleteProduct(tx, productId))) throw prodErrors.create('ERR-PROD-03');
    return repository.findShowroomSlug(tx, showroomId);
  });
  await invalidateProduct(productId, showroomSlug);
}

export async function listMyProducts(showroomId: string, { status, page }: ListMyProductsQuery) {
  const size = PAGE_SIZE.products;
  const { rows, total } = await repository.listOwnProducts(
    showroomId,
    status,
    skipTake(page, size),
  );
  const images = await media.listFor(
    'PRODUCT',
    rows.map(({ id }) => id),
  );
  return toPage(
    rows.map((row) => toMyProductListItem(row, images.get(row.id)?.[0])),
    total,
    page,
    size,
  );
}

export async function getMyProduct(showroomId: string, id: string) {
  const product = await repository.findOwnProduct(showroomId, id);
  if (!product) throw prodErrors.create('ERR-PROD-04');
  const images = await media.listFor('PRODUCT', [product.id]);
  return toMyProduct(product, images.get(product.id) ?? []);
}
