// Kiểm tra khung app không cần DB / Redis chạy: health trả degraded, 404 đúng định dạng lỗi.
import request from 'supertest';
import { afterAll, describe, expect, it, vi } from 'vitest';
import { createApp } from './app';
import { prisma } from './shared/db/prisma';
import { redis } from './shared/redis/client';

const app = createApp();

afterAll(async () => {
  await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
});

describe('app', () => {
  it('bounds Redis rate limiting on health and keeps dependency failures in the 200 body', async () => {
    const multi = redis.multi();
    const exec = vi.spyOn(multi, 'exec').mockImplementation(() => new Promise(() => {}));
    const limiter = vi.spyOn(redis, 'multi').mockReturnValue(multi);
    const db = vi
      .spyOn(prisma, '$queryRaw')
      .mockRejectedValue(new Error('internal database error'));
    const ping = vi.spyOn(redis, 'ping').mockResolvedValue('PONG');
    try {
      const res = await request(app).get('/api/v1/health').timeout(3500);
      expect(res.status).toBe(200);
      expect(res.headers['cache-control']).toBe('no-store');
      expect(res.body).toEqual({ status: 'degraded', db: false, redis: true });
    } finally {
      exec.mockRestore();
      limiter.mockRestore();
      db.mockRestore();
      ping.mockRestore();
    }
  });

  it('GET /api/v1/health trả status ok | degraded', async () => {
    const res = await request(app).get('/api/v1/health');
    expect(res.status).toBe(200);
    expect(['ok', 'degraded']).toContain(res.body.status);
    expect(typeof res.body.db).toBe('boolean');
  });

  it('đường dẫn không tồn tại → 404 ERR-SYS-01 theo schema Error', async () => {
    const res = await request(app).get('/api/v1/khong-ton-tai');
    expect(res.status).toBe(404);
    expect(res.body).toMatchObject({ code: 'ERR-SYS-01' });
    expect(res.body.message).toMatch(/Không tìm thấy/);
    expect(res.headers['cache-control']).toBe('private, no-store');
  });

  it('JSON hỏng → 400, không lộ stack trace', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json')
      .send('{"a":');
    expect(res.status).toBe(400);
    expect(JSON.stringify(res.body)).not.toMatch(/at .*\.ts/);
  });

  it('charset không hỗ trợ (body-parser 415) → 400, không thành 500', async () => {
    const res = await request(app)
      .post('/api/v1/health')
      .set('Content-Type', 'application/json; charset=koi8-r')
      .send('{}');
    expect(res.status).toBe(400);
    expect(res.body.code).toBe('ERR-SYS-03');
  });
});
