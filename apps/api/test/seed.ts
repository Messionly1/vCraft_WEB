import { REFERENCE_STEPS, runSeed as seedModules } from '../prisma/seed';
import { prisma } from '../src/shared/db/prisma';

// Chỉ dữ liệu tham chiếu. Seed demo (show, catalog: 52 showroom, 500 sản phẩm, ảnh qua Sharp) quá nặng
// cho test và làm DB test lẫn dữ liệu demo; createProduct gọi hàm này khi chưa có danh mục.
export function runSeed() {
  return seedModules(prisma, REFERENCE_STEPS);
}
