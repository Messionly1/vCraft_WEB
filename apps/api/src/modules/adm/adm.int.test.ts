import { randomInt, randomUUID } from 'node:crypto';
import bcrypt from 'bcrypt';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { Prisma, type AccountStatus, type ArtisanProfileStatus, type Role } from '@prisma/client';
import type { Schema } from '../../contract';
import { prisma } from '../../shared/db/prisma';
import { errorHandler } from '../../shared/http/errorHandler';
import { connectRedis, redis } from '../../shared/redis/client';
import { authRouter } from '../auth/auth.routes';
import { admRouter } from './adm.routes';

const app = express();
app.use(express.json());
app.use('/api/v1', authRouter, admRouter);
app.use(errorHandler);

const path = '/api/v1/admin/artisan-profiles';
const reason = 'Workshop address is wrong';
const password = randomUUID();
const users: string[] = [];
let passwordHash: string;
let databaseAvailable = false;
let admin: Awaited<ReturnType<typeof signIn>>;
let otherAdmin: typeof admin;
let buyer: typeof admin;
let artisan: typeof admin;
let idPrefix = randomInt(10000000, 90000000);

async function account(
  role: Role,
  status: AccountStatus = 'ACTIVE',
  email = randomUUID() + '@example.test',
) {
  const user = await prisma.user.create({
    data: { email, role, status, passwordHash, displayName: role + ' ' + randomUUID() },
  });
  users.push(user.id);
  return user;
}

async function signIn(role: Role) {
  const user = await account(role);
  const login = await request(app)
    .post('/api/v1/auth/login')
    .send({ email: user.email, password })
    .expect(200);
  return { id: user.id, name: user.displayName, token: login.body.accessToken as string };
}

async function seedProfile(
  options: {
    status?: ArtisanProfileStatus;
    accountStatus?: AccountStatus;
    submittedAt?: Date;
    ownerName?: string;
    email?: string;
  } = {},
) {
  const owner = await account('ARTISAN', options.accountStatus, options.email);
  const fields = {
    ownerName: options.ownerName ?? 'Test artisan',
    nationalId: String(idPrefix++) + '1234',
    phone: '0123456789',
    workshopAddress: 'Test workshop address',
    submittedAt: options.submittedAt ?? new Date(),
  };
  return prisma.artisanProfile.create({
    data: {
      ...fields,
      userId: owner.id,
      status: options.status,
      activeNationalId: options.status === 'REJECTED' ? null : fields.nationalId,
      submissions: { create: { ...fields, submissionNo: 1, decision: options.status } },
    },
    include: { submissions: true },
  });
}

const list = (query: Record<string, string | number> = {}) =>
  request(app).get(path).auth(admin.token, { type: 'bearer' }).query(query);
const detail = (id: string, token = admin.token) =>
  request(app)
    .get(path + '/' + id)
    .auth(token, { type: 'bearer' });
const approve = (id: string, token = admin.token) =>
  request(app)
    .post(path + '/' + id + '/approve')
    .auth(token, { type: 'bearer' });
const reject = (id: string, value: unknown = reason, token = otherAdmin.token) =>
  request(app)
    .post(path + '/' + id + '/reject')
    .auth(token, { type: 'bearer' })
    .send({ reason: value });
const ids = (response: request.Response) =>
  (response.body.items as Schema<'ArtisanProfileListItem'>[]).map((item) => item.id);

async function effects(profile: Awaited<ReturnType<typeof seedProfile>>) {
  const [row, submissions, audits, notifications, showrooms] = await Promise.all([
    prisma.artisanProfile.findUniqueOrThrow({ where: { id: profile.id } }),
    prisma.artisanProfileSubmission.findMany({
      where: { profileId: profile.id },
      orderBy: { submissionNo: 'desc' },
    }),
    prisma.auditLog.findMany({ where: { targetId: profile.id } }),
    prisma.notification.findMany({ where: { recipientId: profile.userId } }),
    prisma.showroom.findMany({ where: { ownerId: profile.userId } }),
  ]);
  return { row, submissions, audits, notifications, showrooms };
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
  passwordHash = await bcrypt.hash(password, 4);
  await connectRedis();
  [admin, otherAdmin, buyer, artisan] = await Promise.all([
    signIn('ADMIN'),
    signIn('ADMIN'),
    signIn('BUYER'),
    signIn('ARTISAN'),
  ]);
});
beforeEach(({ skip }) => {
  if (!databaseAvailable) skip();
});
afterAll(async () => {
  try {
    if (!databaseAvailable) return;
    const owned = { in: users };
    const sessions = await prisma.session.findMany({
      where: { userId: owned },
      select: { id: true },
    });
    await prisma.$transaction([
      prisma.mediaAsset.deleteMany({ where: { uploaderId: owned } }),
      prisma.showroom.deleteMany({ where: { ownerId: owned } }),
      prisma.session.deleteMany({ where: { userId: owned } }),
      // The immutable audit log restricts deletion of its actors.
      prisma.user.deleteMany({ where: { id: owned, auditLogs: { none: {} } } }),
    ]);
    if (users.length && redis.status === 'ready') {
      await redis.del(
        ...users.map((id) => 'auth:user:' + id),
        ...sessions.map(({ id }) => 'auth:session:' + id),
      );
    }
  } finally {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  }
});

