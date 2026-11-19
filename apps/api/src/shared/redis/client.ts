// Redis client dùng chung (design §9). Redis KHÔNG là nguồn sự thật: lỗi Redis không được làm hỏng request.
// enableOfflineQueue = false ⇒ khi mất kết nối, lệnh thất bại ngay thay vì treo.
import Redis from 'ioredis';
import { env } from '../../config/env';

export const redis = new Redis(env.REDIS_URL, {
  lazyConnect: true,
  enableOfflineQueue: false,
  maxRetriesPerRequest: 1,
  connectTimeout: 2000,
});

let warned = false;
redis.on('error', (err: Error & { code?: string }) => {
  if (!warned)
    console.warn(`[redis] không kết nối được ${env.REDIS_URL}: ${err.message || err.code}`);
  warned = true;
});
redis.on('ready', () => {
  warned = false;
});

/** Kết nối khi khởi động; không ném lỗi nếu Redis chưa chạy */
export async function connectRedis(): Promise<void> {
  if (redis.status === 'wait') await redis.connect().catch(() => undefined);
}
