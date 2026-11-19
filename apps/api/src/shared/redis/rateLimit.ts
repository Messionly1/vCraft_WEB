// Giới hạn tần suất cửa sổ cố định bằng INCR + EXPIRE (design §9.3).
// Vượt ngưỡng → 429 ERR-SYS-02 kèm Retry-After. Redis lỗi → cho qua (ghi cảnh báo), không chặn người dùng.
import type { Request, RequestHandler } from 'express';
import { sysErrors } from '../http/sys.errors';
import { redis } from './client';

export interface RateLimitRule {
  /** Tiền tố key, vd. 'rl:api:ip' */
  prefix: string;
  limit: number;
  windowSeconds: number;
  /** Mặc định theo địa chỉ mạng (trust proxy ⇒ lấy từ X-Forwarded-For) */
  keyOf?: (req: Request) => string;
}

/** Tăng bộ đếm; trả số giây phải chờ nếu vượt ngưỡng, 0 nếu còn được phép */
export async function hit(key: string, limit: number, windowSeconds: number): Promise<number> {
  try {
    const count = await redis.incr(key);
    if (count === 1) await redis.expire(key, windowSeconds);
    if (count <= limit) return 0;
    const ttl = await redis.ttl(key);
    return ttl > 0 ? ttl : windowSeconds;
  } catch {
    return 0;
  }
}

export function rateLimit(rule: RateLimitRule): RequestHandler {
  return async (req, _res, next) => {
    const id = rule.keyOf ? rule.keyOf(req) : (req.ip ?? 'unknown');
    const wait = await hit(`${rule.prefix}:${id}`, rule.limit, rule.windowSeconds);
    if (wait === 0) return next();
    next(
      sysErrors.create('ERR-SYS-02', {
        params: { n: Math.ceil(wait / 60) },
        details: { retryAfterSeconds: wait },
      }),
    );
  };
}
