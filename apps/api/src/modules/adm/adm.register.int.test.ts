// registerArtisan (FR-ADM-01, A1): one multipart request creates the account, the PENDING profile,
// its private images and NTF-18 for every Admin, atomically.
import { randomInt, randomUUID } from 'node:crypto';
import express from 'express';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createArtisan, createUser, describeDb, resetDb } from '../../../test';
import { prisma } from '../../shared/db/prisma';
import { errorHandler } from '../../shared/http/errorHandler';
import { connectRedis, redis } from '../../shared/redis/client';
import { authRouter } from '../auth/auth.routes';
import { admRouter } from './adm.routes';

const app = express();
// Each test registers from its own address, so the 5-per-hour limit only bites where a test wants it.
app.set('trust proxy', true);
app.use(express.json());
app.use('/api/v1', authRouter, admRouter);
app.use(errorHandler);

const path = '/api/v1/auth/register/artisan';
let jpeg: Buffer;
let gif: Buffer;
let ip: string;

const nationalId = () => String(randomInt(100_000_000_000, 1_000_000_000_000));

function form() {
  return {
    email: `artisan-${randomUUID()}@example.test`,
    password: 'quatGiay2026',
    ownerName: 'Nguyễn Văn Quạt',
    nationalId: nationalId(),
    phone: '0912345678',
    workshopAddress: 'Xóm 3, làng Chàng Sơn, Thạch Thất',
  };
}

type Form = ReturnType<typeof form>;

function register(
  fields: Partial<Form>,
  files: { workshop?: number; certificate?: number; body?: Buffer } = {},
) {
  const { workshop = 1, certificate = 0, body = jpeg } = files;
  let req = request(app).post(path).set('X-Forwarded-For', ip);
  for (const [name, value] of Object.entries(fields)) {
    if (value !== undefined) req = req.field(name, value);
  }
  for (let i = 0; i < workshop; i++) req = req.attach('workshopImages', body, `xưởng ${i}.jpg`);
  for (let i = 0; i < certificate; i++)
    req = req.attach('certificateImages', body, `giấy ${i}.jpg`);
  return req;
}

const fieldNames = (res: request.Response) =>
  (res.body.details?.fields ?? []).map((f: { field: string }) => f.field).sort();

async function expectNothingCreated() {
  expect(
    await Promise.all([
      prisma.artisanProfile.count(),
      prisma.mediaAsset.count(),
      prisma.notification.count(),
    ]),
  ).toEqual([0, 0, 0]);
}

