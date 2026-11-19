// Claim JWT sai dạng phải trả 401 ERR-AUTH-01 trước khi chạm DB (review PR #2), để web thử refresh.
import express from 'express';
import jwt from 'jsonwebtoken';
import request from 'supertest';
import { afterAll, describe, expect, it } from 'vitest';
import { env } from '../../config/env';
import { prisma } from '../db/prisma';
import { errorHandler } from '../http/errorHandler';
import { redis } from '../redis/client';
import { authenticate } from './authenticate';

const app = express();
app.get('/private', authenticate('getMe'), (_req, res) => {
  res.json({ ok: true });
});
app.use(errorHandler);

afterAll(async () => {
  await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
});

const sign = (payload: object) => jwt.sign(payload, env.JWT_ACCESS_SECRET, { algorithm: 'HS256' });

describe('authenticate', () => {
  it.each([
    ['thiếu sid', { sub: '3f2b8c1e-4d5a-4e6f-8a9b-0c1d2e3f4a5b', role: 'BUYER' }],
    [
      'sid không phải UUID',
      { sub: '3f2b8c1e-4d5a-4e6f-8a9b-0c1d2e3f4a5b', sid: 'x', role: 'BUYER' },
    ],
    [
      'role lạ',
      {
        sub: '3f2b8c1e-4d5a-4e6f-8a9b-0c1d2e3f4a5b',
        sid: '3f2b8c1e-4d5a-4e6f-8a9b-0c1d2e3f4a5c',
        role: 'ROOT',
      },
    ],
  ])('%s → 401 ERR-AUTH-01', async (_name, payload) => {
    const res = await request(app)
      .get('/private')
      .set('Authorization', `Bearer ${sign(payload)}`);
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('ERR-AUTH-01');
  });
});
