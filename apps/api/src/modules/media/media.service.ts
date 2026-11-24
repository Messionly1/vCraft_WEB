import { randomUUID } from 'node:crypto';
import { chmod, copyFile, mkdtemp, readFile, rename, rm, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { type AttachmentOwnerType, type MediaContext, type Prisma } from '@prisma/client';
import { z } from 'zod';
import type { Schema } from '../../contract';
import type { AuthUser } from '../../shared/auth/types';
import type { Tx } from '../../shared/db/prisma';
import { withTx } from '../../shared/db/tx';
import { AppError } from '../../shared/http/errors';
import type { AttachOptions, ClaimOptions, ImageRef, MediaInput } from './index';
import { decideMediaAccess } from './media.access';
import { mediaErrors } from './media.errors';
import { toFileRef, toImageRef } from './media.mapper';
import {
  inspectFile,
  makeVariants,
  MAX_FILE_SIZE,
  runPool,
  withImageGate,
} from './media.processing';
import * as repository from './media.repository';
import {
  ensureDir,
  hasSafeAssetParents,
  listAssetFileCandidates,
  listTempFiles,
  pathsOf,
  removeAssetFiles,
  storageKeyOf,
  tempDirectory,
} from './media.storage';

const guid = z.guid();
const HOUR_MS = 3600_000;
const MAX_ALT_LENGTH = 150; // MediaAttachment.alt VarChar(150), MediaInput.alt maxLength 150
const PUBLIC_CONTEXTS = new Set<MediaContext>(['SHOWROOM', 'PRODUCT', 'MILESTONE']);

/** Ai được tải theo ngữ cảnh (FR-MEDIA-01). Dùng cả ở fileFilter của Multer để từ chối trước khi ghi tệp. */
export function canUpload(user: AuthUser, context: MediaContext): boolean {
  const approved = user.role === 'ARTISAN' && user.profileStatus === 'APPROVED';
  switch (context) {
    case 'NEWS':
      return user.role === 'ADMIN';
    case 'PROFILE':
      return (
        user.role === 'ADMIN' ||
        (user.role === 'ARTISAN' &&
          (user.profileStatus === 'PENDING' || user.profileStatus === 'REJECTED'))
      );
    case 'RFQ_ATTACHMENT':
      return user.role === 'BUYER';
    case 'MESSAGE':
      return user.role === 'BUYER' || approved;
    default:
      return approved;
  }
}

/**
 * Thông điệp cho lỗi của CẢ lần tải (không gắn với một tệp nào). Thông điệp trong media.errors.ts có
 * `{tên tệp}` nên không dùng được ở đây (sẽ ra "Tệp  vượt quá…").
 */
export const UPLOAD_REQUEST_MESSAGES = {
  tooLarge: 'Có tệp vượt quá giới hạn tải lên nên cả lần tải bị từ chối. Mỗi ảnh tối đa 10 MB.',
  invalid: 'Yêu cầu tải lên chưa hợp lệ: cần chọn từ 1 đến 10 tệp và ngữ cảnh hợp lệ.',
} as const;

export function fileMessage(code: keyof typeof mediaErrors.messages, fileName: string): string {
  return mediaErrors.messages[code].replace('{tên tệp}', () => fileName);
}

type StoredFile = Omit<Prisma.MediaAssetUncheckedCreateInput, 'uploaderId' | 'attachedAt'> & {
  id: string;
  storageKey: string;
};
type StoreResult =
  { ok: true; asset: StoredFile } | { ok: false; code: keyof typeof mediaErrors.messages };

/**
 * Kiểm tra + xử lý + ghi tệp xuống đĩa cho MỘT tệp, CHƯA ghi bản ghi MediaAsset.
 * Dùng chung cho uploadMedia (ghi bản ghi ngay) và prepareProfileImages (ghi trong transaction đăng ký).
 * Lỗi thì đã tự dọn phần tệp đã ghi.
 */
async function storeFile(context: MediaContext, file: Express.Multer.File): Promise<StoreResult> {
  const fileName = file.originalname;
  const id = randomUUID();
  const createdAt = new Date();
  const storageKey = storageKeyOf(id, createdAt);
  const visibility = PUBLIC_CONTEXTS.has(context) ? 'PUBLIC' : 'PRIVATE';
  let staging: string | undefined;
  let hasAssetFiles = false;
  try {
    // Nhận cả tệp Multer diskStorage (`path`) lẫn memoryStorage (`buffer`). Đọc tệp đúng một lần;
    // tệp vượt 10 MB thì không đọc: inspectFile từ chối theo kích thước.
    const inMemory = Buffer.isBuffer(file.buffer);
    const source = inMemory
      ? file.buffer
      : file.size <= MAX_FILE_SIZE
        ? await readFile(file.path)
        : file.path;
    const inspected = await inspectFile(source, file.size, context);
    if (!inspected.ok) return { ok: false, code: inspected.code };
    const saveOriginal = (target: string) =>
      inMemory ? writeFile(target, file.buffer) : copyFile(file.path, target);

    const ext = inspected.kind === 'IMAGE' ? inspected.ext : undefined;
    const locations = pathsOf(storageKey, visibility, ext);
    let dimensions: { width: number; height: number } | undefined;
    hasAssetFiles = true;
    if (locations.original) {
      // Không giả định thư mục tmp đã có (Multer của uploadMedia tạo nó; module khác gọi thì có thể chưa có)
      await ensureDir(tempDirectory());
      staging = await mkdtemp(path.join(tempDirectory(), 'variants-'));
      const pixels = inspected.kind === 'IMAGE' ? inspected.pixels : 0;
      const outDir = staging;
      dimensions = await withImageGate(pixels, () => makeVariants(source, outDir));
      await ensureDir(path.dirname(locations.original));
      await saveOriginal(locations.original);
      // mkdtemp creates the folder as 0700. In the demo nginx (another user) serves public/
      // directly (design §7.4), so public variants must be world-readable before they appear.
      if (visibility === 'PUBLIC') await chmod(outDir, 0o755);
      await ensureDir(path.dirname(locations.directory));
      await rename(staging, locations.directory);
      staging = undefined;
    } else {
      await ensureDir(locations.directory);
      await saveOriginal(locations.pdf);
    }
    return {
      ok: true,
      asset: {
        id,
        createdAt,
        storageKey,
        context,
        visibility,
        kind: inspected.kind,
        originalName: [...fileName].slice(0, 150).join(''),
        mimeType: inspected.mime,
        sizeBytes: file.size,
        ...dimensions,
      },
    };
  } catch (error) {
    console.warn('[media] processing failed', id, error);
    if (hasAssetFiles) {
      await removeAssetFiles(storageKey).catch((err: unknown) =>
        console.warn('[media] failed upload cleanup', id, err),
      );
    }
    return { ok: false, code: 'ERR-MEDIA-08' };
  } finally {
    if (staging) {
      await rm(staging, { recursive: true, force: true }).catch((err: unknown) =>
        console.warn('[media] staging cleanup', id, err),
      );
    }
  }
}

async function processUpload(
  userId: string,
  context: MediaContext,
  file: Express.Multer.File,
): Promise<Schema<'UploadFileResult'>> {
  const fileName = file.originalname;
  const fail = (code: keyof typeof mediaErrors.messages): Schema<'UploadFileResult'> => ({
    fileName,
    ok: false,
    error: { code, message: fileMessage(code, fileName) },
  });
  const stored = await storeFile(context, file);
  if (!stored.ok) return fail(stored.code);
  try {
    const asset = await repository.createAsset({
      ...stored.asset,
      uploaderId: userId,
      attachedAt: null,
    });
    return { fileName, ok: true, media: toFileRef(asset) };
  } catch (error) {
    console.warn('[media] upload failed', stored.asset.id, error);
    await removeAssetFiles(stored.asset.storageKey).catch((err: unknown) =>
      console.warn('[media] failed upload cleanup', stored.asset.id, err),
    );
    return fail('ERR-MEDIA-08');
  }
}

const MAX_PROFILE_IMAGES = 5; // RegisterArtisanForm: workshopImages 1–5, certificateImages 0–5

export interface ProfileImageFiles {
  workshopImages: Express.Multer.File[];
  certificateImages: Express.Multer.File[];
}

export interface PreparedProfileImages {
  /**
   * Ghi MediaAsset (context PROFILE, ảnh kín, `attachedAt = now`) và MediaAttachment PROFILE_WORKSHOP /
   * PROFILE_CERTIFICATE theo đúng thứ tự gửi lên, TRONG transaction đăng ký của ADM. Chỉ gọi được một lần.
   */
  attach(tx: Tx, uploaderId: string, ownerId: string): Promise<void>;
  /**
   * Xóa các tệp đã xử lý. CHỈ gọi khi transaction đăng ký lỗi / rollback (trước khi commit): gọi sau commit sẽ
   * xóa tệp mà các dòng đã commit đang trỏ tới. Gọi nhiều lần không lỗi; tệp xóa không được thì ghi log.
   */
  discard(): Promise<void>;
}

/**
 * Ảnh hồ sơ gửi cùng form đăng ký Artisan khi CHƯA đăng nhập (FR-ADM-01, AS-SRS-20). Xử lý cả lô TRƯỚC khi
 * mở transaction (chưa có user nên chưa ghi được MediaAsset). Có tệp không đạt → dọn cả lô rồi ném lỗi của tệp
 * lỗi đầu tiên (ERR-MEDIA-01 / 02 / 05 / 08 / 09, có tên tệp); `details.fields` liệt kê MỌI tệp lỗi kèm lý do
 * (BRULE-55). Quá 5 ảnh mỗi nhóm → ERR-MEDIA-07.
 *
 * ADM tự kiểm tra "ít nhất 1 ảnh xưởng" (ERR-ADM-05) trước khi gọi; hàm này nhận cả danh sách rỗng.
 *
 * Tệp được ghi ra đĩa trước khi có dòng MediaAsset: tiến trình chết giữa prepare và commit có thể để lại tệp
 * mồ côi mà `cleanupOrphans` (duyệt theo DB) không thấy. Việc quét đĩa để dọn các tệp này để sau.
 *
 *   const images = await media.prepareProfileImages({ workshopImages, certificateImages });
 *   try {
 *     await withTx(async (tx) => {
 *       const user = …; const submission = …;
 *       await images.attach(tx, user.id, submission.id);
 *     });
 *   } catch (error) {
 *     await images.discard(); // transaction lỗi → không để lại tệp mồ côi
 *     throw error;
 *   }
 */
export async function prepareProfileImages(
  files: ProfileImageFiles,
): Promise<PreparedProfileImages> {
  const { workshopImages, certificateImages } = files;
  if (workshopImages.length > MAX_PROFILE_IMAGES || certificateImages.length > MAX_PROFILE_IMAGES) {
    throw mediaErrors.create('ERR-MEDIA-07', { params: { n: MAX_PROFILE_IMAGES } });
  }

  const all = [...workshopImages, ...certificateImages];
  const results = await runPool(all, 3, (file) => storeFile('PROFILE', file));
  const stored = results.flatMap((result) => (result.ok ? [result.asset] : []));
  let discarded = false;
  const discard = async () => {
    if (discarded) return;
    discarded = true;
    const removals = await Promise.allSettled(
      stored.map(({ storageKey }) => removeAssetFiles(storageKey)),
    );
    for (const [index, removal] of removals.entries()) {
      if (removal.status === 'rejected') {
        console.warn(
          '[media] profile image cleanup failed',
          stored[index]!.storageKey,
          removal.reason,
        );
      }
    }
  };

  const fields = results.flatMap((result, index) => {
    if (result.ok) return [];
    const fileName = all[index]!.originalname;
    return [
      {
        fileName,
        code: result.code,
        message: fileMessage(result.code, fileName),
        field: index < workshopImages.length ? 'workshopImages' : 'certificateImages',
      },
    ];
  });
  const [firstFailure] = fields;
  if (firstFailure) {
    await discard();
    throw new AppError(firstFailure.code, firstFailure.message, { fields });
  }

  let attached = false;
  return {
    async attach(tx, uploaderId, ownerId) {
      if (attached || discarded) {
        throw new Error('prepareProfileImages: attach called twice or after discard');
      }
      attached = true;
      const now = new Date();
      await repository.createAssets(
        tx,
        stored.map((asset) => ({ ...asset, uploaderId, attachedAt: now })),
      );
      await repository.createAttachments(tx, [
        ...stored.slice(0, workshopImages.length).map((asset, position) => ({
          ownerType: 'PROFILE_WORKSHOP' as const,
          ownerId,
          mediaId: asset.id,
          position,
        })),
        ...stored.slice(workshopImages.length).map((asset, position) => ({
          ownerType: 'PROFILE_CERTIFICATE' as const,
          ownerId,
          mediaId: asset.id,
          position,
        })),
      ]);
    },
    discard,
  };
}

export async function uploadFiles(
  user: AuthUser,
  context: MediaContext,
  files: Express.Multer.File[],
): Promise<Schema<'UploadFileResult'>[]> {
  if (!canUpload(user, context)) {
    throw new AppError('ERR-AUTH-03', 'Bạn không có quyền thực hiện thao tác này.');
  }
  return runPool(files, 3, (file) => processUpload(user.id, context, file));
}

function pdfDisposition(name: string): string {
  const fallback = name.replace(/[^ -~]|["\\%]/gu, '_');
  const encoded = encodeURIComponent(name).replace(
    /['()*]/g,
    (char) => `%${char.charCodeAt(0).toString(16).toUpperCase()}`,
  );
  return `attachment; filename="${fallback}"; filename*=UTF-8''${encoded}`;
}

export async function resolveProtectedMedia(params: unknown, viewer: AuthUser | undefined) {
  const decision = await decideMediaAccess(params, viewer, repository.findProtectedAsset);
  if (!decision) throw mediaErrors.create('ERR-MEDIA-06');

  const { asset, variant, publicCache } = decision;
  const { directory, pdf } = pathsOf(asset.storageKey, asset.visibility);
  const isPdf = variant === 'file';
  return {
    path: isPdf ? pdf : path.join(directory, `${variant}.webp`),
    contentType: isPdf ? 'application/pdf' : 'image/webp',
    disposition: isPdf ? pdfDisposition(asset.originalName) : undefined,
    cacheControl: publicCache ? 'public, max-age=300' : 'private, no-store',
  };
}

async function removeUnreferencedAsset(
  id: string,
  filter: Prisma.MediaAssetWhereInput,
): Promise<boolean> {
  // Xóa bản ghi trong transaction trước, xóa tệp SAU khi commit: transaction lỗi thì tệp vẫn còn nguyên,
  // xóa tệp lỗi thì chỉ để lại tệp rác (không có bản ghi trỏ tới ảnh đã mất). Không giữ khóa dòng khi đụng đĩa.
  // Retry-safe: callback chỉ đụng DB qua tx; xóa file nằm sau khi transaction đã commit.
  const storageKey = await withTx(async (tx) => {
    await repository.lockAssets(tx, [id]);
    const asset = await repository.findUnreferencedAsset(tx, id, filter);
    if (!asset) return null;
    await repository.deleteAsset(tx, id);
    return asset.storageKey;
  });
  if (storageKey === null) return false;
  await removeAssetFiles(storageKey).catch((error: unknown) =>
    console.warn('[media] file cleanup after delete failed', id, error),
  );
  return true;
}

export async function deleteUnattached(userId: string, mediaId: string): Promise<void> {
  if (
    !guid.safeParse(mediaId).success ||
    !(await removeUnreferencedAsset(mediaId, { uploaderId: userId }))
  ) {
    throw mediaErrors.create('ERR-MEDIA-10');
  }
}

export async function attach(
  tx: Tx,
  ownerType: AttachmentOwnerType,
  ownerId: string,
  items: MediaInput[],
  opts: AttachOptions,
): Promise<void> {
  if (items.length > opts.max)
    throw mediaErrors.create('ERR-MEDIA-07', { params: { n: opts.max } });
  // Lớp phòng thủ: module gọi đã kiểm MediaInput.alt ≤ 150 bằng Zod, nhưng nếu lọt thì cột VarChar(150)
  // làm Prisma lỗi 500. Trả 400 chỉ đúng trường thay vì để lỗi DB.
  const tooLong = items.flatMap((item, i) =>
    item.alt && item.alt.length > MAX_ALT_LENGTH
      ? [
          {
            field: `images[${i}].alt`,
            code: 'too_big',
            message: `Mô tả ảnh tối đa ${MAX_ALT_LENGTH} ký tự.`,
          },
        ]
      : [],
  );
  if (tooLong.length) {
    throw mediaErrors.create('ERR-MEDIA-10', { details: { fields: tooLong } });
  }
  const attachments = items.map((item, position) => ({
    ownerType,
    ownerId,
    mediaId: item.mediaId.toLowerCase(),
    position,
    alt: item.alt?.trim() || null,
  }));
  const mediaIds = attachments.map(({ mediaId }) => mediaId);
  if (
    new Set(mediaIds).size !== mediaIds.length ||
    mediaIds.some((id) => !guid.safeParse(id).success)
  ) {
    throw mediaErrors.create('ERR-MEDIA-10');
  }

  await repository.lockOwner(tx, ownerType, ownerId);
  const oldIds = new Set(await repository.findAttachedIds(tx, ownerType, ownerId));
  await repository.lockAssets(tx, [...new Set([...oldIds, ...mediaIds])]);
  const assets = await repository.findAssets(tx, mediaIds);
  if (
    assets.length !== mediaIds.length ||
    assets.some(
      (asset) =>
        asset.context !== opts.context ||
        (asset.uploaderId !== opts.uploaderId && !oldIds.has(asset.id)),
    )
  ) {
    throw mediaErrors.create('ERR-MEDIA-10');
  }

  await repository.deleteAttachments(tx, ownerType, ownerId);
  if (mediaIds.length > 0) {
    await repository.createAttachments(tx, attachments);
    await repository.markAttached(tx, mediaIds);
  }
  await repository.clearUnreferenced(
    tx,
    [...oldIds].filter((id) => !mediaIds.includes(id)),
  );
}

export async function detachAll(
  tx: Tx,
  ownerType: AttachmentOwnerType,
  ownerId: string,
): Promise<void> {
  await repository.lockOwner(tx, ownerType, ownerId);
  const oldIds = await repository.findAttachedIds(tx, ownerType, ownerId);
  await repository.lockAssets(tx, oldIds);
  await repository.deleteAttachments(tx, ownerType, ownerId);
  await repository.clearUnreferenced(tx, oldIds);
}

/**
 * Nhận một ảnh gắn bằng KHÓA NGOẠI (Showroom.coverImageId, ShowroomArtisan.portraitImageId, Certificate.imageId)
 * thay vì MediaAttachment: kiểm ảnh tồn tại, là ảnh, đúng `context`, do `uploaderId` tải → `attachedAt = now`.
 * Gọi lại khi đã claim thì không lỗi. Sai → ERR-MEDIA-10.
 */
export async function claim(tx: Tx, mediaId: string, opts: ClaimOptions): Promise<void> {
  if (!guid.safeParse(mediaId).success || !(await repository.claimImage(tx, mediaId, opts))) {
    throw mediaErrors.create('ERR-MEDIA-10');
  }
}

/**
 * Trả lại ảnh khóa ngoại CŨ khi thay hoặc xóa: `attachedAt = NULL` nếu ảnh không còn được tham chiếu ở đâu,
 * để job cleanupMedia dọn sau 24 giờ.
 *
 * ⚠️ THỨ TỰ BẮT BUỘC, trong CÙNG transaction: đổi / xóa khóa ngoại TRƯỚC, rồi mới gọi `release(oldId)`.
 * Gọi ngược lại thì lúc kiểm tra ảnh vẫn đang được tham chiếu, nên không được trả lại và không bao giờ bị dọn.
 *
 *   await media.claim(tx, newId, { context: 'SHOWROOM', uploaderId });   // 1. nhận ảnh mới
 *   await tx.showroom.update({ where: { id }, data: { coverImageId: newId } }); // 2. đổi khóa ngoại
 *   if (oldId) await media.release(tx, oldId);                            // 3. trả ảnh cũ
 */
export async function release(tx: Tx, mediaId: string): Promise<void> {
  if (!guid.safeParse(mediaId).success) return;
  await repository.lockAssets(tx, [mediaId]);
  await repository.clearUnreferenced(tx, [mediaId]);
}

export async function listFor(
  ownerType: AttachmentOwnerType,
  ownerIds: string[],
): Promise<Map<string, ImageRef[]>> {
  const normalizedIds = [
    ...new Set(ownerIds.filter((id) => guid.safeParse(id).success).map((id) => id.toLowerCase())),
  ];
  const images = new Map(normalizedIds.map((id): [string, ImageRef[]] => [id, []]));
  if (normalizedIds.length > 0) {
    for (const row of await repository.findImages(ownerType, normalizedIds)) {
      images.get(row.ownerId)?.push(toImageRef(row));
    }
  }
  return new Map(ownerIds.map((id) => [id, images.get(id.toLowerCase()) ?? []]));
}

export async function cleanupOrphans(): Promise<void> {
  const before = new Date(Date.now() - 24 * HOUR_MS);
  for (const { id } of await repository.findOrphans(before)) {
    try {
      await removeUnreferencedAsset(id, { attachedAt: null, createdAt: { lt: before } });
    } catch (error) {
      console.warn('[media] orphan cleanup failed', id, error);
    }
  }
}

export async function sweepOrphanFiles(now = new Date()): Promise<{ removed: number }> {
  const cutoff = now.getTime() - 24 * HOUR_MS;
  const batchSize = 500;
  let removed = 0;

  for await (const { month, candidates } of listAssetFileCandidates(cutoff)) {
    for (let offset = 0; offset < candidates.length; offset += batchSize) {
      const batch = candidates.slice(offset, offset + batchSize);
      const ids = [...new Set(batch.map(({ id }) => id))];
      let existing: Set<string>;
      try {
        existing = new Set((await repository.findExistingAssetIds(ids)).map(({ id }) => id));
      } catch (error) {
        console.warn('[media] orphan file sweep failed', month, error);
        continue;
      }

      for (const { id, storageKey } of batch) {
        if (existing.has(id)) continue;
        try {
          if (!(await hasSafeAssetParents(storageKey))) {
            console.warn('[media] orphan file sweep skipped unsafe parents', storageKey);
            continue;
          }
          await removeAssetFiles(storageKey);
          removed++;
        } catch (error) {
          console.warn('[media] orphan file sweep failed', storageKey, error);
        }
      }
    }
  }

  for await (const { filePath, recursive } of listTempFiles(cutoff)) {
    try {
      await rm(filePath, { force: true, recursive });
      removed++;
    } catch (error) {
      console.warn('[media] orphan file sweep failed', filePath, error);
    }
  }

  return { removed };
}
