// Đọc và kiểm tra biến môi trường một lần khi khởi động (design §2). Sai → dừng tiến trình.
import { z } from 'zod';

const bool = z
  .enum(['true', 'false'])
  .default('false')
  .transform((v) => v === 'true');

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  PORT: z.coerce.number().int().positive().default(3000),
  DATABASE_URL: z.string().min(1),
  REDIS_URL: z.string().min(1),
  PUBLIC_BASE_URL: z.url(),
  WEB_ORIGIN: z.string().default('http://localhost:5173'),
  JWT_ACCESS_SECRET: z.string().min(32, 'JWT_ACCESS_SECRET cần ít nhất 32 ký tự'),
  UPLOAD_DIR: z.string().default('./uploads'),
  VILLAGE_CENTER_LAT: z.coerce.number().default(21.0346),
  VILLAGE_CENTER_LNG: z.coerce.number().default(105.6054),
  VILLAGE_RADIUS_KM: z.coerce.number().positive().default(5),
  MAP_TILE_URL: z.string().default('https://tile.openstreetmap.org/{z}/{x}/{y}.png'),
  COOKIE_SECURE: bool,
  EMAIL_ENABLED: bool,
  /** Số proxy tin cậy trước api; 0 = không tin X-Forwarded-For */
  TRUST_PROXY: z.coerce.number().int().min(0).max(5).default(0),
  /** Số request / phút / IP cho toàn bộ /api/v1 (design §9.3); test nâng lên để chạy song song */
  API_RATE_LIMIT_PER_MIN: z.coerce.number().int().positive().default(600),
});

export type Env = z.infer<typeof schema>;

function load(): Env {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    const lines = parsed.error.issues.map((i) => `  - ${i.path.join('.')}: ${i.message}`);
    throw new Error(`Biến môi trường không hợp lệ:\n${lines.join('\n')}`);
  }
  return parsed.data;
}

export const env: Env = load();