describe('listArtisanProfiles', () => {
  it('orders the pending queue, masks identifiers and searches either owner name or email', async () => {
    const group = randomUUID();
    const longEmail = group + '@' + 'a'.repeat(62) + '.example.test';
    const profiles = await Promise.all(
      ([3, 1, 2, 5, 4] as const).map((day) =>
        seedProfile({
          ownerName: group + ' Owner ' + day,
          status: day <= 3 ? 'PENDING' : 'APPROVED',
          submittedAt: new Date(Date.UTC(1900, 0, day)),
          email: day === 2 ? longEmail : undefined,
        }),
      ),
    );
    const [third, first, second, fifth, fourth] = profiles.map(({ id }) => id);
    const pending = await list({ q: ' ' + group.toUpperCase() + ' ' }).expect(200);
    expect(ids(pending)).toEqual([first, second, third]);
    expect(pending.body.meta).toEqual({ page: 1, pageSize: 20, total: 3 });
    for (const item of pending.body.items) {
      expect(item.nationalIdMasked).toBe('********1234');
      expect(item).not.toHaveProperty('nationalId');
    }
    const unfiltered = await list().expect(200);
    const seededIds = new Set(profiles.map(({ id }) => id));
    expect(ids(unfiltered).filter((id) => seededIds.has(id))).toEqual([first, second, third]);
    expect(ids(await list({ status: 'ALL', q: group }).expect(200))).toEqual([
      fifth,
      fourth,
      third,
      second,
      first,
    ]);
    expect(ids(await list({ status: 'APPROVED', q: group }).expect(200))).toEqual([fifth, fourth]);
    expect(
      ids(await list({ q: longEmail.slice(0, 100).toUpperCase() + 'discard' }).expect(200)),
    ).toEqual([second]);
    const fallback = await list({ status: 'bad', q: group, page: -1 }).expect(200);
    expect(fallback.body).toEqual(pending.body);
    // Other files may add profiles concurrently: compare only this test's fixtures.
    const blank = ids(await list({ q: '   ' }).expect(200)).filter((id) => seededIds.has(id));
    expect(blank).toEqual([first, second, third]);
    const nextPage = await list({ q: group, page: 2 }).expect(200);
    expect(nextPage.body).toEqual({ items: [], meta: { page: 2, pageSize: 20, total: 3 } });
  });
});

