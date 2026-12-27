import { randomBytes, randomUUID } from 'node:crypto';
import { access, mkdtemp, readdir, rm, stat } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import sharp from 'sharp';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../../app';
import { env } from '../../config/env';
import type { Schema } from '../../contract';
import { cleanupMedia } from '../../jobs/cleanupMedia';
import { prisma } from '../../shared/db/prisma';
import { withTx } from '../../shared/db/tx';
import { redis } from '../../shared/redis/client';
import { attach, claim, detachAll, listFor, prepareProfileImages, release } from './index';
import { pathsOf, tempDirectory } from './media.storage';

const initialUploadDir = env.UPLOAD_DIR;
const userIds: string[] = [];
const requestIds: string[] = [];
let uploadDir: string;
let app: ReturnType<typeof createApp>;
let dbUp = false;
let artisan: Awaited<ReturnType<typeof createUser>>;
let buyer: Awaited<ReturnType<typeof createUser>>;
let admin: Awaited<ReturnType<typeof createUser>>;
let jpeg: Buffer;
let gif: Buffer;

async function createUser(role: Role) {
  const { id } = await prisma.user.create({
    data: {
      email: `${randomUUID()}@example.test`,
      role,
      displayName: 'Media test',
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
  if (role === 'ARTISAN') {
    await prisma.artisanProfile.create({
      data: {
        userId: id,
        status: 'APPROVED',
        ownerName: 'Media test',
        nationalId: '000000000001',
        phone: '0900000000',
        workshopAddress: 'Chàng Sơn',
      },
    });
  }
  return {
    id,
    token: jwt.sign({ sub: id, sid, role }, env.JWT_ACCESS_SECRET, { expiresIn: '15m' }),
  };
}

function upload(token: string, context = 'PRODUCT') {
  return request(app)
    .post('/api/v1/media')
    .auth(token, { type: 'bearer' })
    .field('context', context);
}

async function uploadImage(name = 'fan.jpg', context = 'PRODUCT') {
  const res = await upload(artisan.token, context).attach('files', jpeg, name).expect(200);
  const [result] = (res.body as Schema<'UploadResult'>).results;
  if (!result?.ok || !result.media) throw new Error(JSON.stringify(result));
  return result.media.id;
}

async function assetPaths(id: string) {
  const row = await prisma.mediaAsset.findUniqueOrThrow({ where: { id } });
  return pathsOf(row.storageKey, row.visibility, 'jpg');
}

beforeAll(async () => {
  uploadDir = await mkdtemp(path.join(tmpdir(), 'vcraft-media-integration-'));
  env.UPLOAD_DIR = uploadDir;
  app = createApp();
});

afterAll(async () => {
  try {
    if (userIds.length > 0) {
      const bids = await prisma.bid.findMany({
        where: { quoteRequestId: { in: requestIds } },
        select: { id: true, versions: { select: { id: true } } },
      });
      const versionIds = bids.flatMap((bid) => bid.versions.map((version) => version.id));
      await prisma.mediaAttachment.deleteMany({ where: { ownerId: { in: versionIds } } });
      await prisma.bidVersion.deleteMany({ where: { bidId: { in: bids.map(({ id }) => id) } } });
      await prisma.bid.deleteMany({ where: { quoteRequestId: { in: requestIds } } });
      await prisma.quoteRequest.deleteMany({ where: { id: { in: requestIds } } });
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

it('requires authentication before accepting files', async () => {
  await request(app).post('/api/v1/media').expect(401);
  await expect(access(tempDirectory())).rejects.toMatchObject({ code: 'ENOENT' });
});

describe('MEDIA API and attachments', () => {
  beforeAll(async () => {
    dbUp = await prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    );
    if (!dbUp) return;
    artisan = await createUser('ARTISAN');
    buyer = await createUser('BUYER');
    admin = await createUser('ADMIN');
    const picture = sharp({
      create: { width: 210, height: 100, channels: 3, background: '#8B5A2B' },
    });
    [jpeg, gif] = await Promise.all([picture.clone().jpeg().toBuffer(), picture.gif().toBuffer()]);
  });

  beforeEach(({ skip }) => {
    if (!dbUp) skip('PostgreSQL is unavailable');
  });

  it('preserves upload order and saves only accepted images', async () => {
    const res = await upload(artisan.token)
      .attach('files', jpeg, 'quạt lụa.jpg')
      .attach('files', gif, 'invalid.jpg')
      .attach('files', jpeg, 'last.jpg')
      .expect(200);
    const { results } = res.body as Schema<'UploadResult'>;
    expect(results).toMatchObject([
      { fileName: 'quạt lụa.jpg', ok: true, media: { mimeType: 'image/jpeg' } },
      { fileName: 'invalid.jpg', ok: false, error: { code: 'ERR-MEDIA-01' } },
      { fileName: 'last.jpg', ok: true },
    ]);
    const accepted = results.flatMap(({ media }) => (media ? [media.id] : []));
    expect(accepted).toHaveLength(2);
    for (const id of accepted) {
      const { directory, original } = await assetPaths(id);
      expect((await readdir(directory)).sort()).toEqual([
        'large.webp',
        'medium.webp',
        'thumb.webp',
      ]);
      await expect(access(original!)).resolves.toBeUndefined();
      // nginx runs as another user and serves public/ directly (design §7.4).
      if (process.platform !== 'win32') {
        expect((await stat(directory)).mode & 0o777).toBe(0o755);
      }
    }
    expect(await readdir(tempDirectory())).toEqual([]);
  });

  it('rejects an unauthorized context and removes Multer files before responding', async () => {
    const res = await upload(buyer.token).attach('files', jpeg, 'bad.jpg').expect(403);
    expect(res.body.code).toBe('ERR-AUTH-03');
    expect(await readdir(tempDirectory())).toEqual([]);
  });

  it('returns field errors and clears temporary files for an invalid context', async () => {
    const res = await upload(artisan.token, 'INVALID').attach('files', jpeg, 'fan.jpg').expect(400);
    expect(res.body).toMatchObject({
      code: 'ERR-MEDIA-01',
      details: { fields: [{ field: 'context' }] },
    });
    expect(await readdir(tempDirectory())).toEqual([]);
  });

  it('rejects batches larger than ten files without saving any of them', async () => {
    const count = await prisma.mediaAsset.count({ where: { uploaderId: artisan.id } });
    const req = upload(artisan.token);
    for (let i = 0; i < 11; i++) req.attach('files', jpeg, `fan-${i}.jpg`);
    const res = await req.expect(400);
    expect(res.body.code).toBe('ERR-MEDIA-03');
    expect(await prisma.mediaAsset.count({ where: { uploaderId: artisan.id } })).toBe(count);
    expect(await readdir(tempDirectory())).toEqual([]);
  });

  it('answers a malformed multipart body with 400 ERR-MEDIA-01, not 500', async () => {
    const res = await request(app)
      .post('/api/v1/media')
      .auth(artisan.token, { type: 'bearer' })
      .set('Content-Type', 'multipart/form-data; boundary=vcraft')
      .send(
        '--vcraft\r\nContent-Disposition: form-data; name="context"\r\n\r\nPRODUCT\r\n--vcraft\r\n' +
          'Content-Disposition: form-data; name="files"; filename="cut.jpg"\r\n\r\npartial',
      )
      .expect(400);
    expect(res.body.code).toBe('ERR-MEDIA-01');
    expect(await readdir(tempDirectory())).toEqual([]);
  });

  it('still answers 401 (not 400) when the token is invalid', async () => {
    const res = await request(app)
      .post('/api/v1/media')
      .auth('not-a-token', { type: 'bearer' })
      .field('context', 'PRODUCT')
      .attach('files', jpeg, 'fan.jpg')
      .expect(401);
    expect(res.body.code).toBe('ERR-AUTH-01');
  });

  it('returns 413 above the hard file size limit', async () => {
    const res = await upload(artisan.token)
      .attach('files', jpeg, 'first.jpg')
      .attach('files', Buffer.alloc(25 * 1024 * 1024 + 1), 'too-large.jpg')
      .expect(413);
    expect(res.body.code).toBe('ERR-MEDIA-02');
    expect(await readdir(tempDirectory())).toEqual([]);
  });

  it('reports the per-file size error at the hard limit and accepts small files', async () => {
    const res = await upload(artisan.token)
      .attach('files', Buffer.alloc(25 * 1024 * 1024), 'large.jpg')
      .attach('files', jpeg, 'small.jpg')
      .expect(200);
    expect(res.body.results).toMatchObject([
      { fileName: 'large.jpg', ok: false, error: { code: 'ERR-MEDIA-02' } },
      { fileName: 'small.jpg', ok: true },
    ]);
    expect(await readdir(tempDirectory())).toEqual([]);
  });

  it('saves RFQ PDFs privately and rejects them for product uploads', async () => {
    const data = Buffer.from('%PDF-1.4\n...');
    const rejected = await upload(artisan.token).attach('files', data, 'spec.pdf').expect(200);
    expect(rejected.body.results[0].error.code).toBe('ERR-MEDIA-09');
    const res = await upload(buyer.token, 'RFQ_ATTACHMENT')
      .attach('files', data, 'spec.pdf')
      .expect(200);
    const [result] = (res.body as Schema<'UploadResult'>).results;
    expect(result?.media).toMatchObject({
      kind: 'PDF',
      mimeType: 'application/pdf',
      url: `/api/v1/media/${result?.media?.id}/file`,
    });
    const { storageKey } = await prisma.mediaAsset.findUniqueOrThrow({
      where: { id: result!.media!.id },
    });
    await expect(access(pathsOf(storageKey, 'PRIVATE').pdf)).resolves.toBeUndefined();
  });

  it('allows Admin to read bid sample images only after the request is closed', async () => {
    const quote = await prisma.quoteRequest.create({
      data: {
        buyerId: buyer.id,
        title: `Media bid access ${randomUUID().slice(0, 8)}`,
        quantity: 20,
        description: 'A private bid sample access fixture.',
        bidDeadline: new Date(Date.now() + 86_400_000),
        bidClosesAt: new Date(Date.now() + 86_400_000),
        deliveryDeadline: new Date(Date.now() + 7 * 86_400_000),
        status: 'BIDDING',
        postedAt: new Date(),
      },
    });
    requestIds.push(quote.id);
    const bid = await prisma.bid.create({
      data: {
        quoteRequestId: quote.id,
        artisanId: artisan.id,
        versions: {
          create: {
            versionNo: 1,
            unitPrice: 1_000,
            quantity: 20,
            completionDate: new Date(Date.now() + 8 * 86_400_000),
          },
        },
      },
      include: { versions: true },
    });
    const versionId = bid.versions[0]!.id;
    const mediaId = await uploadImage('bid-sample.jpg', 'BID_SAMPLE');
    await withTx((tx) =>
      attach(tx, 'BID_VERSION', versionId, [{ mediaId }], {
        context: 'BID_SAMPLE',
        uploaderId: artisan.id,
        max: 5,
      }),
    );

    const path = `/api/v1/media/${mediaId}/thumb`;
    const beforeClose = await request(app)
      .get(path)
      .auth(admin.token, { type: 'bearer' })
      .expect(403);
    expect(beforeClose.body.code).toBe('ERR-MEDIA-06');

    await prisma.quoteRequest.update({ where: { id: quote.id }, data: { status: 'ACCEPTED' } });
    const afterClose = await request(app)
      .get(path)
      .auth(admin.token, { type: 'bearer' })
      .expect(200);
    expect(afterClose.headers['content-type']).toMatch(/^image\/webp/u);
    expect(afterClose.headers['cache-control']).toBe('private, no-store');
  });

  it('deletes only the caller’s unattached files', async () => {
    const id = await uploadImage();
    const { directory, original } = await assetPaths(id);
    const remove = (token: string, mediaId = id) =>
      request(app).delete(`/api/v1/media/${mediaId}`).auth(token, { type: 'bearer' });
    expect((await remove(buyer.token).expect(400)).body.code).toBe('ERR-MEDIA-10');
    expect((await remove(artisan.token, 'invalid').expect(400)).body.code).toBe('ERR-MEDIA-10');
    await remove(artisan.token).expect(204);
    await expect(access(directory)).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(access(original!)).rejects.toMatchObject({ code: 'ENOENT' });
    expect(await prisma.mediaAsset.findUnique({ where: { id } })).toBeNull();
  });

  it('replaces attachment order, protects shared media and clears removed references', async () => {
    const first = await uploadImage('first.jpg');
    const second = await uploadImage('second.jpg');
    const third = await uploadImage('third.jpg');
    const ownerId = randomUUID();
    const otherOwner = randomUUID();
    const opts = { context: 'PRODUCT', uploaderId: artisan.id, max: 3 } as const;
    const set = (
      items: Schema<'MediaInput'>[],
      options: { max: number; uploaderId: string } = opts,
    ) => withTx((tx) => attach(tx, 'PRODUCT', ownerId, items, { ...opts, ...options }));

    await set([{ mediaId: first, alt: 'Cánh quạt' }, { mediaId: second }, { mediaId: third }]);
    const listing = await listFor('PRODUCT', [ownerId, otherOwner]);
    expect(listing.get(ownerId)?.map(({ id }) => id)).toEqual([first, second, third]);
    expect(listing.get(ownerId)?.[0]?.alt).toBe('Cánh quạt');
    expect(listing.get(otherOwner)).toEqual([]);
    await request(app)
      .delete(`/api/v1/media/${first}`)
      .auth(artisan.token, { type: 'bearer' })
      .expect(400);

    await set([{ mediaId: third }, { mediaId: first }], { ...opts, uploaderId: buyer.id });
    expect((await listFor('PRODUCT', [ownerId])).get(ownerId)?.map(({ id }) => id)).toEqual([
      third,
      first,
    ]);
    expect(await prisma.mediaAsset.findUnique({ where: { id: second } })).toMatchObject({
      attachedAt: null,
    });

    await expect(
      set([{ mediaId: first }, { mediaId: third }], { ...opts, max: 1 }),
    ).rejects.toMatchObject({
      code: 'ERR-MEDIA-07',
    });
    // alt quá 150 ký tự → 400 chỉ đúng trường, không để Prisma lỗi 500 vì cột VarChar(150)
    await expect(set([{ mediaId: first, alt: 'a'.repeat(151) }])).rejects.toMatchObject({
      code: 'ERR-MEDIA-10',
      details: { fields: [{ field: 'images[0].alt' }] },
    });
    await expect(
      set([{ mediaId: second }], { ...opts, uploaderId: buyer.id }),
    ).rejects.toMatchObject({
      code: 'ERR-MEDIA-10',
    });
    await expect(set([{ mediaId: first }, { mediaId: first }])).rejects.toMatchObject({
      code: 'ERR-MEDIA-10',
    });
    await withTx((tx) => attach(tx, 'PRODUCT', otherOwner, [{ mediaId: first }], opts));
    await withTx((tx) => detachAll(tx, 'PRODUCT', ownerId));
    expect((await listFor('PRODUCT', [ownerId])).get(ownerId)).toEqual([]);
    expect(await prisma.mediaAsset.findUnique({ where: { id: first } })).toMatchObject({
      attachedAt: expect.any(Date),
    });
    expect(await prisma.mediaAsset.findUnique({ where: { id: third } })).toMatchObject({
      attachedAt: null,
    });
    await withTx((tx) => detachAll(tx, 'PRODUCT', otherOwner));
  });

  it('prepareProfileImages attaches private PROFILE assets in the caller transaction, discard after rollback', async () => {
    const fileOf = async (name: string) => {
      const filePath = path.join(uploadDir, `src-${randomUUID()}-${name}`);
      await sharp(jpeg).toFile(filePath);
      const { size } = await stat(filePath);
      return { originalname: name, path: filePath, size } as Express.Multer.File;
    };
    const ownerId = randomUUID();
    const images = await prepareProfileImages({
      workshopImages: [await fileOf('w1.jpg'), await fileOf('w2.jpg')],
      certificateImages: [await fileOf('c1.jpg')],
    });
    await withTx((tx) => images.attach(tx, artisan.id, ownerId));
    const attachments = await prisma.mediaAttachment.findMany({
      where: { ownerId },
      include: { media: true },
      orderBy: [{ ownerType: 'asc' }, { position: 'asc' }],
    });
    expect(attachments.map((a) => [a.ownerType, a.position, a.media.originalName])).toEqual([
      ['PROFILE_WORKSHOP', 0, 'w1.jpg'],
      ['PROFILE_WORKSHOP', 1, 'w2.jpg'],
      ['PROFILE_CERTIFICATE', 0, 'c1.jpg'],
    ]);
    for (const { media } of attachments) {
      expect(media).toMatchObject({
        context: 'PROFILE',
        visibility: 'PRIVATE',
        uploaderId: artisan.id,
      });
      expect(media.attachedAt).not.toBeNull();
    }

    // Transaction đăng ký lỗi → không có bản ghi; discard xóa tệp đã xử lý
    const failing = await prepareProfileImages({
      workshopImages: [await fileOf('w3.jpg')],
      certificateImages: [],
    });
    const failingOwner = randomUUID();
    let storageKey!: string;
    await expect(
      withTx(async (tx) => {
        await failing.attach(tx, artisan.id, failingOwner);
        const { media } = await tx.mediaAttachment.findFirstOrThrow({
          where: { ownerId: failingOwner },
          include: { media: true },
        });
        storageKey = media.storageKey;
        throw new Error('registration failed');
      }),
    ).rejects.toThrow('registration failed');
    const { directory, original } = pathsOf(storageKey, 'PRIVATE', 'jpg');
    await access(directory);
    await access(original!);
    await failing.discard();
    await expect(access(directory)).rejects.toMatchObject({ code: 'ENOENT' });
    await expect(access(original!)).rejects.toMatchObject({ code: 'ENOENT' });
    expect(await prisma.mediaAttachment.count({ where: { ownerId: failingOwner } })).toBe(0);
    expect(await prisma.mediaAsset.count({ where: { originalName: 'w3.jpg' } })).toBe(0);
  });

  it('claims FK images, protects referenced assets from cleanup, and releases them after unlinking', async () => {
    const orphan = await uploadImage('orphan.jpg');
    const cover = await uploadImage('cover.jpg', 'SHOWROOM');
    const { directory } = await assetPaths(orphan);
    const coverFiles = await assetPaths(cover);
    const opts = { context: 'SHOWROOM', uploaderId: artisan.id } as const;
    await expect(
      withTx((tx) => claim(tx, cover, { ...opts, uploaderId: buyer.id })),
    ).rejects.toMatchObject({
      code: 'ERR-MEDIA-10',
    });
    const showroom = await withTx(async (tx) => {
      await claim(tx, cover, opts);
      await claim(tx, cover, opts);
      return tx.showroom.create({
        data: {
          ownerId: artisan.id,
          coverImageId: cover,
          contactPhone: '0900000000',
          name: 'Test showroom',
        },
      });
    });
    expect(await prisma.mediaAsset.findUnique({ where: { id: cover } })).toMatchObject({
      attachedAt: expect.any(Date),
    });
    await withTx((tx) => release(tx, cover));
    expect(await prisma.mediaAsset.findUnique({ where: { id: cover } })).toMatchObject({
      attachedAt: expect.any(Date),
    });
    await prisma.mediaAsset.updateMany({
      where: { id: { in: [orphan, cover] } },
      data: { createdAt: new Date(Date.now() - 25 * 3600_000), attachedAt: null },
    });
    await cleanupMedia();
    expect(await prisma.mediaAsset.findUnique({ where: { id: orphan } })).toBeNull();
    await expect(access(directory)).rejects.toMatchObject({ code: 'ENOENT' });
    expect(await prisma.mediaAsset.findUnique({ where: { id: cover } })).not.toBeNull();
    await expect(access(coverFiles.directory)).resolves.toBeUndefined();
    await withTx(async (tx) => {
      await claim(tx, cover, opts);
      await tx.showroom.update({ where: { id: showroom.id }, data: { coverImageId: null } });
      await release(tx, cover);
      await release(tx, randomUUID());
    });
    expect(await prisma.mediaAsset.findUnique({ where: { id: cover } })).toMatchObject({
      attachedAt: null,
    });
  });
});
