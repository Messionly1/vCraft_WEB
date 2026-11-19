// Khởi động HTTP + job định kỳ (design §3.1).
import { createApp } from './app';
import { env } from './config/env';
import { prisma } from './shared/db/prisma';
import { connectRedis, redis } from './shared/redis/client';
import { startScheduler, stopScheduler } from './jobs/scheduler';

async function main(): Promise<void> {
  await connectRedis();
  const server = createApp().listen(env.PORT, () => {
    console.log(`[api] http://localhost:${env.PORT}/api/v1 (${env.NODE_ENV})`);
  });
  startScheduler();

  const shutdown = async (signal: string) => {
    console.log(`[api] ${signal}, shutting down`);
    stopScheduler();
    server.close();
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
    process.exit(0);
  };
  process.on('SIGINT', () => void shutdown('SIGINT'));
  process.on('SIGTERM', () => void shutdown('SIGTERM'));
}

void main();