describe('getArtisanProfile', () => {
  it('returns the full id, ordered submission history and large images from the current submission', async () => {
    const profile = await seedProfile();
    const { nationalId, phone, ownerName, workshopAddress } = profile;
    const first = profile.submissions[0]!;
    const decidedAt = new Date(first.submittedAt.getTime() + 1000);
    const submittedAt = new Date(decidedAt.getTime() + 1000);
    await prisma.artisanProfileSubmission.update({
      where: { id: first.id },
      data: { decision: 'REJECTED', reason, decidedAt, decidedById: otherAdmin.id },
    });
    const updated = await prisma.artisanProfile.update({
      where: { id: profile.id },
      data: {
        submissionCount: 2,
        submittedAt,
        submissions: {
          create: {
            submissionNo: 2,
            submittedAt,
            ownerName,
            nationalId,
            phone,
            workshopAddress,
          },
        },
      },
      include: { submissions: { orderBy: { submissionNo: 'desc' } } },
    });
    const currentId = updated.submissions[0]!.id;
    async function image(ownerType: 'PROFILE_WORKSHOP' | 'PROFILE_CERTIFICATE', ownerId: string) {
      return prisma.mediaAsset.create({
        data: {
          uploaderId: profile.userId,
          context: 'PROFILE',
          visibility: 'PRIVATE',
          sizeBytes: 100,
          originalName: 'test.webp',
          mimeType: 'image/webp',
          storageKey: randomUUID(),
          attachedAt: new Date(),
          attachments: { create: { ownerType, ownerId } },
        },
      });
    }
    const [workshop, certificate] = await Promise.all([
      image('PROFILE_WORKSHOP', currentId),
      image('PROFILE_CERTIFICATE', currentId),
      image('PROFILE_WORKSHOP', first.id),
    ]);
    const res = await detail(profile.id).expect(200);
    const imageRef = (id: string) => ({
      id,
      isPrivate: true,
      urls: { large: '/api/v1/media/' + id + '/large' },
    });
    expect(res.body).toMatchObject({
      id: profile.id,
      nationalId,
      accountStatus: 'ACTIVE',
      submissionCount: 2,
      workshopImages: [imageRef(workshop.id)],
      certificateImages: [imageRef(certificate.id)],
    });
    expect(res.body.submissions).toEqual([
      { submissionNo: 2, decision: 'PENDING', submittedAt: submittedAt.toISOString() },
      {
        submissionNo: 1,
        decision: 'REJECTED',
        submittedAt: first.submittedAt.toISOString(),
        decidedByName: otherAdmin.name,
        decidedAt: decidedAt.toISOString(),
        reason,
      },
    ]);
    await approve(profile.id).expect(200);
    const history = (await detail(profile.id).expect(200)).body.submissions;
    expect(history[0]).toMatchObject({
      submissionNo: 2,
      decision: 'APPROVED',
      decidedByName: admin.name,
    });
    expect(history[1]).toEqual(res.body.submissions[1]);
  });

  it('denies guests, buyers and artisans access before disclosing a profile', async () => {
    const profile = await seedProfile();
    expect(
      (
        await request(app)
          .get(path + '/' + profile.id)
          .expect(401)
      ).text,
    ).not.toContain(profile.nationalId);
    for (const { token } of [buyer, artisan]) {
      const responses = await Promise.all([
        request(app).get(path).auth(token, { type: 'bearer' }),
        detail(profile.id, token),
        approve(profile.id, token),
        reject(profile.id, '', token),
      ]);
      for (const res of responses) {
        expect(res.status).toBe(403);
        expect(res.body.code).toBe('ERR-AUTH-03');
        expect(res.text).not.toContain(profile.nationalId);
      }
    }
  });

  it.each([randomUUID(), 'malformed-id'])(
    'returns 404 for %s on every profile route',
    async (id) => {
      for (const res of await Promise.all([detail(id), approve(id), reject(id)])) {
        expect(res.status).toBe(404);
        expect(res.body.code).toBe('ERR-SYS-01');
      }
    },
  );
});

