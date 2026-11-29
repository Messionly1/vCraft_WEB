// Biến môi trường mặc định cho test; CI và máy dev có thể ghi đè (design §12.3).
import Redis from 'ioredis';
import { beforeAll } from 'vitest';
import { dbAvailable, resetDb } from './db';
import { defaultDatabaseUrl, workerDatabaseUrl, workerSchema } from './worker-db';

process.env.NODE_ENV = 'test';
process.env.DATABASE_URL = workerDatabaseUrl(
  process.env.DATABASE_URL ?? defaultDatabaseUrl,
  workerSchema(),
);
const redisUrl = (process.env.REDIS_URL ??= 'redis://127.0.0.1:16380');
process.env.JWT_ACCESS_SECRET ??= 'test-secret-at-least-32-characters-long!!';
process.env.PUBLIC_BASE_URL ??= 'http://localhost:5173';
process.env.WEB_ORIGIN ??= 'http://localhost:5173';
process.env.UPLOAD_DIR ??= './uploads-test';
// Mọi file test gửi request từ cùng một IP: không để giới hạn chung 600 / phút gây 429 ngẫu nhiên
process.env.API_RATE_LIMIT_PER_MIN ??= '100000';

async function clearRedis(url: string) {
  const redis = new Redis(url, {
    lazyConnect: true,
    connectTimeout: 1000,
    retryStrategy: () => null,
    enableOfflineQueue: false,
  });
  // connect() reports connection failures through its promise as well as the error event.
  redis.on('error', () => {});
  try {
    try {
      await redis.connect();
    } catch {
      return;
    }
    for (const prefix of ['auth:', 'rl:', 'lock:', 'cache:']) {
      let cursor = '0';
      do {
        const [next, keys] = await redis.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 100);
        if (keys.length) await redis.del(...keys);
        cursor = next;
      } while (cursor !== '0');
    }
  } finally {
    redis.disconnect();
  }
}

beforeAll(async () => {
  if (dbAvailable()) await resetDb();
  await clearRedis(redisUrl);
});
