// Job định kỳ bằng setInterval + khóa Redis để chỉ một bản api chạy (ADR-04, design §6). Phụ trách: Thắng.
// Thêm job: viết hàm trong jobs/<tên>.ts rồi khai báo ở JOBS. TTL khóa = 80% chu kỳ (design §9.1).
import { redis } from '../shared/redis/client';
import { cleanupMedia } from './cleanupMedia';
import { cleanupSessions } from './cleanupSessions';
import { expireQuoteRequests } from './expireQuoteRequests';

interface Job {
  name: string;
  everyMs: number;
  run: () => Promise<void>;
}

const MIN = 60_000;

export const JOBS: Job[] = [
  { name: 'expire-rfq', everyMs: 5 * MIN, run: expireQuoteRequests }, // Huy, FR-RFQ-11
  { name: 'cleanup-media', everyMs: 60 * MIN, run: cleanupMedia }, // Trí
  { name: 'cleanup-sessions', everyMs: 60 * MIN, run: cleanupSessions }, // Thắng
];

const timers: NodeJS.Timeout[] = [];

/** Chạy job một lần nếu lấy được khóa `lock:job:{name}`. Redis lỗi → vẫn chạy (chỉ có một bản api khi demo). */
export async function runJobOnce(job: Job): Promise<void> {
  let locked: boolean;
  try {
    const ok = await redis.set(
      `lock:job:${job.name}`,
      '1',
      'EX',
      Math.max(1, Math.floor((job.everyMs * 0.8) / 1000)),
      'NX',
    );
    locked = ok === 'OK';
  } catch {
    locked = true; // Redis lỗi: vẫn chạy
  }
  if (!locked) return;
  try {
    await job.run();
  } catch (err) {
    console.error(`[job:${job.name}]`, err);
  }
}

export function startScheduler(): void {
  if (process.env.NODE_ENV === 'test') return;
  for (const job of JOBS) timers.push(setInterval(() => void runJobOnce(job), job.everyMs));
}

export function stopScheduler(): void {
  timers.splice(0).forEach(clearInterval);
}
