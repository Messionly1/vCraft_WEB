/**
 * Design section 5.5 coverage. Titles without a filename are in this suite.
 *
 * Row | Success | Rejection
 * A1 | "counts the rows committed by %s" (registerArtisan) | same test, duplicate email and active national ID
 * A2 | "counts the rows committed by %s" (createArtisanByAdmin) | same test, both duplicates
 * A3 | adm.int.test.ts "commits every effect of %s and evicts the owner snapshot" (APPROVED)
 *    | "commits exactly one racing decision (run %i)" and "refuses either decision for a locked owner without recording side effects" (same file)
 * A4 | adm.int.test.ts "commits every effect of %s and evicts the owner snapshot" (REJECTED)
 *    | the same two adm.int.test.ts rejection tests as A3
 * A5 | "restores the active national ID on resubmission" | same test, reclaimed ID and repeated submission
 * A6 | "revokes the session and records one lock and one unlock" | same test, repeated lock, and "refuses to lock an Admin without side effects"
 * A7 | "revokes the session and records one lock and one unlock" | same test, repeated unlock
 */
import { randomInt, randomUUID } from 'node:crypto';
import express from 'express';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it } from 'vitest';
import { createArtisan, describeDb, loginAs, resetDb } from '../../../test';
import { prisma } from '../../shared/db/prisma';
import { errorHandler } from '../../shared/http/errorHandler';
import { connectRedis, redis } from '../../shared/redis/client';
import { authRouter } from '../auth/auth.routes';
import { admRouter } from './adm.routes';

const app = express();
app.set('trust proxy', true);
app.use(express.json());
app.use('/api/v1', authRouter, admRouter);
app.use(errorHandler);

const nationalId = () => String(randomInt(100_000_000_000, 1_000_000_000_000));
const email = () => `artisan-${randomUUID()}@example.test`;
const reason = 'Workshop details require verification';
let admin: Awaited<ReturnType<typeof loginAs>>;

async function profileImage(uploaderId: string) {
  return prisma.mediaAsset.create({
    data: {
      uploaderId,
      context: 'PROFILE',
      visibility: 'PRIVATE',
      sizeBytes: 100,
      originalName: 'workshop.webp',
      mimeType: 'image/webp',
      storageKey: randomUUID(),
    },
  });
}

async function accountRows(userId: string) {
  const [audits, notifications, sessions] = await Promise.all([
    prisma.auditLog.count({ where: { targetId: userId } }),
    prisma.notification.count({ where: { recipientId: userId } }),
    prisma.session.count({ where: { userId } }),
  ]);
  return { audits, notifications, sessions };
}

