import { randomInt, randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import bcrypt from 'bcrypt';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma } from '../../shared/db/prisma';
import { errorHandler } from '../../shared/http/errorHandler';
import { connectRedis, redis } from '../../shared/redis/client';
import { revokeSessions } from '../auth';
import { authRouter } from '../auth/auth.routes';
import { admRouter } from './adm.routes';

const app = express();
app.use(express.json());
app.use('/api/v1', authRouter, admRouter);
app.use(errorHandler);

const path = '/api/v1/me/artisan-profile';
const password = 'testArtisan2026';
const userIds: string[] = [];
let passwordHash: string;
let databaseAvailable = false;

async function createUser(
  role: 'ARTISAN' | 'BUYER',
  artisanProfile?: Prisma.UserCreateInput['artisanProfile'],
) {
  const user = await prisma.user.create({
    data: {
      role,
      email: `adm-${randomUUID()}@example.test`,
      passwordHash,
      displayName: 'Test User',
      artisanProfile,
    },
  });
  userIds.push(user.id);
  return user;
}

async function createArtisan(status: 'PENDING' | 'REJECTED') {
  const id = randomUUID();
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
  const user = await createUser('ARTISAN', {
    create: {
      ...fields,
      ...review,
      id,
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
  return { user, id, fields, review };
}

async function tokenFor(email: string): Promise<string> {
  const res = await request(app).post('/api/v1/auth/login').send({ email, password }).expect(200);
  return res.body.accessToken;
}

beforeAll(async () => {
  try {
    await prisma.$connect();
  } catch (error) {
    if (
      error instanceof Prisma.PrismaClientInitializationError &&
      ['P1001', 'P1002'].includes(error.errorCode ?? '')
    )
      return;
    throw error;
  }
  databaseAvailable = true;
  passwordHash = await bcrypt.hash(password, 10);
  await connectRedis();
});

afterAll(async () => {
  try {
    if (userIds.length) {
      for (const id of userIds) await revokeSessions(id);
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

describe('getMyArtisanProfile', () => {
  beforeEach(({ skip }) => {
    if (!databaseAvailable) skip();
  });

  it.each(['PENDING', 'REJECTED'] as const)(
    "returns the authenticated artisan's %s profile with the national ID masked",
    async (status) => {
      const other = await createArtisan('PENDING');
      const { user, id, fields, review } = await createArtisan(status);
      const res = await request(app)
        .get(path)
        .query({ userId: other.user.id })
        .auth(await tokenFor(user.email), { type: 'bearer' })
        .expect(200);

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
    const buyer = await createUser('BUYER');
    const res = await request(app)
      .get(path)
      .auth(await tokenFor(buyer.email), { type: 'bearer' })
      .expect(403);
    expect(res.body.code).toBe('ERR-AUTH-03');
  });

  it('requires an access token', async () => {
    const res = await request(app).get(path).expect(401);
    expect(res.body.code).toBe('ERR-AUTH-01');
  });
});
