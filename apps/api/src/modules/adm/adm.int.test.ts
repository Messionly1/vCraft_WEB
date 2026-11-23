import { randomInt, randomUUID } from 'node:crypto';
import express from 'express';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import type { AccountStatus, ArtisanProfileStatus } from '@prisma/client';
import { createArtisan, describeDb, loginAs, resetDb } from '../../../test';
import type { Schema } from '../../contract';
import { prisma } from '../../shared/db/prisma';
import { errorHandler } from '../../shared/http/errorHandler';
import { connectRedis, redis } from '../../shared/redis/client';
import { addDays, vnDate, vnStartOfDay } from '../../shared/time/vn';
import { passwordPolicy } from '../auth';
import { authRouter } from '../auth/auth.routes';
import { admRouter } from './adm.routes';

const app = express();
app.use(express.json());
app.use('/api/v1', authRouter, admRouter);
app.use(errorHandler);

const path = '/api/v1/admin/artisan-profiles';
const reason = 'Workshop address is wrong';
let admin: Awaited<ReturnType<typeof loginAs>>;
let otherAdmin: typeof admin;
let idPrefix = randomInt(10000000, 90000000);

// Factory tạo hồ sơ cơ bản. Hàng chờ cần CCCD có đuôi cố định và lịch sử nộp hồ sơ.
async function seedProfile(
  options: {
    status?: ArtisanProfileStatus;
    accountStatus?: AccountStatus;
    submittedAt?: Date;
    ownerName?: string;
    email?: string;
  } = {},
  ownerId?: string,
) {
  ownerId ??= (
    await createArtisan({
      status: options.accountStatus ?? 'ACTIVE',
      ...(options.email && { email: options.email }),
      profileStatus: options.status ?? 'PENDING',
      withShowroom: false,
    })
  ).id;
  const fields = {
    ownerName: options.ownerName ?? 'Test artisan',
    nationalId: String(idPrefix++) + '1234',
    phone: '0123456789',
    workshopAddress: 'Test workshop address',
    submittedAt: options.submittedAt ?? new Date(),
  };
  return prisma.artisanProfile.update({
    where: { userId: ownerId },
    data: {
      ...fields,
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

describeDb('ADM profile moderation', () => {
  beforeAll(connectRedis);
  beforeEach(async () => {
    await resetDb();
    [admin, otherAdmin] = await Promise.all([loginAs('ADMIN'), loginAs('ADMIN')]);
  });
  afterAll(async () => {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  });

  const createPath = '/api/v1/admin/artisans';
  const resubmitPath = '/api/v1/me/artisan-profile/resubmit';
  const auditPath = '/api/v1/admin/audit-logs';
  const form = (mediaId: string = randomUUID()) => ({
    ownerName: '  Workshop Owner  ',
    nationalId: String(idPrefix++) + '1234',
    phone: '0912345678',
    workshopAddress: 'New workshop address',
    workshopImages: [{ mediaId }],
  });
  async function profileImage(uploaderId: string) {
    return prisma.mediaAsset.create({
      data: {
        uploaderId,
        context: 'PROFILE',
        visibility: 'PRIVATE',
        sizeBytes: 100,
        originalName: 'test.webp',
        mimeType: 'image/webp',
        storageKey: randomUUID(),
      },
    });
  }
  const auditList = (query: Record<string, string | number | undefined> = {}) =>
    admin.auth(request(app).get(auditPath)).query(query);

  it('resubmits only the signed-in owner, preserving the reviewed submission and its media', async () => {
    const owner = await loginAs('ARTISAN_UNAPPROVED');
    const stranger = await loginAs('ARTISAN_UNAPPROVED');
    const profile = await seedProfile({}, owner.user.id);
    await reject(profile.id).expect(200);
    const before = (await detail(profile.id).expect(200)).body.submissions[0];
    const image = await profileImage(owner.user.id);
    await prisma.mediaAttachment.create({
      data: {
        ownerType: 'PROFILE_WORKSHOP',
        ownerId: profile.submissions[0]!.id,
        mediaId: image.id,
      },
    });
    const input = { ...form(image.id), userId: owner.user.id, profileId: profile.id };
    const denied = await stranger.auth(request(app).post(resubmitPath)).send(input).expect(409);
    expect(denied.body.code).toBe('ERR-ADM-08');
    const responses = await Promise.all(
      [1, 2].map(() => owner.auth(request(app).post(resubmitPath)).send(input)),
    );
    expect(responses.map(({ status }) => status).sort()).toEqual([200, 409]);
    expect(responses.find(({ status }) => status === 409)?.body.code).toBe('ERR-ADM-08');
    expect(responses.find(({ status }) => status === 200)?.body).toMatchObject({
      id: profile.id,
      status: 'PENDING',
      submissionCount: 2,
      ownerName: input.ownerName.trim(),
      workshopImages: [{ id: image.id }],
    });
    expect((await detail(profile.id).expect(200)).body.submissions).toEqual([
      { submissionNo: 2, decision: 'PENDING', submittedAt: expect.any(String) },
      before,
    ]);
    expect((await list().expect(200)).body.items).toEqual(
      expect.arrayContaining([expect.objectContaining({ id: profile.id, submissionCount: 2 })]),
    );
    expect(await prisma.mediaAttachment.count({ where: { mediaId: image.id } })).toBe(2);
    const notices = await prisma.notification.findMany({
      where: { type: 'NTF_18', targetId: profile.id },
    });
    expect(notices.map((n) => n.recipientId).sort()).toEqual(
      [admin.user.id, otherAdmin.user.id].sort(),
    );
  });

  it('rechecks national IDs and image ownership, rolling back a failed resubmission', async () => {
    const owner = await loginAs('ARTISAN_UNAPPROVED');
    const profile = await seedProfile({}, owner.user.id);
    await reject(profile.id).expect(200);
    const holder = await createArtisan();
    const adminId = '555555555555';
    await prisma.user.update({ where: { id: admin.user.id }, data: { adminNationalId: adminId } });
    const image = await profileImage(admin.user.id);
    const input = form(image.id);
    const send = (patch: object) =>
      owner.auth(request(app).post(resubmitPath)).send({ ...input, ...patch });
    expect(
      (await send({ nationalId: holder.artisanProfile!.nationalId }).expect(409)).body.code,
    ).toBe('ERR-ADM-03');
    expect((await send({ nationalId: adminId }).expect(409)).body.code).toBe('ERR-ADM-04');
    expect((await send({ nationalId: '1234' }).expect(400)).body.code).toBe('ERR-ADM-02');
    expect((await send({ ownerName: '  ' }).expect(400)).body.code).toBe('ERR-ADM-01');
    expect((await send({ workshopImages: [] }).expect(400)).body.code).toBe('ERR-ADM-05');
    expect((await send({}).expect(400)).body.code).toBe('ERR-MEDIA-10');
    expect(await effects(profile)).toMatchObject({
      row: { status: 'REJECTED', submissionCount: 1 },
      submissions: [{ decision: 'REJECTED' }],
    });
    expect(await prisma.notification.count({ where: { type: 'NTF_18' } })).toBe(0);
  });

  it('creates an approved artisan with a draft showroom and a usable one-time initial password', async () => {
    const image = await profileImage(admin.user.id);
    const input = { ...form(image.id), email: 'new-owner@example.test' };
    const send = (body: object) => admin.auth(request(app).post(createPath)).send(body);
    const response = await send(input).expect(201);
    const { user, initialPassword } = response.body as Schema<'AdminCreateArtisanResult'>;
    expect(passwordPolicy.safeParse(initialPassword).success).toBe(true);
    expect(initialPassword).toHaveLength(12);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(user).toMatchObject({
      role: 'ARTISAN',
      artisanProfileStatus: 'APPROVED',
      email: input.email,
    });
    const stored = await prisma.user.findUniqueOrThrow({
      where: { id: user.id },
      include: { artisanProfile: { include: { submissions: true } }, showroom: true },
    });
    expect(stored).toMatchObject({
      mustChangePassword: true,
      showroom: { status: 'DRAFT' },
      artisanProfile: {
        status: 'APPROVED',
        reviewedById: admin.user.id,
        submissions: [{ submissionNo: 1, decision: 'APPROVED', decidedById: admin.user.id }],
      },
    });
    expect((await detail(stored.artisanProfile!.id).expect(200)).body.workshopImages).toMatchObject(
      [{ id: image.id }],
    );
    const logs = await prisma.auditLog.findMany();
    expect(logs).toMatchObject([
      {
        action: 'ARTISAN_CREATE',
        targetType: 'USER',
        actorId: admin.user.id,
        targetId: user.id,
        targetLabel: input.email,
      },
    ]);
    expect(JSON.stringify(logs)).not.toContain(initialPassword);
    expect(JSON.stringify(logs)).not.toContain(input.nationalId);
    const login = await request(app)
      .post('/api/v1/auth/login')
      .send({ email: input.email, password: initialPassword })
      .expect(200);
    expect(login.body.user).toMatchObject({ id: user.id, mustChangePassword: true });
    expect(
      (await send({ ...form(image.id), email: input.email.toUpperCase() }).expect(409)).body.code,
    ).toBe('ERR-AUTH-04');
  });

  it('applies registration validation and national-ID uniqueness before creating an account', async () => {
    const holder = await createArtisan();
    const adminNationalId = '555555555555';
    await prisma.user.update({ where: { id: admin.user.id }, data: { adminNationalId } });
    const image = await profileImage(admin.user.id);
    const input = { ...form(image.id), email: 'validation@example.test' };
    const cases: [object, number, string][] = [
      [{ email: 'invalid' }, 400, 'ERR-ADM-01'],
      [{ workshopAddress: '   short   ' }, 400, 'ERR-ADM-01'],
      [{ nationalId: '1234' }, 400, 'ERR-ADM-02'],
      [{ nationalId: holder.artisanProfile!.nationalId }, 409, 'ERR-ADM-03'],
      [{ nationalId: adminNationalId }, 409, 'ERR-ADM-04'],
      [{ workshopImages: [] }, 400, 'ERR-ADM-05'],
      [{ workshopImages: [{ mediaId: 'invalid' }] }, 400, 'ERR-MEDIA-10'],
    ];
    for (const [patch, status, code] of cases) {
      const response = await admin
        .auth(request(app).post(createPath))
        .send({ ...input, ...patch })
        .expect(status);
      expect(response.body.code).toBe(code);
    }
    expect(await prisma.user.findUnique({ where: { email: input.email } })).toBeNull();
    expect(await prisma.auditLog.count()).toBe(0);
  });

  it('rolls back admin creation when a foreign image cannot be attached', async () => {
    const image = await profileImage(otherAdmin.user.id);
    const email = 'rollback@example.test';
    const response = await admin
      .auth(request(app).post(createPath))
      .send({ ...form(image.id), email })
      .expect(400);
    expect(response.body.code).toBe('ERR-MEDIA-10');
    expect(await prisma.user.findUnique({ where: { email } })).toBeNull();
    expect(await prisma.showroom.count()).toBe(0);
    expect(await prisma.auditLog.count()).toBe(0);
  });

  it.each(['BUYER', 'ARTISAN', 'ARTISAN_UNAPPROVED'] as const)(
    'denies admin operations to %s',
    async (role) => {
      const { auth } = await loginAs(role);
      for (const response of [
        await auth(request(app).post(createPath)).send({}),
        await auth(request(app).get(auditPath)),
      ]) {
        expect(response.status).toBe(403);
        expect(response.body.code).toBe('ERR-AUTH-03');
      }
    },
  );

  it('exposes audit logs only for reads', async () => {
    const id = randomUUID();
    await admin.auth(request(app).post(auditPath)).expect(404);
    await admin.auth(request(app).patch(auditPath + '/' + id)).expect(404);
    await admin.auth(request(app).delete(auditPath + '/' + id)).expect(404);
  });

  it('filters inclusive Vietnam calendar dates and pages audit entries newest first', async () => {
    const today = vnDate();
    const first = addDays(today, -6);
    const startMs = vnStartOfDay(first).getTime();
    const endMs = vnStartOfDay(addDays(today, 1)).getTime();
    const row = (ms: number, offset: number) => ({
      id: randomUUID(),
      actorId: offset === 1 ? otherAdmin.user.id : admin.user.id,
      action: offset === 1 ? ('PROFILE_REJECT' as const) : ('PROFILE_APPROVE' as const),
      targetId: randomUUID(),
      targetType: 'ARTISAN_PROFILE' as const,
      targetLabel: 'Test workshop',
      createdAt: new Date(ms),
    });
    const rows = Array.from({ length: 50 }, (_, i) => row(startMs + i, i));
    const last = row(endMs - 1, 50);
    await prisma.auditLog.createMany({
      data: [row(startMs - 1, -1), ...rows, last, row(endMs, 51)],
    });
    const firstPage = await auditList().expect(200);
    expect(firstPage.body.meta).toEqual({ page: 1, pageSize: 50, total: 51 });
    const logIds = (res: request.Response) =>
      (res.body.items as Schema<'AuditLogItem'>[]).map((item) => item.id);
    expect(logIds(firstPage)).toEqual([
      last.id,
      ...rows
        .slice(1)
        .reverse()
        .map((item) => item.id),
    ]);
    expect(logIds(await auditList({ page: 2 }).expect(200))).toEqual([rows[0]!.id]);
    expect(logIds(await auditList({ from: today }).expect(200))).toEqual([last.id]);
    // Only `to` given: the window is the 7 days ending at `to`, so the row of the day before counts.
    expect((await auditList({ to: first }).expect(200)).body.meta.total).toBe(51);
    for (const filter of [{ actorId: otherAdmin.user.id }, { action: 'PROFILE_REJECT' }]) {
      const response = await auditList(filter).expect(200);
      expect(logIds(response)).toEqual([rows[1]!.id]);
      expect(response.body.items[0].actor).toEqual({
        id: otherAdmin.user.id,
        displayName: otherAdmin.user.displayName,
      });
    }
  });

  it.each([
    { from: '2026-03-01', to: '2026-02-28' },
    { from: '2026-02-30' },
    { to: 'yesterday' },
    { action: 'unknown' },
    { actorId: '123' },
  ])('rejects invalid audit filters %o', async (query) => {
    expect((await auditList(query).expect(400)).body.code).toBe('ERR-ADM-11');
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
      expect(ids(await list({ status: 'APPROVED', q: group }).expect(200))).toEqual([
        fifth,
        fourth,
      ]);
      expect(
        ids(await list({ q: longEmail.slice(0, 100).toUpperCase() + 'discard' }).expect(200)),
      ).toEqual([second]);
      const fallback = await list({ status: 'bad', q: group, page: -1 }).expect(200);
      expect(fallback.body).toEqual(pending.body);
      // Chỉ so sánh thứ tự của các hồ sơ được tạo trong ca kiểm thử này.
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
        data: { decision: 'REJECTED', reason, decidedAt, decidedById: otherAdmin.user.id },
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
          decidedByName: otherAdmin.user.displayName,
          decidedAt: decidedAt.toISOString(),
          reason,
        },
      ]);
      await approve(profile.id).expect(200);
      const history = (await detail(profile.id).expect(200)).body.submissions;
      expect(history[0]).toMatchObject({
        submissionNo: 2,
        decision: 'APPROVED',
        decidedByName: admin.user.displayName,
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
      const buyer = await loginAs('BUYER');
      const artisan = await loginAs('ARTISAN_UNAPPROVED');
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
        const { user: owner, auth } = await loginAs('ARTISAN_UNAPPROVED');
        const profile = await seedProfile({}, owner.id);
        const me = () => auth(request(app).get('/api/v1/auth/me'));
        expect((await me().expect(200)).body.artisanProfileStatus).toBe('PENDING');
        const key = 'auth:user:' + profile.userId;
        const redisAvailable = redis.status === 'ready';
        if (redisAvailable) expect(await redis.exists(key)).toBe(1);

        const approved = status === 'APPROVED';
        const actorId = approved ? admin.user.id : otherAdmin.user.id;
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
        const actorId = approved ? admin.user.id : otherAdmin.user.id;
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
});