describe('approveArtisanProfile and rejectArtisanProfile', () => {
  it.each(['APPROVED', 'REJECTED'] as const)(
    'commits every effect of %s and evicts the owner snapshot',
    async (status) => {
      const profile = await seedProfile();
      const owner = await prisma.user.findUniqueOrThrow({ where: { id: profile.userId } });
      const login = await request(app)
        .post('/api/v1/auth/login')
        .send({ email: owner.email, password })
        .expect(200);
      const me = () =>
        request(app).get('/api/v1/auth/me').auth(login.body.accessToken, { type: 'bearer' });
      expect((await me().expect(200)).body.artisanProfileStatus).toBe('PENDING');
      const key = 'auth:user:' + profile.userId;
      const redisAvailable = redis.status === 'ready';
      if (redisAvailable) expect(await redis.exists(key)).toBe(1);

      const approved = status === 'APPROVED';
      const actorId = approved ? admin.id : otherAdmin.id;
      const response = await (
        approved ? approve(profile.id) : reject(profile.id, '  ' + reason + '  ')
      ).expect(200);
      expect(response.body).toEqual({
        id: profile.id,
        userId: owner.id,
        ownerName: profile.ownerName,
        email: owner.email,
        nationalIdMasked: '********1234',
        workshopAddress: profile.workshopAddress,
        submittedAt: profile.submittedAt.toISOString(),
        submissionCount: 1,
        status,
        accountStatus: 'ACTIVE',
      });
      expect(response.text).not.toContain(profile.nationalId);
      if (redisAvailable) expect(await redis.exists(key)).toBe(0);
      expect((await me().expect(200)).body.artisanProfileStatus).toBe(status);
      if (approved) {
        const stale = await reject(profile.id).expect(409);
        expect(stale.body.code).toBe('ERR-ADM-07');
      }

      const { row, submissions, audits, notifications, showrooms } = await effects(profile);
      expect(row).toMatchObject({
        status,
        version: profile.version + 1,
        reviewedById: actorId,
        reviewedAt: expect.any(Date),
        rejectReason: approved ? null : reason,
        activeNationalId: approved ? profile.nationalId : null,
      });
      expect(submissions).toMatchObject([
        {
          decision: status,
          decidedById: actorId,
          decidedAt: row.reviewedAt,
          reason: row.rejectReason,
        },
      ]);
      expect(audits).toMatchObject([
        {
          actorId,
          action: approved ? 'PROFILE_APPROVE' : 'PROFILE_REJECT',
          targetType: 'ARTISAN_PROFILE',
          targetId: profile.id,
          targetLabel: profile.ownerName,
          reason: row.rejectReason,
          createdAt: expect.any(Date),
        },
      ]);
      if (approved) {
        expect(showrooms).toMatchObject([
          {
            status: 'DRAFT',
            name: profile.ownerName,
            contactPhone: profile.phone,
            address: profile.workshopAddress,
          },
        ]);
      } else {
        expect(showrooms).toHaveLength(0);
      }
      expect(notifications).toMatchObject([
        {
          type: approved ? 'NTF_16' : 'NTF_17',
          recipientId: owner.id,
          targetType: approved ? 'SHOWROOM' : 'ARTISAN_PROFILE',
          targetId: approved ? showrooms[0]!.id : profile.id,
          summary: approved
            ? 'Hồ sơ của bạn đã được duyệt. Hãy bắt đầu dựng showroom'
            : 'Hồ sơ của bạn chưa được duyệt. Lý do: ' + reason,
        },
      ]);
    },
  );

  it.each(['', ' 123456789 ', 'a'.repeat(501), null])(
    'rejects an invalid reason before changing a profile',
    async (invalid) => {
      const profile = await seedProfile();
      const res = await reject(profile.id, invalid).expect(400);
      expect(res.body).toMatchObject({
        code: 'ERR-ADM-06',
        details: { fields: [{ field: 'reason' }] },
      });
      const unchanged = await effects(profile);
      expect(unchanged).toMatchObject({
        row: {
          status: 'PENDING',
          version: profile.version,
          reviewedAt: null,
          activeNationalId: profile.nationalId,
        },
        submissions: [{ decision: 'PENDING', decidedAt: null, reason: null }],
        audits: [],
        notifications: [],
        showrooms: [],
      });
      expect((await reject(randomUUID(), invalid).expect(400)).body.code).toBe('ERR-ADM-06');
    },
  );

  it('retains a 500-character reason and limits the notification to 200 characters', async () => {
    const profile = await seedProfile();
    const longReason = 'a'.repeat(500);
    await reject(profile.id, longReason).expect(200);
    const state = await effects(profile);
    expect(state.row.rejectReason).toBe(longReason);
    expect(state.notifications[0]?.summary).toBe(
      ('Hồ sơ của bạn chưa được duyệt. Lý do: ' + longReason).slice(0, 200),
    );
  });

  it('refuses either decision for a locked owner without recording side effects', async () => {
    const profile = await seedProfile({ accountStatus: 'LOCKED' });
    const before = await effects(profile);
    for (const response of await Promise.all([approve(profile.id), reject(profile.id)])) {
      expect(response.status).toBe(409);
      expect(response.body.code).toBe('ERR-ADM-12');
    }
    expect(await effects(profile)).toEqual(before);
  });

  it.each(Array.from({ length: 20 }, (_, i) => i + 1))(
    'commits exactly one racing decision (run %i)',
    async () => {
      const profile = await seedProfile();
      const [approval, rejection] = await Promise.all([approve(profile.id), reject(profile.id)]);
      expect([approval.status, rejection.status].sort()).toEqual([200, 409]);
      const approved = approval.status === 200;
      const [winner, loser] = approved ? [approval, rejection] : [rejection, approval];
      const status = approved ? 'APPROVED' : 'REJECTED';
      const actorId = approved ? admin.id : otherAdmin.id;
      expect(winner.body.status).toBe(status);
      expect(loser.body.code).toBe('ERR-ADM-07');
      const state = await effects(profile);
      expect(state.row).toMatchObject({
        status,
        version: profile.version + 1,
        reviewedById: actorId,
      });
      expect(state.submissions).toMatchObject([{ decision: status, decidedById: actorId }]);
      expect(state.audits).toMatchObject([
        { action: approved ? 'PROFILE_APPROVE' : 'PROFILE_REJECT', actorId },
      ]);
      expect(state.notifications).toMatchObject([{ type: approved ? 'NTF_16' : 'NTF_17' }]);
      expect(state.showrooms).toHaveLength(approved ? 1 : 0);
    },
  );
});