describeDb('registerArtisan', () => {
  beforeAll(async () => {
    await connectRedis();
    const picture = sharp({
      create: { width: 32, height: 24, channels: 3, background: { r: 180, g: 120, b: 60 } },
    });
    [jpeg, gif] = await Promise.all([picture.clone().jpeg().toBuffer(), picture.gif().toBuffer()]);
  });
  beforeEach(async () => {
    await resetDb();
    ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
  });
  afterAll(async () => {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  });

  it('creates a PENDING profile with private images, notifies every Admin and opens a session', async () => {
    const admins = await Promise.all([
      createUser({ role: 'ADMIN', adminNationalId: nationalId() }),
      createUser({ role: 'ADMIN', adminNationalId: nationalId() }),
    ]);
    const input = form();
    const res = await register(input, { workshop: 2, certificate: 1 }).expect(201);

    expect(res.headers['set-cookie']?.[0]).toMatch(/^vc_rt=.+HttpOnly/);
    expect(res.body.user).toMatchObject({
      email: input.email,
      displayName: input.ownerName,
      role: 'ARTISAN',
      status: 'ACTIVE',
      artisanProfileStatus: 'PENDING',
    });

    const profile = await prisma.artisanProfile.findUniqueOrThrow({
      where: { userId: res.body.user.id },
      include: { submissions: true },
    });
    expect(profile).toMatchObject({
      status: 'PENDING',
      submissionCount: 1,
      nationalId: input.nationalId,
      activeNationalId: input.nationalId,
      workshopAddress: input.workshopAddress,
    });
    expect(profile.submissions).toHaveLength(1);
    const [submission] = profile.submissions;
    expect(submission).toMatchObject({
      submissionNo: 1,
      decision: 'PENDING',
      ownerName: input.ownerName,
    });

    const attachments = await prisma.mediaAttachment.findMany({
      where: { ownerId: submission!.id },
      include: { media: true },
      orderBy: [{ ownerType: 'asc' }, { position: 'asc' }],
    });
    expect(attachments.map((a) => [a.ownerType, a.position])).toEqual([
      ['PROFILE_WORKSHOP', 0],
      ['PROFILE_WORKSHOP', 1],
      ['PROFILE_CERTIFICATE', 0],
    ]);
    for (const { media } of attachments) {
      expect(media).toMatchObject({
        context: 'PROFILE',
        visibility: 'PRIVATE',
        uploaderId: res.body.user.id,
      });
      expect(media.attachedAt).not.toBeNull();
    }

    const notifications = await prisma.notification.findMany({ orderBy: { recipientId: 'asc' } });
    expect(notifications.map((n) => n.recipientId)).toEqual(admins.map((a) => a.id).sort());
    for (const n of notifications) {
      expect(n).toMatchObject({
        type: 'NTF_18',
        targetType: 'ARTISAN_PROFILE',
        targetId: profile.id,
        summary: 'Có hồ sơ chờ duyệt: ' + input.ownerName,
      });
    }

    // The new session works and SCR-19 shows the submitted profile.
    const own = await request(app)
      .get('/api/v1/me/artisan-profile')
      .set('Authorization', `Bearer ${res.body.accessToken}`)
      .expect(200);
    expect(own.body).toMatchObject({
      status: 'PENDING',
      nationalIdMasked: '********' + input.nationalId.slice(-4),
    });
    expect(own.body.workshopImages).toHaveLength(2);
    expect(own.body.certificateImages).toHaveLength(1);
  });

  it('trims text fields and lower-cases the email', async () => {
    const input = form();
    const res = await register({
      ...input,
      email: `  ${input.email.toUpperCase()} `,
      ownerName: `  ${input.ownerName}  `,
    }).expect(201);
    expect(res.body.user).toMatchObject({ email: input.email, displayName: input.ownerName });
  });

  it('lists every invalid field at once', async () => {
    const res = await register(
      {
        email: 'not-an-email',
        password: 'short',
        ownerName: ' A ',
        nationalId: '123',
        phone: '12345',
        workshopAddress: 'ngắn',
      },
      { workshop: 0 },
    ).expect(400);
    expect(res.body.code).toBe('ERR-ADM-01');
    expect(fieldNames(res)).toEqual(
      [
        'email',
        'nationalId',
        'ownerName',
        'password',
        'phone',
        'workshopAddress',
        'workshopImages',
      ].sort(),
    );
    const byField = Object.fromEntries(
      res.body.details.fields.map((f: { field: string; code: string }) => [f.field, f.code]),
    );
    expect(byField).toMatchObject({
      password: 'ERR-AUTH-05',
      nationalId: 'ERR-ADM-02',
      workshopImages: 'ERR-ADM-05',
    });
    await expectNothingCreated();
  });

  it.each([
    ['nationalId', { nationalId: '12345678901' }, 'ERR-ADM-02'],
    ['password', { password: 'chikhongso' }, 'ERR-AUTH-05'],
    ['ownerName', { ownerName: undefined }, 'ERR-ADM-01'],
  ] as const)('answers a single invalid %s with its own code', async (field, change, code) => {
    const res = await register({ ...form(), ...change }).expect(400);
    expect(res.body.code).toBe(code);
    expect(fieldNames(res)).toEqual([field]);
  });

  it('requires at least one workshop image (ERR-ADM-05)', async () => {
    const res = await register(form(), { workshop: 0, certificate: 1 }).expect(400);
    expect(res.body).toMatchObject({ code: 'ERR-ADM-05', message: 'Cần ít nhất 1 ảnh xưởng.' });
    await expectNothingCreated();
  });

  it('rejects more than 5 workshop images', async () => {
    const res = await register(form(), { workshop: 6 }).expect(400);
    expect(res.body.code).toBe('ERR-ADM-01');
    expect(fieldNames(res)).toEqual(['workshopImages']);
  });

  it('rejects the whole registration when one file is not JPG, PNG or WebP (ERR-MEDIA-01)', async () => {
    const res = await register(form(), { body: gif }).expect(400);
    expect(res.body.code).toBe('ERR-MEDIA-01');
    expect(res.body.message).toContain('xưởng 0.jpg');
    expect(await prisma.user.count()).toBe(0);
    await expectNothingCreated();
  });

  it('rejects an email that is already used (ERR-AUTH-04)', async () => {
    const existing = await createUser();
    const res = await register({ ...form(), email: existing.email }).expect(409);
    expect(res.body.code).toBe('ERR-AUTH-04');
    await expectNothingCreated();
  });

  it.each(['PENDING', 'APPROVED'] as const)(
    'rejects a national ID held by a %s profile (ERR-ADM-03)',
    async (profileStatus) => {
      const holder = await createArtisan({ profileStatus });
      const res = await register({
        ...form(),
        nationalId: holder.artisanProfile!.nationalId,
      }).expect(409);
      expect(res.body.code).toBe('ERR-ADM-03');
      expect(await prisma.artisanProfile.count()).toBe(1);
      expect(await prisma.mediaAsset.count()).toBe(0);
    },
  );

  it("rejects an Admin's national ID (ERR-ADM-04)", async () => {
    const admin = await createUser({ role: 'ADMIN', adminNationalId: nationalId() });
    const res = await register({ ...form(), nationalId: admin.adminNationalId! }).expect(409);
    expect(res.body.code).toBe('ERR-ADM-04');
    await expectNothingCreated();
  });

  it('accepts a national ID that only belongs to a REJECTED profile of another account', async () => {
    const rejected = await createArtisan({ profileStatus: 'REJECTED' });
    await register({ ...form(), nationalId: rejected.artisanProfile!.nationalId }).expect(201);
    expect(await prisma.artisanProfile.count()).toBe(2);
  });

  it('lets exactly one of two concurrent registrations with the same national ID succeed', async () => {
    const shared = nationalId();
    const results = await Promise.all([
      register({ ...form(), nationalId: shared }),
      register({ ...form(), nationalId: shared }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409)!.body.code).toBe('ERR-ADM-03');
    expect(await prisma.artisanProfile.count()).toBe(1);
    // The loser's images were discarded with its transaction.
    expect(await prisma.mediaAsset.count()).toBe(1);
  });

  it('lets exactly one of two concurrent registrations with the same email succeed', async () => {
    const email = `same-${randomUUID()}@example.test`;
    const results = await Promise.all([
      register({ ...form(), email }),
      register({ ...form(), email }),
    ]);
    expect(results.map((r) => r.status).sort()).toEqual([201, 409]);
    expect(results.find((r) => r.status === 409)!.body.code).toBe('ERR-AUTH-04');
    expect(await prisma.user.count()).toBe(1);
  });

  it('allows 5 registrations per address per hour (ERR-SYS-02)', async () => {
    for (let i = 0; i < 5; i++) await register({ ...form(), nationalId: '1' }).expect(400);
    const res = await register(form()).expect(429);
    expect(res.body.code).toBe('ERR-SYS-02');
    expect(await prisma.user.count()).toBe(0);
  });
});
