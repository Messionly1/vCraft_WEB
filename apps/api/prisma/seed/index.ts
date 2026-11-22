// Seed tổng (design §12.1): gọi seed của từng module theo thứ tự phụ thuộc. Chạy lại được nhiều lần.
//   npm run seed               → xóa và tạo lại dữ liệu demo (giữ AuditLog)
//   npm run seed -- --reset-all → xóa cả AuditLog, StatusHistory (NFR-15.5)
// Mỗi người viết prisma/seed/<mod>.seed.ts export `seed(prisma)` rồi thêm vào STEPS.
import { PrismaClient } from '@prisma/client';

type SeedFn = (prisma: PrismaClient) => Promise<void>;

const STEPS: Array<[string, () => Promise<{ seed: SeedFn }>]> = [
  ['auth', () => import('./auth.seed')],
  ['prod', () => import('./prod.seed')], // TASK-PROD-01 (Trí): 6 danh mục, 9 công đoạn
  ['show', () => import('./show.seed')], // TASK-SHOW-04
  ['catalog', () => import('./catalog.seed')], // TASK-PROD-04
  // ['rfq', () => import('./rfq.seed')],     // Huy
];

export async function runSeed(prisma: PrismaClient): Promise<void> {
  for (const [name, load] of STEPS) {
    const { seed } = await load();
    console.log(`[seed] ${name}`);
    await seed(prisma);
  }
  console.log(`[seed] done (${STEPS.length} module)`);
}

async function main(): Promise<void> {
  const prisma = new PrismaClient();
  try {
    await runSeed(prisma);
  } finally {
    await prisma.$disconnect();
  }
}

if (typeof module !== 'undefined' && require.main === module) void main();