describeDb('ADM lock rows A1 to A7', () => {
  beforeAll(connectRedis);
  beforeEach(async () => {
    await resetDb();
    admin = await loginAs('ADMIN');
  });
  afterAll(async () => {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  });

  it.each(['registerArtisan', 'createArtisanByAdmin'])(
    'counts the rows committed by %s',
    async (operation) => {
      const guest = operation === 'registerArtisan';
      const firstEmail = email();
      const secondEmail = email();
      const firstId = nationalId();
      const ownerName = 'Workshop ' + randomUUID();
      const ip = `10.${randomInt(256)}.${randomInt(256)}.${randomInt(1, 255)}`;
      const image = guest
        ? await sharp({ create: { width: 16, height: 16, channels: 3, background: 'white' } })
            .jpeg()
            .toBuffer()
        : null;

      async function submit(address: string, id: string) {
        const fields = {
          email: address,
          nationalId: id,
          ownerName,
          phone: '0912345678',
          workshopAddress: '12 Workshop Road',
        };
        if (image) {
          return request(app)
            .post('/api/v1/auth/register/artisan')
            .set('X-Forwarded-For', ip)
            .field({ ...fields, password: 'Workshop1234' })
            .attach('workshopImages', image, 'workshop.jpg');
        }
        const media = await profileImage(admin.user.id);
        return admin
          .auth(request(app).post('/api/v1/admin/artisans'))
          .send({ ...fields, workshopImages: [{ mediaId: media.id }] });
      }

      const addresses = { in: [firstEmail, secondEmail] };
      async function rows() {
        const [users, profiles, submissions, sessions, audits, notifications] = await Promise.all([
          prisma.user.count({ where: { email: addresses } }),
          prisma.artisanProfile.count({ where: { ownerName } }),
          prisma.artisanProfileSubmission.count({ where: { ownerName } }),
          prisma.session.count({ where: { user: { email: addresses } } }),
          prisma.auditLog.count({
            where: {
              OR: [
                { targetLabel: addresses },
                { targetLabel: ownerName },
                { actorId: admin.user.id },
              ],
            },
          }),
          prisma.notification.count({
            where: { OR: [{ recipientId: admin.user.id }, { recipient: { email: addresses } }] },
          }),
        ]);
        return { users, profiles, submissions, sessions, audits, notifications };
      }

      expect(await rows()).toEqual({
        users: 0,
        profiles: 0,
        submissions: 0,
        sessions: 0,
        audits: 0,
        notifications: 0,
      });
      const success = await submit(firstEmail, firstId);
      expect(success.status).toBe(201);
      const committed = await rows();
      expect(committed).toEqual({
        users: 1,
        profiles: 1,
        submissions: 1,
        sessions: guest ? 1 : 0,
        audits: guest ? 0 : 1,
        notifications: guest ? 1 : 0,
      });
      if (!guest) {
        expect(
          await prisma.auditLog.count({
            where: { targetId: success.body.user.id, action: 'ARTISAN_CREATE' },
          }),
        ).toBe(1);
      }

      const duplicateEmail = await submit(firstEmail, nationalId());
      expect(duplicateEmail.status).toBe(409);
      expect(duplicateEmail.body.code).toBe('ERR-AUTH-04');
      expect(await rows()).toEqual(committed);

      const duplicateId = await submit(secondEmail, firstId);
      expect(duplicateId.status).toBe(409);
      expect(duplicateId.body.code).toBe('ERR-ADM-03');
      expect(await rows()).toEqual(committed);
    },
  );

  it('restores the active national ID on resubmission', async () => {
    const owner = await loginAs('ARTISAN_UNAPPROVED');
    const profile = await prisma.artisanProfile.findUniqueOrThrow({
      where: { userId: owner.user.id },
    });
    const { id, ownerName, nationalId: releasedId, phone, workshopAddress } = profile;
    const fields = { ownerName, phone, workshopAddress, nationalId: releasedId };
    await prisma.artisanProfile.update({
      where: { id },
      data: {
        status: 'REJECTED',
        activeNationalId: null,
        rejectReason: reason,
        submissions: { create: { ...fields, submissionNo: 1, decision: 'REJECTED', reason } },
      },
    });
    const holder = await createArtisan();
    await prisma.artisanProfile.update({
      where: { userId: holder.id },
      data: { nationalId: releasedId, activeNationalId: releasedId },
    });
    const image = await profileImage(owner.user.id);
    const submit = (value: string) =>
      owner
        .auth(request(app).post('/api/v1/me/artisan-profile/resubmit'))
        .send({ ...fields, nationalId: value, workshopImages: [{ mediaId: image.id }] });
    const rows = () =>
      Promise.all([
        prisma.auditLog.count({ where: { targetId: { in: [id, owner.user.id] } } }),
        prisma.notification.count({ where: { targetId: id } }),
        prisma.artisanProfileSubmission.count({ where: { profileId: id } }),
      ]);

    const before = await rows();
    expect(before).toEqual([0, 0, 1]);
    expect((await submit(releasedId).expect(409)).body.code).toBe('ERR-ADM-03');
    expect(await rows()).toEqual(before);
    const replacement = nationalId();
    await submit(replacement).expect(200);
    expect(await prisma.artisanProfile.findUniqueOrThrow({ where: { id } })).toMatchObject({
      activeNationalId: replacement,
      submissionCount: profile.submissionCount + 1,
      status: 'PENDING',
    });
    const committed = await rows();
    expect(committed).toEqual([0, 1, 2]);
    expect((await submit(replacement).expect(409)).body.code).toBe('ERR-ADM-08');
    expect(await rows()).toEqual(committed);
  });

  it('revokes the session and records one lock and one unlock', async () => {
    const buyer = await loginAs('BUYER');
    const id = buyer.user.id;
    const path = '/api/v1/admin/users/' + id;
    const lock = () => admin.auth(request(app).post(path + '/lock')).send({ reason });
    const unlock = () => admin.auth(request(app).post(path + '/unlock'));
    const me = () => buyer.auth(request(app).get('/api/v1/auth/me'));
    await me().expect(200);
    expect(await accountRows(id)).toEqual({ sessions: 1, audits: 0, notifications: 0 });
    await lock().expect(200);
    const locked = await accountRows(id);
    expect(locked).toEqual({ sessions: 0, audits: 1, notifications: 0 });
    expect(await prisma.auditLog.count({ where: { targetId: id, action: 'ACCOUNT_LOCK' } })).toBe(
      1,
    );
    // The session row and its Redis key are gone, so step 2 of design §4.1 refuses first (ERR-AUTH-01).
    const refused = await me();
    expect(refused.status).toBe(401);
    expect(refused.body.code).toBe('ERR-AUTH-01');
    expect(await accountRows(id)).toEqual(locked);
    expect((await lock().expect(409)).body.code).toBe('ERR-ADM-09');
    expect(await accountRows(id)).toEqual(locked);

    await unlock().expect(200);
    expect(await prisma.user.findUniqueOrThrow({ where: { id } })).toMatchObject({
      status: 'ACTIVE',
      lockReason: null,
    });
    const unlocked = await accountRows(id);
    expect(unlocked).toEqual({ sessions: 0, audits: 2, notifications: 0 });
    expect(await prisma.auditLog.count({ where: { targetId: id, action: 'ACCOUNT_UNLOCK' } })).toBe(
      1,
    );
    expect((await unlock().expect(409)).body.code).toBe('ERR-ADM-09');
    expect(await accountRows(id)).toEqual(unlocked);
  });

  it('refuses to lock an Admin without side effects', async () => {
    const { user } = await loginAs('ADMIN');
    const before = await accountRows(user.id);
    const response = await admin
      .auth(request(app).post(`/api/v1/admin/users/${user.id}/lock`))
      .send({ reason })
      .expect(403);
    expect(response.body.code).toBe('ERR-ADM-10');
    expect(await accountRows(user.id)).toEqual(before);
  });
});
