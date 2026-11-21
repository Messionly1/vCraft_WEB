import { randomBytes, randomUUID } from 'node:crypto';
import { mkdtemp, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, expect, it, vi } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import type { Schema } from '../../contract';
import { prisma } from '../../shared/db/prisma';
import { withTx } from '../../shared/db/tx';
import { redis } from '../../shared/redis/client';
import { attach, getAccessResolver, registerAccessResolver } from './index';
import { pathsOf } from './media.storage';

const initialUploadDir = env.UPLOAD_DIR;
const initialQuoteResolver = getAccessResolver('QUOTE_REQUEST');
const initialNewsResolver = getAccessResolver('NEWS');
const userIds: string[] = [];
let uploadDir: string | undefined;
let app: ReturnType<typeof createApp>;
let dbUp = false;
let buyer: Awaited<ReturnType<typeof createUser>>;
let admin: Awaited<ReturnType<typeof createUser>>;
let jpeg: Buffer;

const pdf = Buffer.from(
  '%PDF-1.4\n' +
    '1 0 obj\n<< /Type /Catalog /Pages 2 0 R >>\nendobj\n' +
    '2 0 obj\n<< /Type /Pages /Kids [3 0 R] /Count 1 >>\nendobj\n' +
    '3 0 obj\n<< /Type /Page /Parent 2 0 R /MediaBox [0 0 72 72] /Resources << >> >>\nendobj\n' +
    'xref\n0 4\n0000000000 65535 f \n0000000009 00000 n \n0000000058 00000 n \n0000000115 00000 n \n' +
    'trailer\n<< /Size 4 /Root 1 0 R >>\nstartxref\n201\n%%EOF\n',
);

