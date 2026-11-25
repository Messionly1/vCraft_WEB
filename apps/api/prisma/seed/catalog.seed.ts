import type { PrismaClient } from '@prisma/client';
import { batchPublicUrl, generateBatchCode } from '../../src/modules/batch/batch.code';
import { CATEGORIES, STAGES } from './prod.seed';
import {
  buildFixtures,
  DEMO_OWNER_ID,
  DEMO_SEED,
  demoReferenceDate,
  fixtureId,
  seedProfile,
} from './seed.data';
import { attachments } from './seed.images';
import { K7_WORKSHOP } from './seed.workshops';
import { DEMO_PASSWORD, village } from './show.seed';

export async function seed(prisma: PrismaClient): Promise<void> {
  const profile = seedProfile();
  let emails: string[] = [];
  const traceUrl = await prisma.$transaction(
    async (tx) => {
      await tx.$executeRaw`SELECT pg_advisory_xact_lock(3306, 4)`;
      const owner = await tx.user.findUniqueOrThrow({
        where: { id: DEMO_OWNER_ID },
        select: { createdAt: true },
      });
      const asOf = demoReferenceDate(owner.createdAt);
      const { showrooms, products, batches, hiddenProductIds } = buildFixtures(
        DEMO_SEED,
        asOf,
        village,
        profile,
      );
      emails = showrooms.map(({ user }) => user.email);
      const [categories, stages] = await Promise.all([
        tx.category.findMany({ where: { name: { in: CATEGORIES } } }),
        tx.processStage.findMany({ where: { name: { in: STAGES } } }),
      ]);
      if (categories.length !== CATEGORIES.length || stages.length !== STAGES.length) {
        throw new Error('Seed the sample categories and process stages before the demo catalog');
      }
      const categoryIds = new Map(categories.map(({ id, name }) => [name, id]));
      const stageIds = new Map(stages.map(({ id, name }) => [name, id]));

      const productIds = products.map(({ id }) => id);
      const productRows = products.map(({ category, imageIds: _imageIds, ...product }) => ({
        ...product,
        categoryId: categoryIds.get(category)!,
      }));
      const existingProducts = await tx.product.findMany({
        where: { id: { in: productIds } },
        select: { id: true },
      });
      const existingProductIds = new Set(existingProducts.map(({ id }) => id));
      await tx.product.createMany({
        data: productRows.filter(({ id }) => !existingProductIds.has(id)),
      });
      for (const { id, ...data } of productRows.filter(({ id }) => existingProductIds.has(id))) {
        // Giữ liên kết tới mẫu tham chiếu từ yêu cầu báo giá.
        await tx.product.update({ where: { id }, data });
      }

      // Bộ demo trên DB từng seed bộ perf: sản phẩm thừa của các hộ còn lại chuyển sang Ẩn.
      await tx.product.updateMany({
        where: { id: { in: hiddenProductIds }, status: 'PUBLIC' },
        data: { status: 'HIDDEN' },
      });

      const batchIds = batches.map(({ id }) => id);
      const existingBatches = await tx.batch.findMany({
        where: { id: { in: batchIds } },
        select: { id: true, code: true },
      });
      const codes = new Map(existingBatches.map(({ id, code }) => [id, code]));
      const reservedCodes = new Set(codes.values());
      const newBatches = [];
      for (const { id, milestones: _milestones, ...data } of batches) {
        if (codes.has(id)) {
          // QR đã in và liên kết phần việc tiếp tục dùng được sau khi chạy lại.
          await tx.batch.update({ where: { id }, data });
        } else {
          let code: string;
          do {
            code = generateBatchCode();
          } while (
            reservedCodes.has(code) ||
            (await tx.batch.findUnique({ where: { code }, select: { id: true } }))
          );
          reservedCodes.add(code);
          codes.set(id, code);
          newBatches.push({ id, code, ...data });
        }
      }
      await tx.batch.createMany({ data: newBatches });

      const milestoneScope = { batchId: { in: batchIds } };
      const oldMilestones = await tx.batchMilestone.findMany({
        where: milestoneScope,
        select: { id: true },
      });
      // MediaAttachment đa hình nên cần xóa trước các mốc cũ.
      await tx.mediaAttachment.deleteMany({
        where: {
          OR: [
            { ownerType: 'PRODUCT', ownerId: { in: productIds } },
            { ownerType: 'MILESTONE', ownerId: { in: oldMilestones.map(({ id }) => id) } },
          ],
        },
      });
      await tx.batchMilestone.deleteMany({ where: milestoneScope });
      const milestones = batches.flatMap(({ id: batchId, milestones }) =>
        milestones.map((milestone) => ({ ...milestone, batchId })),
      );
      await tx.batchMilestone.createMany({
        data: milestones.map(({ imageIds: _imageIds, ...milestone }) => ({
          ...milestone,
          stageId: stageIds.get(milestone.stageName)!,
        })),
      });
      await tx.mediaAttachment.createMany({
        data: [
          ...products.flatMap(({ id, imageIds, name }) =>
            attachments('PRODUCT', id, imageIds, name),
          ),
          ...milestones.flatMap(({ id, imageIds, stageName }) =>
            attachments('MILESTONE', id, imageIds, stageName),
          ),
        ],
      });

      const k7Code = codes.get(
        fixtureId(`batch:workshop:${K7_WORKSHOP.slug}:${K7_WORKSHOP.batch}`),
      );
      return {
        k2: batchPublicUrl(codes.get(batchIds[0]!)!),
        k7: k7Code ? batchPublicUrl(k7Code) : null,
      };
    },
    { timeout: 60_000 },
  );

  console.log(`[seed] K2 trace URL: ${traceUrl.k2}`);
  if (traceUrl.k7) console.log(`[seed] K7 trace URL: ${traceUrl.k7}`);
  console.log(`[seed] Profile: ${profile} (${emails.length} households)`);
  console.log(`[seed] Artisan accounts: ${emails[0]} … ${emails.at(-1)}`);
  console.log(`[seed] Demo password: ${DEMO_PASSWORD}`);
}
