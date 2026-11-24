// Cache nội dung công khai theo TTL (ADR-10, design §9.2).
// Quy tắc: chỉ cache phản hồi GIỐNG NHAU cho mọi người xem; TTL tối đa 30 giây; xóa sau khi commit.
// Cộng `Cache-Control: public, max-age=30` ở trình duyệt → dữ liệu cũ tối đa 60 giây (NFR-01.4, R5).
import { createHash } from 'node:crypto';
import { redis } from './client';

export const PUBLIC_TTL_SECONDS = 30;

/** Băm query string thành phần key, vd. cache:products:{hash} */
export function hashQuery(query: unknown): string {
  return createHash('sha1')
    .update(JSON.stringify(query ?? {}))
    .digest('hex')
    .slice(0, 16);
}

/**
 * Đọc cache; nếu không có (hoặc Redis lỗi) thì gọi load() và ghi lại.
 * Chỉ cache DTO đã qua mapper (chuỗi ISO, không Date / BigInt): giá trị đọc từ cache là JSON.parse.
 * `shouldStore` trả false thì trả giá trị nhưng không ghi cache (vd. kết quả thiếu một phần do lỗi).
 */
export async function cached<T>(
  key: string,
  load: () => Promise<T>,
  ttlSeconds = PUBLIC_TTL_SECONDS,
  shouldStore: (value: T) => boolean = () => true,
): Promise<T> {
  try {
    const hit = await redis.get(key);
    if (hit !== null) return JSON.parse(hit) as T;
  } catch {
    /* Redis lỗi → bỏ qua cache */
  }
  const value = await load();
  if (!shouldStore(value)) return value;
  try {
    await redis.set(key, JSON.stringify(value), 'EX', Math.min(ttlSeconds, PUBLIC_TTL_SECONDS));
  } catch {
    /* bỏ qua */
  }
  return value;
}

/** Xóa một hoặc nhiều key; lỗi chỉ ghi log vì TTL sẽ tự sửa (design §9.2 quy tắc 5) */
export async function invalidate(...keys: string[]): Promise<void> {
  if (keys.length === 0) return;
  try {
    await redis.del(...keys);
  } catch (err) {
    console.warn('[cache] invalidate failed', keys, (err as Error).message);
  }
}

/** Xóa theo tiền tố, vd. invalidatePrefix('cache:news:') */
export async function invalidatePrefix(prefix: string): Promise<void> {
  try {
    let cursor = '0';
    do {
      const [next, keys] = await redis.scan(cursor, 'MATCH', `${prefix}*`, 'COUNT', 200);
      cursor = next;
      if (keys.length > 0) await redis.del(...keys);
    } while (cursor !== '0');
  } catch (err) {
    console.warn('[cache] invalidatePrefix failed', prefix, (err as Error).message);
  }
}
