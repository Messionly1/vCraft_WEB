import { randomInt } from 'node:crypto';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import { createArtisan, describeDb, loginAs } from '../../../test';
import { prisma } from '../../shared/db/prisma';
import { errorHandler } from '../../shared/http/errorHandler';
import { connectRedis, redis } from '../../shared/redis/client';
import { authRouter } from '../auth/auth.routes';
import { admRouter } from './adm.routes';

const app = express();
app.use(express.json());
app.use('/api/v1', authRouter, admRouter);
app.use(errorHandler);

const path = '/api/v1/me/artisan-profile';

// Hồ sơ cần ngày nộp cố định và lịch sử xét duyệt riêng cho từng trạng thái.
async function signInWithProfile(status: 'PENDING' | 'REJECTED') {
  const { user, auth } = await loginAs('ARTISAN_UNAPPROVED');
  const fields = {
    ownerName: 'Test Artisan',
    nationalId: String(randomInt(1e12)).padStart(12, '0'),
    phone: '0123456789',
    workshopAddress: 'Test workshop address',
    submittedAt: new Date('2026-01-01T10:00:00Z'),
  };
  const review =
    status === 'REJECTED'
      ? {
          rejectReason: 'A clearer workshop photo is required.',
          reviewedAt: new Date('2026-01-02T10:00:00Z'),
        }
      : null;
  const { id } = await prisma.artisanProfile.update({
    where: { userId: user.id },
    data: {
      ...fields,
      ...review,
      status,
      activeNationalId: status === 'PENDING' ? fields.nationalId : null,
      submissions: {
        create: {
          ...fields,
          submissionNo: 1,
          decision: status,
          reason: review?.rejectReason,
          decidedAt: review?.reviewedAt,
        },
      },
    },
  });
  return { auth, id, fields, review };
}

describeDb('getMyArtisanProfile', () => {
  beforeAll(connectRedis);
  afterAll(async () => {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  });

  it.each(['PENDING', 'REJECTED'] as const)(
    "returns the authenticated artisan's %s profile with the national ID masked",
    async (status) => {
      const other = await createArtisan({ profileStatus: 'PENDING' });
      const { auth, id, fields, review } = await signInWithProfile(status);
      const res = await auth(request(app).get(path).query({ userId: other.id })).expect(200);

      expect(res.body).toEqual({
        id,
        status,
        submittedAt: fields.submittedAt.toISOString(),
        submissionCount: 1,
        ownerName: fields.ownerName,
        nationalIdMasked: '********' + fields.nationalId.slice(-4),
        phone: fields.phone,
        workshopAddress: fields.workshopAddress,
        workshopImages: [],
        certificateImages: [],
        ...(review && {
          rejectReason: review.rejectReason,
          reviewedAt: review.reviewedAt.toISOString(),
        }),
      });
    },
  );

  it('denies a buyer access', async () => {
    const buyer = await loginAs('BUYER');
    const res = await buyer.auth(request(app).get(path)).expect(403);
    expect(res.body.code).toBe('ERR-AUTH-03');
  });

  it('requires an access token', async () => {
    const res = await request(app).get(path).expect(401);
    expect(res.body.code).toBe('ERR-AUTH-01');
  });
});
