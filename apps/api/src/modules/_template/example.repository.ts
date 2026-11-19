// Repository: MỌI truy vấn Prisma / SQL thô của module. Hàm ghi nhận `tx` làm tham số. KHÔNG kiểm tra quyền.
import { prisma } from '../../shared/db/prisma';
import { skipTake } from '../../shared/http/pagination';

export async function findByOwner(ownerId: string, page: number, size: number) {
  const where = { showroom: { ownerId } };
  const [rows, total] = await Promise.all([
    prisma.product.findMany({ where, orderBy: { createdAt: 'desc' }, ...skipTake(page, size) }),
    prisma.product.count({ where }),
  ]);
  return { rows, total };
}
