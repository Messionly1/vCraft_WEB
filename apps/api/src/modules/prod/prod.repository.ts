import { Prisma, type ProductStatus } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';
import type { ListProductsQuery } from './prod.schemas';

export function findActiveCategories() {
  return prisma.category.findMany({ where: { status: 'ACTIVE' }, orderBy: { sortOrder: 'asc' } });
}

export function findStages() {
  return prisma.processStage.findMany({ orderBy: { sortOrder: 'asc' } });
}

const productRelations = {
  category: { select: { id: true, name: true } },
  _count: { select: { batches: true } },
} satisfies Prisma.ProductInclude;

export type ProductRow = Prisma.ProductGetPayload<{ include: typeof productRelations }>;

const publishedProductStatus = 'PUBLIC';

const publicProductWhere = {
  status: publishedProductStatus,
  referencePrice: { not: null },
  showroom: {
    status: 'PUBLISHED',
    owner: { status: 'ACTIVE', artisanProfile: { status: 'APPROVED' } },
  },
} satisfies Prisma.ProductWhereInput;

const publicProductRelations = {
  category: productRelations.category,
  showroom: { select: { id: true, name: true, slug: true } },
} satisfies Prisma.ProductInclude;

export type PublicProductRow = Prisma.ProductGetPayload<{ include: typeof publicProductRelations }>;

const newestFirst = [
  { publishedAt: 'desc' },
  { id: 'desc' },
] satisfies Prisma.ProductOrderByWithRelationInput[];

const publicProductOrder = {
  newest: newestFirst,
  price_asc: [{ referencePrice: 'asc' }, ...newestFirst],
  price_desc: [{ referencePrice: 'desc' }, ...newestFirst],
} satisfies Record<ListProductsQuery['sort'], Prisma.ProductOrderByWithRelationInput[]>;

export async function listPublicProducts(
  { categoryId, showroomId, words, sort }: ListProductsQuery,
  { skip, take }: { skip: number; take: number },
) {
  const where: Prisma.ProductWhereInput = {
    ...publicProductWhere,
    categoryId,
    showroomId,
    // Prisma dùng LIKE cho contains; giữ các ký tự đặc biệt trong từ khóa ở dạng văn bản.
    AND: words.map((word) => ({ nameNormalized: { contains: word.replace(/[\\%_]/g, '\\$&') } })),
  };
  const total = await prisma.product.count({ where });
  const rows =
    skip >= total
      ? []
      : await prisma.product.findMany({
          where,
          skip,
          take,
          orderBy: publicProductOrder[sort],
          include: publicProductRelations,
        });
  return { rows, total };
}

export function findPublicProduct(id: string) {
  return prisma.product.findUnique({
    where: { ...publicProductWhere, id },
    include: publicProductRelations,
  });
}

export function findPublicProductRef(id: string) {
  return prisma.product.findUnique({
    where: { ...publicProductWhere, id },
    select: { id: true, name: true, categoryId: true, showroomId: true },
  });
}

export function listNewestPublicProducts(take: number) {
  return prisma.product.findMany({
    where: publicProductWhere,
    take,
    orderBy: newestFirst,
    include: publicProductRelations,
  });
}

const featuredOrder = [
  { featuredOrder: 'asc' },
  { id: 'asc' },
] satisfies Prisma.ProductOrderByWithRelationInput[];

export async function listShowroomPublicProducts(showroomId: string) {
  const where = { ...publicProductWhere, showroomId };
  const [featured, products, total] = await prisma.$transaction(
    [
      prisma.product.findMany({
        where: { ...where, featuredOrder: { not: null } },
        orderBy: featuredOrder,
        take: 6,
        include: publicProductRelations,
      }),
      prisma.product.findMany({
        where,
        orderBy: [{ collectionOrder: 'asc' }, ...newestFirst],
        take: 24,
        include: publicProductRelations,
      }),
      prisma.product.count({ where }),
    ],
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
  );
  return { featured, products, total };
}

/** Id mọi sản phẩm Công khai theo đúng thứ tự bộ sưu tập ở trang showroom công khai (FR-SHOW-10). */
export async function listCollectionProductIds(showroomId: string) {
  const rows = await prisma.product.findMany({
    where: { showroomId, status: publishedProductStatus },
    orderBy: [{ collectionOrder: 'asc' }, ...newestFirst],
    select: { id: true },
  });
  return rows.map(({ id }) => id);
}

