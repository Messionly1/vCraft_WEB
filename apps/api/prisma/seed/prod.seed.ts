import type { PrismaClient } from '@prisma/client';

export const CATEGORIES = [
  'Quạt giấy',
  'Quạt vải / lụa',
  'Quạt nan tre',
  'Quạt trang trí treo tường',
  'Quạt biểu diễn (múa)',
  'Quạt quà tặng in logo',
];

export const STAGES = [
  'Chọn tre / nứa',
  'Chẻ & vót nan',
  'Phơi / sấy nan',
  'Khoan lỗ, xâu chốt, ghép khung',
  'Bồi giấy / vải',
  'Vẽ / in hoa văn',
  'Hoàn thiện',
  'Kiểm phẩm',
  'Thành phẩm',
];

export async function seed(prisma: PrismaClient): Promise<void> {
  await prisma.$transaction(async (tx) => {
    for (const [index, name] of CATEGORIES.entries()) {
      // Thứ tự là yêu cầu cố định của FR-PROD-01 nên luôn đặt lại. `status` chỉ đặt khi tạo mới: danh mục
      // đã bị ẩn (sửa tay trong DB) không tự hiện lại sau mỗi lần chạy seed khi deploy.
      const sortOrder = index + 1;
      await tx.category.upsert({
        where: { name },
        update: { sortOrder },
        create: { name, sortOrder, status: 'ACTIVE' },
      });
    }

    // Xê dịch các dòng đang chắn vị trí chuẩn trước khi upsert, kể cả khi hai dòng đổi chỗ.
    await tx.$executeRaw`LOCK TABLE "ProcessStage" IN SHARE ROW EXCLUSIVE MODE`;
    const existing = await tx.processStage.findMany();
    const expected = new Map(STAGES.map((name, index) => [name, index + 1]));
    const occupied = new Set(existing.map((stage) => stage.sortOrder));
    let freeOrder = STAGES.length + 1;
    for (const stage of existing) {
      const target = expected.get(stage.name);
      const blocksSlot = stage.sortOrder >= 1 && stage.sortOrder <= STAGES.length;
      if (target !== stage.sortOrder && blocksSlot) {
        while (occupied.has(freeOrder)) freeOrder++;
        await tx.processStage.update({ where: { id: stage.id }, data: { sortOrder: freeOrder++ } });
      }
    }

    for (const [index, name] of STAGES.entries()) {
      const sortOrder = index + 1;
      await tx.processStage.upsert({
        where: { name },
        update: { sortOrder },
        create: { name, sortOrder },
      });
    }
  });
}