async function createUser(role: Role) {
  const { id } = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      role,
      displayName: 'Protected media test',
      passwordHash: 'unused',
    },
  });
  userIds.push(id);
  const { id: sid } = await prisma.session.create({
    data: {
      userId: id,
      tokenHash: randomBytes(32).toString('hex'),
      expiresAt: new Date(Date.now() + 3600_000),
    },
  });
  return {
    id,
    token: jwt.sign({ sub: id, sid, role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' }),
  };
}

async function upload(data: Buffer, name: string, token = buyer.token, context = 'RFQ_ATTACHMENT') {
  const res = await request(app)
    .post('/api/v1/media')
    .auth(token, { type: 'bearer' })
    .field('context', context)
    .attach('files', data, name)
    .expect(200);
  const [result] = (res.body as Schema<'UploadResult'>).results;
  if (!result?.ok || !result.media) throw new Error(JSON.stringify(result));
  return result.media.id;
}

function getMedia(id: string, variant = 'thumb', token?: string) {
  const req = request(app).get(`/api/v1/media/${id}/${variant}`);
  return token ? req.auth(token, { type: 'bearer' }) : req;
}

async function expectDenied(req: ReturnType<typeof getMedia>) {
  const res = await req.expect(403).expect('Cache-Control', 'private, no-store');
  expect(res.body).toEqual({ code: 'ERR-MEDIA-06', message: 'Bạn không có quyền xem tệp này.' });
  expect(res.headers).not.toHaveProperty('content-disposition');
}

beforeAll(async () => {
  dbUp = await prisma.$queryRaw`SELECT 1`.then(
    () => true,
    () => false,
  );
  if (!dbUp) return;

  uploadDir = await mkdtemp(path.join(tmpdir(), 'vcraft-protected-media-'));
  env.UPLOAD_DIR = uploadDir;
  app = createApp();
  buyer = await createUser('BUYER');
  admin = await createUser('ADMIN');
  jpeg = await sharp({ create: { width: 40, height: 30, channels: 3, background: '#8B5A2B' } })
    .jpeg()
    .toBuffer();
  registerAccessResolver('QUOTE_REQUEST', async (viewer) => viewer?.role === 'ADMIN');
  registerAccessResolver('NEWS', async () => true);
});

beforeEach(({ skip }) => {
  if (!dbUp) skip('PostgreSQL is unavailable');
});

afterAll(async () => {
  if (dbUp) {
    registerAccessResolver('QUOTE_REQUEST', initialQuoteResolver ?? (async () => false));
    registerAccessResolver('NEWS', initialNewsResolver ?? (async () => false));
  }
  try {
    if (userIds.length > 0) {
      await prisma.showroom.deleteMany({ where: { ownerId: { in: userIds } } });
      await prisma.mediaAsset.deleteMany({ where: { uploaderId: { in: userIds } } });
      await prisma.user.deleteMany({ where: { id: { in: userIds } } });
    }
  } finally {
    env.UPLOAD_DIR = initialUploadDir;
    await Promise.allSettled([
      prisma.$disconnect(),
      redis.quit(),
      uploadDir && rm(uploadDir, { recursive: true, force: true }),
    ]);
  }
});

it('serves an unattached private WebP only to its uploader and rechecks access after attachment', async () => {
  const id = await upload(jpeg, 'fan.jpg');
  const response = await getMedia(id, 'thumb', buyer.token)
    .expect(200)
    .expect('Content-Type', 'image/webp')
    .expect('X-Content-Type-Options', 'nosniff')
    .expect('Cache-Control', 'private, no-store');
  expect((await sharp(response.body as Buffer).metadata()).format).toBe('webp');
  await expectDenied(getMedia(id, 'thumb', admin.token));
  await expectDenied(getMedia(id));

  await withTx((tx) =>
    attach(tx, 'QUOTE_REQUEST', randomUUID(), [{ mediaId: id }], {
      context: 'RFQ_ATTACHMENT',
      uploaderId: buyer.id,
      max: 5,
    }),
  );
  await getMedia(id, 'thumb', admin.token).expect(200).expect('Cache-Control', 'private, no-store');
  await expectDenied(getMedia(id, 'thumb', buyer.token));
  await expectDenied(getMedia(id));
});

it('propagates shared authentication errors when an Authorization header is supplied', async () => {
  const id = await upload(jpeg, 'fan.jpg');
  const claims = { sub: buyer.id, sid: randomUUID(), role: 'BUYER' };
  const expired = jwt.sign(claims, env.JWT_ACCESS_SECRET, { expiresIn: -60 });
  const revoked = jwt.sign(claims, env.JWT_ACCESS_SECRET, { expiresIn: '15m' });

  for (const token of [expired, revoked]) {
    const res = await getMedia(id, 'thumb', token).expect(401);
    expect(res.body).toMatchObject({ code: 'ERR-AUTH-01' });
  }
  const malformed = await getMedia(id).set('Authorization', 'Basic invalid').expect(401);
  expect(malformed.body).toMatchObject({ code: 'ERR-AUTH-01' });

  const locked = await createUser('BUYER');
  await prisma.user.update({ where: { id: locked.id }, data: { status: 'LOCKED' } });
  const res = await getMedia(id, 'thumb', locked.token).expect(403);
  expect(res.body).toMatchObject({ code: 'ERR-AUTH-08' });
});

it('denies the uploader when an attachment has no registered resolver', async () => {
  const id = await upload(jpeg, 'fan.jpg', buyer.token, 'MESSAGE');
  await withTx((tx) =>
    attach(tx, 'MESSAGE', randomUUID(), [{ mediaId: id }], {
      context: 'MESSAGE',
      uploaderId: buyer.id,
      max: 1,
    }),
  );
  await expectDenied(getMedia(id, 'thumb', buyer.token));
});

it('denies the uploader when a foreign key is the only reference', async () => {
  const id = await upload(jpeg, 'fan.jpg');
  await prisma.showroom.create({
    data: {
      ownerId: buyer.id,
      coverImageId: id,
      name: 'Protected media test',
      contactPhone: '0900000000',
    },
  });
  await expectDenied(getMedia(id, 'thumb', buyer.token));
});

it('serves an RFQ PDF as a download with its original UTF-8 file name', async () => {
  const name = "Bản vẽ (v2) O'Neil*.pdf";
  const id = await upload(pdf, name);
  const response = await getMedia(id, 'file', buyer.token)
    .responseType('blob')
    .expect(200)
    .expect('Content-Type', 'application/pdf')
    .expect(
      'Content-Disposition',
      `attachment; filename="B_n v_ (v2) O'Neil*.pdf"; filename*=UTF-8''B%E1%BA%A3n%20v%E1%BA%BD%20%28v2%29%20O%27Neil%2A.pdf`,
    )
    .expect('X-Content-Type-Options', 'nosniff')
    .expect('Cache-Control', 'private, no-store')
    .expect('Content-Length', String(pdf.length))
    .expect('ETag', /.+/)
    .expect('Last-Modified', /GMT$/);
  expect(response.body).toEqual(pdf);
  await expectDenied(getMedia(id, 'thumb', buyer.token));
});

it('serves byte ranges only after authorizing the request', async () => {
  const id = await upload(pdf, 'range.pdf');
  const response = await getMedia(id, 'file', buyer.token)
    .set('Range', 'bytes=0-7')
    .responseType('blob')
    .expect(206)
    .expect('Accept-Ranges', 'bytes')
    .expect('Content-Range', `bytes 0-7/${pdf.length}`)
    .expect('Content-Length', '8')
    .expect('Cache-Control', 'private, no-store');
  expect(response.body).toEqual(pdf.subarray(0, 8));
  await expectDenied(getMedia(id, 'file').set('Range', 'bytes=0-7'));

  await getMedia(id, 'file', buyer.token)
    .set('Range', `bytes=${pdf.length}-`)
    .expect(416)
    .expect('Content-Range', `bytes */${pdf.length}`);
  await getMedia(id, 'file', buyer.token)
    .set('If-Match', '"different-etag"')
    .expect(412);
});

it('denies mismatched variants, malformed and unknown IDs, and missing files uniformly', async () => {
  const id = await upload(jpeg, 'fan.jpg');
  await expectDenied(getMedia(id, 'file', buyer.token));
  await expectDenied(getMedia(id, 'original', buyer.token));
  await expectDenied(getMedia('malformed', 'thumb', buyer.token));
  await expectDenied(getMedia(randomUUID(), 'thumb', buyer.token));

  const { storageKey } = await prisma.mediaAsset.findUniqueOrThrow({ where: { id } });
  await rm(path.join(pathsOf(storageKey, 'PRIVATE').directory, 'thumb.webp'));
  const warning = vi.spyOn(console, 'warn').mockImplementation(() => undefined);
  try {
    await expectDenied(getMedia(id, 'thumb', buyer.token));
    expect(warning).toHaveBeenCalledWith('[media] protected file missing', id, 'thumb');
  } finally {
    warning.mockRestore();
  }
});

it('allows shared caching for a privately stored news image when its resolver grants Guest access', async () => {
  const id = await upload(jpeg, 'fan.jpg', admin.token, 'NEWS');
  await withTx((tx) =>
    attach(tx, 'NEWS', randomUUID(), [{ mediaId: id }], {
      context: 'NEWS',
      uploaderId: admin.id,
      max: 1,
    }),
  );
  await getMedia(id)
    .expect(200)
    .expect('Content-Type', 'image/webp')
    .expect('Cache-Control', 'public, max-age=300');
});
