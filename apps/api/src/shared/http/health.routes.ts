// getHealth: kiểm tra PostgreSQL và Redis (openapi /health, tag SYS). Không cần đăng nhập.
import type { RequestHandler } from 'express';
import { prisma } from '../db/prisma';
import { redis } from '../redis/client';

/** Budget per dependency; the deployment probe leaves time for the rate limiter and HTTP. */
export const PROBE_BUDGET_MS = 5000;
/** Nghỉ trước khi thử lại một lần hỏng nhanh (kết nối cũ bị đóng sau thời gian nằm yên). */
export const PROBE_RETRY_DELAY_MS = 200;

/**
 * true khi `fn` thành công trong `budgetMs`. Lần đầu sau khi để yên, Prisma phải mở lại kết nối
 * (Windows + Docker Desktop mất vài giây) nên lần gọi chậm vẫn được chờ tới hết ngân sách, không
 * gọi chồng thêm. Lần gọi hỏng ngay (kết nối cũ đã chết) được thử lại một lần trong ngân sách còn lại.
 */
export async function probe(
  fn: () => Promise<unknown>,
  budgetMs = PROBE_BUDGET_MS,
  retryDelayMs = PROBE_RETRY_DELAY_MS,
): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  const deadline = new Promise<false>((resolve) => {
    timer = setTimeout(() => resolve(false), budgetMs);
  });
  const attempt = async () => {
    try {
      await fn();
      return true;
    } catch {
      await new Promise((resolve) => setTimeout(resolve, retryDelayMs));
      try {
        await fn();
        return true;
      } catch {
        return false;
      }
    }
  };
  try {
    return await Promise.race([attempt(), deadline]);
  } finally {
    clearTimeout(timer);
  }
}

export const getHealth: RequestHandler = async (_req, res) => {
  const [db, cache] = await Promise.all([
    probe(() => prisma.$queryRaw`SELECT 1`),
    probe(() => redis.ping()),
  ]);
  res.set('Cache-Control', 'no-store');
  res.json({ status: db && cache ? 'ok' : 'degraded', db, redis: cache });
};