export async function listFeaturedProductIds(showroomId: string) {
  const rows = await prisma.product.findMany({
    where: { showroomId, status: publishedProductStatus, featuredOrder: { not: null } },
    orderBy: featuredOrder,
    select: { id: true },
  });
  return rows.map(({ id }) => id);
}

export async function setShowroomProductOrder(
  tx: Tx,
  showroomId: string,
  {
    featuredProductIds,
    collectionOrder,
  }: { featuredProductIds: string[]; collectionOrder: string[] },
): Promise<boolean> {
  const products = await tx.product.findMany({
    where: { showroomId, status: publishedProductStatus },
    select: { id: true },
  });
  const publicIds = new Set(products.map(({ id }) => id));
  const featured = new Map(featuredProductIds.map((id, index) => [id, index + 1]));
  if (
    featured.size !== featuredProductIds.length ||
    featuredProductIds.some((id) => !publicIds.has(id)) ||
    collectionOrder.length !== publicIds.size ||
    new Set(collectionOrder).size !== publicIds.size ||
    collectionOrder.some((id) => !publicIds.has(id))
  )
    return false;
  if (!collectionOrder.length) return true;
  const order = collectionOrder.map((id, index) => ({
    id,
    collectionOrder: index + 1,
    featuredOrder: featured.get(id) ?? null,
  }));
  await tx.$executeRaw`
    UPDATE "Product" AS product
    SET "collectionOrder" = ordering."collectionOrder", "featuredOrder" = ordering."featuredOrder"
    FROM jsonb_to_recordset(${JSON.stringify(order)}::jsonb)
      AS ordering(id uuid, "collectionOrder" integer, "featuredOrder" integer)
    WHERE product.id = ordering.id
  `;
  return true;
}

export async function findShowroomSlug(tx: Tx, id: string) {
  const showroom = await tx.showroom.findUnique({ where: { id }, select: { slug: true } });
  return showroom?.slug;
}

export async function isActiveCategory(tx: Tx, id: string): Promise<boolean> {
  return (
    (await tx.category.findUnique({ where: { id, status: 'ACTIVE' }, select: { id: true } })) !==
    null
  );
}

export async function nextCollectionOrder(tx: Tx, showroomId: string): Promise<number> {
  const { _max } = await tx.product.aggregate({
    where: { showroomId },
    _max: { collectionOrder: true },
  });
  return (_max.collectionOrder ?? 0) + 1;
}

export function createProduct(tx: Tx, data: Prisma.ProductUncheckedCreateInput) {
  return tx.product.create({ data, include: productRelations });
}

export function findOwnProduct(showroomId: string, id: string, db: Tx = prisma) {
  return db.product.findUnique({ where: { id, showroomId }, include: productRelations });
}

export async function listOwnProducts(
  showroomId: string,
  status: ProductStatus | undefined,
  { skip, take }: { skip: number; take: number },
) {
  const where = { showroomId, status };
  const [total, rows] = await prisma.$transaction(
    [
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        skip: Math.min(skip, Number.MAX_SAFE_INTEGER),
        take,
        orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
        include: productRelations,
      }),
    ],
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
  );
  return { rows, total };
}

export async function updateProduct(
  tx: Tx,
  id: string,
  version: number,
  data: Prisma.ProductUncheckedUpdateInput,
) {
  try {
    return await tx.product.update({
      where: { id, version },
      data: { ...data, version: { increment: 1 } },
      include: productRelations,
    });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025')
      return null;
    throw error;
  }
}

export async function lockOwnProductForDeletion(tx: Tx, showroomId: string, id: string) {
  // DELETE không nhận version. Ghi lên dòng trước khi khóa danh sách ảnh, cùng thứ tự với PATCH.
  const { count } = await tx.product.updateMany({
    where: { id, showroomId },
    data: { version: { increment: 1 } },
  });
  return count > 0;
}

export function countProductBatches(tx: Tx, productId: string) {
  return tx.batch.count({ where: { productId } });
}

export async function deleteProduct(tx: Tx, id: string): Promise<boolean> {
  try {
    await tx.product.delete({ where: { id } });
    return true;
  } catch (error) {
    // Khóa ngoại vẫn chặn xóa nếu một lô được tạo sau bước đếm.
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2003')
      return false;
    throw error;
  }
}

export function findProductImages(tx: Tx, ownerId: string) {
  return tx.mediaAttachment.findMany({
    where: { ownerId, ownerType: 'PRODUCT', media: { kind: 'IMAGE' } },
    orderBy: { position: 'asc' },
    select: { alt: true, media: true },
  });
}
