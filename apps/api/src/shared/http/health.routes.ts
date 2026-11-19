// getHealth: kiểm tra PostgreSQL và Redis (openapi /health, tag SYS). Không cần đăng nhập.
import { Router } from 'express';
import { prisma } from '../db/prisma';
import { redis } from '../redis/client';

export const healthRouter = Router();

async function probe(fn: () => Promise<unknown>, ms = 2000): Promise<boolean> {
  let timer: NodeJS.Timeout | undefined;
  try {
    await Promise.race([
      fn(),
      new Promise((_, reject) => {
        timer = setTimeout(() => reject(new Error('timeout')), ms);
      }),
    ]);
    return true;
  } catch {
    return false;
  } finally {
    clearTimeout(timer);
  }
}

healthRouter.get('/health', async function getHealth(_req, res) {
  const [db, cache] = await Promise.all([
    probe(() => prisma.$queryRaw`SELECT 1`),
    probe(() => redis.ping()),
  ]);
  res.set('Cache-Control', 'no-store');
  res.json({ status: db && cache ? 'ok' : 'degraded', db, redis: cache });
});
