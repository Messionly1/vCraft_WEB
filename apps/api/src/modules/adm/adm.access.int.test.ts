// Quyền xem ảnh hồ sơ xét duyệt qua GET /media/{id}/{variant} (FR-MEDIA-08, BRULE-06, design §7.5):
// chủ hồ sơ và Admin xem được; Artisan khác, Buyer, khách nhận ERR-MEDIA-06.
import { randomInt, randomUUID } from 'node:crypto';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { describeDb, loginAs } from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

const app = createApp();

describeDb('ADM profile image access', () => {
  let ownerToken: string;
  let workshopUrl: string;
  let certificateUrl: string;

  beforeAll(async () => {
    await connectRedis();
    const jpeg = await sharp({
      create: { width: 32, height: 24, channels: 3, background: { r: 180, g: 120, b: 60 } },
    })
      .jpeg()
      .toBuffer();
    const res = await request(app)
      .post('/api/v1/auth/register/artisan')
      .field('email', `artisan-${randomUUID()}@example.test`)
      .field('password', 'quatGiay2026')
      .field('ownerName', 'Nguyễn Văn Quạt')
      .field('nationalId', String(randomInt(100_000_000_000, 1_000_000_000_000)))
      .field('phone', '0912345678')
      .field('workshopAddress', 'Xóm 3, làng Chàng Sơn, Thạch Thất')
      .attach('workshopImages', jpeg, 'xuong.jpg')
      .attach('certificateImages', jpeg, 'giay.jpg')
      .expect(201);
    ownerToken = res.body.accessToken;
    const own = await request(app)
      .get('/api/v1/me/artisan-profile')
      .auth(ownerToken, { type: 'bearer' })
      .expect(200);
    workshopUrl = own.body.workshopImages[0].urls.thumb;
    certificateUrl = own.body.certificateImages[0].urls.medium;
  });

  afterAll(async () => {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  });

  const urls = () => [workshopUrl, certificateUrl];

  it('serves both image kinds to the profile owner and to an Admin, never from a shared cache', async () => {
    const admin = await loginAs('ADMIN');
    for (const url of urls()) {
      for (const token of [ownerToken, admin.token]) {
        const res = await request(app).get(url).auth(token, { type: 'bearer' }).expect(200);
        expect(res.headers['content-type']).toMatch(/^image\//);
        expect(res.headers['cache-control']).not.toMatch(/public/);
      }
    }
  });

  it.each(['ARTISAN', 'ARTISAN_UNAPPROVED', 'BUYER'] as const)(
    'rejects a %s who does not own the profile with ERR-MEDIA-06',
    async (role) => {
      const other = await loginAs(role);
      for (const url of urls()) {
        const res = await request(app).get(url).auth(other.token, { type: 'bearer' });
        expect(res.status).toBe(403);
        expect(res.body.code).toBe('ERR-MEDIA-06');
      }
    },
  );

  it('rejects a guest with ERR-MEDIA-06', async () => {
    for (const url of urls()) {
      const res = await request(app).get(url);
      expect(res.status).toBe(403);
      expect(res.body.code).toBe('ERR-MEDIA-06');
    }
  });
});
