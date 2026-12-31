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
    // Một MULTI: INCR và EXPIRE NX luôn đi cùng nhau, nên khóa không bao giờ mất TTL.
    const res = await redis.multi().incr(key).expire(key, windowSeconds, 'NX').ttl(key).exec();
    if (!res || res.some(([e]) => e))
      throw res?.find(([e]) => e)?.[0] ?? new Error('MULTI aborted');
    const count = Number(res[0]?.[1]);
    const ttl = Number(res[2]?.[1]);
    if (count <= limit) return 0;
    return ttl > 0 ? ttl : windowSeconds;
  } catch {
    // Redis lỗi → cho qua; client.ts đã ghi cảnh báo một lần, không log mỗi request
    return 0;
  }
}

export function rateLimit(rule: RateLimitRule, maxWaitMs?: number): RequestHandler {
  return async (req, _res, next) => {
    const id = rule.keyOf ? rule.keyOf(req) : (req.ip ?? 'unknown');
    const lookup = hit(`${rule.prefix}:${id}`, rule.limit, rule.windowSeconds);
    let timer: NodeJS.Timeout | undefined;
    const wait = await (maxWaitMs === undefined
      ? lookup
      : Promise.race([
          lookup,
          new Promise<0>((resolve) => {
            timer = setTimeout(() => resolve(0), maxWaitMs);
          }),
        ]).finally(() => clearTimeout(timer)));
    if (wait === 0) return next();
    next(
      sysErrors.create('ERR-SYS-02', {
        params: { n: Math.ceil(wait / 60) },
        details: { retryAfterSeconds: wait },
      }),
    );
  };
}
