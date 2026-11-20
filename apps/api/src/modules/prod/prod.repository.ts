import { Prisma, type ProductStatus } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';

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
  const total = await prisma.product.count({ where });
  const rows =
    skip >= total
      ? []
      : await prisma.product.findMany({
          where,
          skip,
          take,
          orderBy: [{ updatedAt: 'desc' }, { id: 'desc' }],
          include: productRelations,
        });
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
