import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, expect, it } from 'vitest';
import {
  PERMISSION_CLASSES,
  createArtisan,
  denialFor,
  describeDb,
  loginAs,
  sessionFor,
} from '../../../test';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

const app = createApp();
const self = '/api/v1/me/artisan-profile';
const admin = '/api/v1/admin';
const profiles = admin + '/artisan-profiles';
const reason = 'The workshop address requires verification.';
const form = {
  ownerName: 'Workshop Owner',
  phone: '0912345678',
  nationalId: '100000000012',
  workshopAddress: '12 Workshop Road',
  workshopImages: [{ mediaId: randomUUID() }],
};

function expectRedacted(body: unknown, nationalId: string) {
  const json = JSON.stringify(body);
  expect(json).not.toMatch(/"(?:nationalId|activeNationalId|adminNationalId)"\s*:/);
  expect(json).not.toContain(nationalId);
  // Ignore UUID tokens whose final group happens to contain only digits.
  const uuids = /\b[\da-f]{8}(?:-[\da-f]{4}){3}-[\da-f]{12}\b/gi;
  expect(json.replace(uuids, 'uuid')).not.toMatch(/\b\d{12}\b/);
}

// Profile photo access is already covered by adm.access.int.test.ts.
describeDb('ADM permissions', () => {
  beforeAll(connectRedis);
  afterAll(async () => {
    redis.disconnect();
    await prisma.$disconnect();
  });

  it.each(['GUEST', 'BUYER', 'ADMIN', 'LOCKED'] as const)(
    'P10 · %s refused on both own-profile routes',
    async (role) => {
      const session = await sessionFor(role);
      for (const req of [
        request(app).get(self),
        request(app)
          .post(self + '/resubmit')
          .send(form),
      ]) {
        session?.auth(req);
        expect((await req.expect(denialFor(role).status)).body.code).toBe(denialFor(role).code);
      }
    },
  );

  // P10: getMyArtisanProfile's x-roles also allow approved Artisans to view their own status.
  it.each(['ARTISAN_UNAPPROVED', 'REJECTED', 'ARTISAN'] as const)(
    'P10 · %s reads own status and resubmits only after rejection',
    async (role) => {
      const session = (await sessionFor(role))!;
      const profile = await prisma.artisanProfile.findUniqueOrThrow({
        where: { userId: session.user.id },
      });
      const other = await createArtisan();
      const own = await session
        .auth(request(app).get(self))
        .query({ userId: other.id })
        .expect(200);
      expect(own.body).toMatchObject({
        id: profile.id,
        status: profile.status,
        nationalIdMasked: '********' + profile.nationalId.slice(-4),
      });
      expectRedacted(own.body, profile.nationalId);

      const image = await prisma.mediaAsset.create({
        data: {
          context: 'PROFILE',
          visibility: 'PRIVATE',
          uploaderId: session.user.id,
          sizeBytes: 128,
          originalName: 'workshop.jpg',
          storageKey: randomUUID(),
          mimeType: 'image/jpeg',
        },
      });
      const req = session.auth(request(app).post(self + '/resubmit')).send({
        ...form,
        nationalId: profile.nationalId,
        workshopImages: [{ mediaId: image.id }],
      });
      if (role === 'REJECTED') {
        const { body } = await req.expect(200);
        expect(body).toMatchObject({ id: profile.id, status: 'PENDING' });
        expectRedacted(body, profile.nationalId);
      } else {
        expect((await req.expect(409)).body.code).toBe('ERR-ADM-08');
      }
    },
  );

  const operations = [
    ['P11', 'get', '/artisan-profiles'],
    ['P11', 'get', '/artisan-profiles/:profile'],
    ['P12', 'post', '/artisan-profiles/:profile/approve'],
    ['P12', 'post', '/artisan-profiles/:profile/reject'],
    ['P13', 'get', '/users'],
    ['P13', 'post', '/users/:user/lock'],
    ['P13', 'post', '/users/:user/unlock'],
    ['P14', 'post', '/artisans'],
    ['P32', 'get', '/audit-logs'],
  ] as const;
  let target: Awaited<ReturnType<typeof createArtisan>>;
  beforeAll(async () => {
    target = await createArtisan({ profileStatus: 'PENDING' });
  });

  it.each(
    operations.flatMap(([row, method, path]) =>
      PERMISSION_CLASSES.filter((role) => role !== 'ADMIN').map(
        (role) => [row, role, method, path] as const,
      ),
    ),
  )('%s · %s refused %s %s', async (_row, role, method, path) => {
    const session = await sessionFor(role);
    const url =
      admin + path.replace(':profile', target.artisanProfile!.id).replace(':user', target.id);
    const req = request(app)[method](url);
    session?.auth(req);
    if (path.endsWith('/reject') || path.endsWith('/lock')) req.send({ reason });
    if (path === '/artisans') req.send({ ...form, email: 'workshop@example.test' });
    expect((await req.expect(denialFor(role).status)).body.code).toBe(denialFor(role).code);
  });

  it('P11 · R8 exposes the full ID only in Admin detail; P12, P13 and P32 return redacted data', async () => {
    const { auth, user } = await loginAs('ADMIN');
    const profile = target.artisanProfile!;
    const { nationalId, phone, ownerName, workshopAddress } = profile;
    await prisma.artisanProfileSubmission.create({
      data: {
        profileId: profile.id,
        submissionNo: 1,
        nationalId,
        phone,
        ownerName,
        workshopAddress,
      },
    });
    const path = profiles + '/' + profile.id;
    const detail = await auth(request(app).get(path)).expect(200);
    expect(detail.body.nationalId).toBe(nationalId);
    expect(JSON.stringify(detail.body)).toMatch(/\b\d{12}\b/);
    const list = await auth(request(app).get(profiles)).query({ q: target.email }).expect(200);
    expect(list.body.items).toEqual([
      expect.objectContaining({
        id: profile.id,
        nationalIdMasked: '********' + nationalId.slice(-4),
      }),
    ]);
    expectRedacted(list.body, nationalId);
    const accounts = await auth(request(app).get(admin + '/users'))
      .query({ q: target.email })
      .expect(200);
    expect(accounts.body.items).toEqual([expect.objectContaining({ id: target.id })]);
    expectRedacted(accounts.body, nationalId);
    const rejected = await auth(request(app).post(path + '/reject'))
      .send({ reason })
      .expect(200);
    expectRedacted(rejected.body, nationalId);
    const again = await auth(request(app).post(path + '/approve')).expect(409);
    expect(again.body.code).toBe('ERR-ADM-07');
    const logs = await auth(request(app).get(admin + '/audit-logs'))
      .query({ actorId: user.id })
      .expect(200);
    expect(logs.body.items).toEqual([
      expect.objectContaining({ targetId: profile.id, targetLabel: ownerName }),
    ]);
    expectRedacted(logs.body, nationalId);
  });

  it('P13 · Admin cannot lock another Admin', async () => {
    const actor = await loginAs('ADMIN');
    const targetAdmin = await loginAs('ADMIN');
    const res = await actor
      .auth(request(app).post(admin + '/users/' + targetAdmin.user.id + '/lock'))
      .send({ reason })
      .expect(403);
    expect(res.body.code).toBe('ERR-ADM-10');
  });
  // Successful P12 decisions, P13 lock/unlock and P14 creation also assert the audit row in adm.auditlog.int.test.ts.
});
