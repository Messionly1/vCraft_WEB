import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { MediaContext } from '@prisma/client';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { describeDb, loginAs } from '../../../test';
import { createApp } from '../../app';
import { env } from '../../config/env';
import type { Schema } from '../../contract';
import { prisma } from '../../shared/db/prisma';
import { connectRedis, redis } from '../../shared/redis/client';

// Mỗi ca tạo phiên đăng nhập (bcrypt) và dữ liệu riêng; trên CI chạy song song nhiều file thì
// beforeAll có thể vượt 10 giây mặc định (#48: hook timeout ở P17).
vi.setConfig({ hookTimeout: 30_000, testTimeout: 30_000 });

const roles = [
  'GUEST',
  'BUYER',
  'ARTISAN_UNAPPROVED',
  'REJECTED',
  'ARTISAN',
  'ADMIN',
  'LOCKED',
] as const;
type Role = (typeof roles)[number];

const allowedContexts: Record<Role, readonly MediaContext[]> = {
  GUEST: [],
  BUYER: ['MESSAGE', 'RFQ_ATTACHMENT'],
  ARTISAN_UNAPPROVED: ['PROFILE'],
  REJECTED: ['PROFILE'],
  ARTISAN: ['SHOWROOM', 'PRODUCT', 'MILESTONE', 'BID_SAMPLE', 'MESSAGE'],
  ADMIN: ['NEWS', 'PROFILE'],
  LOCKED: [],
};
const contexts = [
  'SHOWROOM',
  'PRODUCT',
  'MILESTONE',
  'NEWS',
  'PROFILE',
  'BID_SAMPLE',
  'MESSAGE',
  'RFQ_ATTACHMENT',
] as const satisfies readonly MediaContext[];

async function sessionFor(role: Role) {
  if (role === 'GUEST') return undefined;
  if (role === 'REJECTED') {
    const session = await loginAs('ARTISAN_UNAPPROVED');
    await prisma.artisanProfile.update({
      where: { userId: session.user.id },
      data: { status: 'REJECTED', activeNationalId: null },
    });
    return session;
  }
  if (role === 'LOCKED') {
    const session = await loginAs('ARTISAN');
    await prisma.user.update({
      where: { id: session.user.id },
      data: { status: 'LOCKED', lockReason: 'Permission test' },
    });
    return session;
  }
  return loginAs(role);
}

describeDb('MEDIA permissions', () => {
  describe('P34 upload images by context', () => {
    const originalUploadDir = env.UPLOAD_DIR;
    let uploadDir: string;
    let app: ReturnType<typeof createApp>;
    let jpeg: Buffer;

    beforeAll(async () => {
      await connectRedis();
      jpeg = await sharp({
        create: { width: 80, height: 80, channels: 3, background: '#8b5a2b' },
      })
        .jpeg()
        .toBuffer();
    });

    beforeEach(async () => {
      uploadDir = await mkdtemp(path.join(tmpdir(), 'vcraft-media-permissions-'));
      env.UPLOAD_DIR = uploadDir;
      app = createApp();
    });

    afterEach(async () => {
      env.UPLOAD_DIR = originalUploadDir;
      await rm(uploadDir, { recursive: true, force: true });
    });

    afterAll(async () => {
      redis.disconnect();
      await prisma.$disconnect();
    });

    function uploadedFiles() {
      return readdir(uploadDir, { recursive: true, withFileTypes: true }).then((entries) =>
        entries
          .filter((entry) => entry.isFile())
          .map((entry) => path.join(entry.parentPath, entry.name))
          .sort(),
      );
    }

    async function expectRejectedUpload(role: Role, context: MediaContext, fileFirst = false) {
      const session = await sessionFor(role);
      const req = request(app).post('/api/v1/media');
      if (session) session.auth(req);
      if (fileFirst) {
        req.attach('files', jpeg, 'fan.jpg').field('context', context);
      } else {
        req.field('context', context).attach('files', jpeg, 'fan.jpg');
      }

      const before = await prisma.mediaAsset.findMany({ orderBy: { id: 'asc' } });
      const res = await req.expect(role === 'GUEST' ? 401 : 403);
      expect(res.body.code).toBe(
        role === 'GUEST' ? 'ERR-AUTH-01' : role === 'LOCKED' ? 'ERR-AUTH-08' : 'ERR-AUTH-03',
      );
      expect(await prisma.mediaAsset.findMany({ orderBy: { id: 'asc' } })).toEqual(before);
      expect(await uploadedFiles()).toEqual([]);
    }

    it.each(
      roles.flatMap((role) =>
        contexts
          .filter((context) => !allowedContexts[role].includes(context))
          .map((context) => [role, context] as const),
      ),
    )('rejects %s uploading to %s without saving an asset', (role, context) =>
      expectRejectedUpload(role, context),
    );

    it('rejects a Buyer’s PRODUCT upload when the multipart context follows the file', () =>
      expectRejectedUpload('BUYER', 'PRODUCT', true));

    it.each(
      roles.flatMap((role) => allowedContexts[role].map((context) => [role, context] as const)),
    )('allows %s to upload to %s', async (role, context) => {
      const session = await sessionFor(role);
      if (!session) throw new Error(`Missing session for ${role}`);

      const res = await session
        .auth(request(app).post('/api/v1/media'))
        .field('context', context)
        .attach('files', jpeg, 'fan.jpg')
        .expect(200);

      const { results } = res.body as Schema<'UploadResult'>;
      expect(results).toEqual([
        expect.objectContaining({
          fileName: 'fan.jpg',
          ok: true,
          media: expect.objectContaining({ id: expect.any(String) }),
        }),
      ]);
      expect(await prisma.mediaAsset.findMany({ where: { uploaderId: session.user.id } })).toEqual([
        expect.objectContaining({ id: results[0]?.media?.id, context, originalName: 'fan.jpg' }),
      ]);
      expect(await uploadedFiles()).not.toHaveLength(0);
    });
  });
});
