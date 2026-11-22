import type { Prisma, Showroom } from '@prisma/client';
import type { Schema } from '../../contract';
import type { Tx } from '../../shared/db/prisma';
import { lockRow, withTx } from '../../shared/db/tx';
import { AppError } from '../../shared/http/errors';
import { PAGE_SIZE, skipTake, toPage } from '../../shared/http/pagination';
import { sysErrors } from '../../shared/http/sys.errors';
import { cached, hashQuery, invalidate, invalidatePrefix } from '../../shared/redis/cache';
import { vnDate } from '../../shared/time/vn';
import * as auth from '../auth';
import * as media from '../media';
import * as prod from '../prod';
import { listRecentBatches } from '../qr';
import { showErrors } from './show.errors';
import { isInsideVillage } from './show.geo';
import {
  isShowroomOpen,
  missingForPublish,
  toCertificate,
  toMyShowroom,
  toShowroomCard,
  toShowroomPublic,
} from './show.mapper';
import * as repository from './show.repository';
import { idSchema, type ListShowroomsQuery } from './show.schemas';
import { slugify, withSuffix } from './show.slug';

const MAX_ARTISANS = 10;
const MAX_CERTIFICATES = 10;
const MAX_GALLERY_IMAGES = 30;
const MAX_CATEGORIES = 6;
const MAX_STAGES = 9;

export async function listShowrooms(query: ListShowroomsQuery) {
  if (!(await repository.arePublicFiltersValid(query.categoryId, query.stageId))) {
    throw showErrors.create('ERR-SHOW-10');
  }
  const key = `cache:showrooms:${hashQuery(query)}`;
  const size = PAGE_SIZE.showrooms;
  const load = async () => {
    const { rows, total } = await repository.listPublicShowrooms(query, skipTake(query.page, size));
    return toPage(rows.map(toShowroomCard), total, query.page, size);
  };
  const directory = await cached(key, load);
  // Trạng thái hộ có thể thay đổi ở ngoài module SHOW.
  if (await repository.hasPublicShowrooms(directory.items.map(({ id }) => id))) return directory;
  await invalidate(key);
  return load();
}

export async function getShowroom(slug: string) {
  // Luôn kiểm tra quyền hiển thị, kể cả khi nội dung còn trong Redis.
  if (!(await repository.findPublicShowroom(slug))) throw showErrors.create('ERR-SHOW-06');
  const showroom = await cached(`cache:showroom:${slug}`, async () => {
    const row = await repository.findPublicDetails(slug);
    if (!row) throw showErrors.create('ERR-SHOW-06');
    const [gallery, collection, recentBatches] = await Promise.all([
      media.listFor('SHOWROOM_GALLERY', [row.id]),
      prod.listShowroomCollection(row.id),
      listRecentBatches({ showroomId: row.id }),
    ]);
    return toShowroomPublic(row, gallery.get(row.id) ?? [], collection, recentBatches);
  });
  return { ...showroom, isOpenNow: isShowroomOpen(showroom.openingHours) };
}

const publishLabels = {
  name: 'tên hộ',
  coverImage: 'ảnh bìa',
  story: 'câu chuyện làm nghề',
  address: 'địa chỉ',
  location: 'tọa độ',
};

export interface ShowroomScope {
  showroomId: string;
  userId: string;
}

interface Change<T> {
  result: T;
  // null khi thao tác không thay đổi trạng thái và không cần tăng version.
  data?: Prisma.ShowroomUpdateInput | null;
  releaseImages?: string[];
  mapPinsChanged?: boolean;
}

async function changeShowroom<T>(
  showroomId: string,
  change: (tx: Tx, showroom: Showroom) => Promise<Change<T>>,
): Promise<T> {
  const { result, cacheKeys, directoryChanged } = await withTx(async (tx) => {
    if (!(await lockRow(tx, 'Showroom', showroomId))) throw sysErrors.create('ERR-SYS-01');
    const showroom = await repository.findShowroom(tx, showroomId);
    if (!showroom) throw sysErrors.create('ERR-SYS-01');

    const mutation = await change(tx, showroom);
    if (mutation.data === null) {
      return { result: mutation.result, cacheKeys: [], directoryChanged: false };
    }
    const updated = await repository.updateShowroom(tx, showroomId, mutation.data ?? {});
    for (const id of [...new Set(mutation.releaseImages)].sort()) await media.release(tx, id);
    const cacheKeys: string[] = [];
    if (updated.slug) cacheKeys.push(`cache:showroom:${updated.slug}`);
    if (
      updated.status === 'PUBLISHED' &&
      (mutation.mapPinsChanged || showroom.status !== 'PUBLISHED')
    ) {
      cacheKeys.push('cache:map:pins');
    }
    return {
      result: mutation.result,
      cacheKeys,
      directoryChanged:
        updated.status === 'PUBLISHED' &&
        (showroom.status !== 'PUBLISHED' ||
          mutation.data?.name !== undefined ||
          mutation.data?.coverImage !== undefined ||
          mutation.data?.categories !== undefined ||
          mutation.data?.stages !== undefined ||
          mutation.data?.acceptsVisitors !== undefined),
    };
  });
  if (cacheKeys.length) await invalidate(...cacheKeys);
  if (directoryChanged) await invalidatePrefix('cache:showrooms:');
  return result;
}

function limitError(n: number): AppError {
  return showErrors.create('ERR-SHOW-09', { params: { n } });
}

function cannotClear(field: keyof typeof publishLabels): AppError {
  const message = showErrors.messages['ERR-SHOW-08'].replace('{tên trường}', publishLabels[field]);
  return new AppError('ERR-SHOW-08', message);
}

function invalidField(field: string, message: string): AppError {
  return showErrors.create('ERR-SHOW-01', {
    details: { fields: [{ field, code: 'ERR-SHOW-01', message }] },
  });
}

export async function loadMyShowroom(showroomId: string): Promise<Schema<'MyShowroom'>> {
  const row = await repository.findDetails(showroomId);
  if (!row) throw sysErrors.create('ERR-SYS-01');
  const [gallery, featuredProductIds, collectionProductIds] = await Promise.all([
    media.listFor('SHOWROOM_GALLERY', [showroomId]),
    prod.listFeaturedProductIds(showroomId),
    prod.listCollectionProductIds(showroomId),
  ]);
  return toMyShowroom(row, gallery.get(showroomId) ?? [], {
    featuredProductIds,
    collectionProductIds,
  });
}

export async function setShowroomCollection(
  scope: ShowroomScope,
  input: Schema<'CollectionInput'>,
) {
  if (input.featuredProductIds.length > 6) throw showErrors.create('ERR-SHOW-05');
  await changeShowroom(scope.showroomId, async (tx) => {
    if (!(await prod.setShowroomProductOrder(tx, scope.showroomId, input))) {
      throw showErrors.create('ERR-SHOW-07');
    }
    return { result: undefined };
  });
  return loadMyShowroom(scope.showroomId);
}

export async function updateMyShowroom(scope: ShowroomScope, input: Schema<'UpdateShowroomInput'>) {
  const { version, artisans, coverImageId, ...fields } = input;
  await changeShowroom(scope.showroomId, async (tx, showroom) => {
    if (version !== showroom.version) throw sysErrors.create('ERR-SYS-04');
    if (artisans && artisans.length > MAX_ARTISANS) throw limitError(MAX_ARTISANS);
    if (showroom.status === 'PUBLISHED') {
      if (coverImageId === null) throw cannotClear('coverImage');
      if (fields.story === null) throw cannotClear('story');
      if (fields.address === null) throw cannotClear('address');
    }

    const data: Prisma.ShowroomUpdateInput = fields;
    const releaseImages: string[] = [];
    const claimOptions = { context: 'SHOWROOM', uploaderId: scope.userId } as const;
    if (coverImageId !== undefined && coverImageId !== showroom.coverImageId) {
      if (coverImageId) await media.claim(tx, coverImageId, claimOptions);
      data.coverImage = coverImageId ? { connect: { id: coverImageId } } : { disconnect: true };
      if (showroom.coverImageId) releaseImages.push(showroom.coverImageId);
    }

    if (artisans) {
      const portraits = new Set(
        artisans.flatMap(({ portraitImageId }) => (portraitImageId ? [portraitImageId] : [])),
      );
      for (const id of [...portraits].sort()) await media.claim(tx, id, claimOptions);
      const oldPortraits = await repository.replaceArtisans(
        tx,
        scope.showroomId,
        artisans.map(({ name, bio, portraitImageId }, sortOrder) => ({
          name,
          bio,
          portraitImageId,
          sortOrder,
        })),
      );
      releaseImages.push(...oldPortraits.filter((id) => !portraits.has(id)));
    }
    const mapPinsChanged =
      (fields.name !== undefined && fields.name !== showroom.name) ||
      (fields.contactPhone !== undefined && fields.contactPhone !== showroom.contactPhone) ||
      data.coverImage !== undefined;
    return { data, releaseImages, mapPinsChanged, result: undefined };
  });
  return loadMyShowroom(scope.showroomId);
}

function certificateData(input: Schema<'CertificateInput'>) {
  const { name, imageId = null, issuer = null, issuedYear = null } = input;
  const currentYear = Number(vnDate().slice(0, 4));
  if (issuedYear != null && issuedYear > currentYear) {
    throw invalidField('issuedYear', `Năm cấp không được sau năm ${currentYear}.`);
  }
  return { name, imageId, issuer, issuedYear };
}

export async function addShowroomCertificate(
  scope: ShowroomScope,
  input: Schema<'CertificateInput'>,
) {
  const data = certificateData(input);
  return changeShowroom(scope.showroomId, async (tx) => {
    if ((await repository.countCertificates(tx, scope.showroomId)) >= MAX_CERTIFICATES) {
      throw limitError(MAX_CERTIFICATES);
    }
    if (data.imageId)
      await media.claim(tx, data.imageId, { context: 'SHOWROOM', uploaderId: scope.userId });
    const certificate = await repository.createCertificate(tx, {
      ...data,
      showroomId: scope.showroomId,
    });
    return { result: toCertificate(certificate) };
  });
}

async function requireCertificate(tx: Tx, showroomId: string, certificateId: string) {
  if (!idSchema.safeParse(certificateId).success) throw sysErrors.create('ERR-SYS-01');
  const row = await repository.findCertificate(tx, showroomId, certificateId);
  if (!row) throw sysErrors.create('ERR-SYS-01');
  return row;
}

export async function updateShowroomCertificate(
  scope: ShowroomScope,
  certificateId: string,
  input: Schema<'CertificateInput'>,
) {
  return changeShowroom(scope.showroomId, async (tx) => {
    const current = await requireCertificate(tx, scope.showroomId, certificateId);
    const data = certificateData(input);
    const changedImage = current.imageId !== data.imageId;
    if (changedImage && data.imageId) {
      await media.claim(tx, data.imageId, { context: 'SHOWROOM', uploaderId: scope.userId });
    }
    const certificate = await repository.updateCertificate(tx, current.id, data);
    return {
      result: toCertificate(certificate),
      releaseImages: changedImage && current.imageId ? [current.imageId] : [],
    };
  });
}

export async function deleteShowroomCertificate(scope: ShowroomScope, certificateId: string) {
  await changeShowroom(scope.showroomId, async (tx) => {
    const current = await requireCertificate(tx, scope.showroomId, certificateId);
    await repository.deleteCertificate(tx, current.id);
    return { result: undefined, releaseImages: current.imageId ? [current.imageId] : [] };
  });
}

export async function setShowroomGallery(scope: ShowroomScope, { images }: Schema<'GalleryInput'>) {
  if (images.length > MAX_GALLERY_IMAGES) throw limitError(MAX_GALLERY_IMAGES);
  await changeShowroom(scope.showroomId, async (tx) => {
    await media.attach(tx, 'SHOWROOM_GALLERY', scope.showroomId, images, {
      context: 'SHOWROOM',
      uploaderId: scope.userId,
      max: MAX_GALLERY_IMAGES,
    });
    return { result: undefined };
  });
  return loadMyShowroom(scope.showroomId);
}

export async function setShowroomSpecialties(
  scope: ShowroomScope,
  input: Schema<'SpecialtiesInput'>,
) {
  const categoryIds = [...new Set(input.categoryIds)];
  const stageIds = [...new Set(input.stageIds)];
  if (categoryIds.length > MAX_CATEGORIES || stageIds.length > MAX_STAGES) {
    throw showErrors.create('ERR-SHOW-10');
  }
  await changeShowroom(scope.showroomId, async (tx) => {
    const categoriesFound = await repository.countActiveCategories(tx, categoryIds);
    const stagesFound = await repository.countStages(tx, stageIds);
    if (categoriesFound !== categoryIds.length || stagesFound !== stageIds.length) {
      throw showErrors.create('ERR-SHOW-10');
    }
    return {
      result: undefined,
      mapPinsChanged: true,
      data: {
        categories: { set: categoryIds.map((id) => ({ id })) },
        stages: { set: stageIds.map((id) => ({ id })) },
      },
    };
  });
  return loadMyShowroom(scope.showroomId);
}

export async function setShowroomLocation(
  scope: ShowroomScope,
  { latitude, longitude }: Schema<'LocationInput'>,
) {
  if (latitude === null && longitude !== null)
    throw invalidField('latitude', 'Vui lòng nhập vĩ độ.');
  if (longitude === null && latitude !== null)
    throw invalidField('longitude', 'Vui lòng nhập kinh độ.');
  const roundedLatitude = latitude === null ? null : Number(latitude.toFixed(6));
  const roundedLongitude = longitude === null ? null : Number(longitude.toFixed(6));
  if (
    roundedLatitude !== null &&
    roundedLongitude !== null &&
    !isInsideVillage(roundedLatitude, roundedLongitude)
  ) {
    throw showErrors.create('ERR-SHOW-03');
  }
  await changeShowroom(scope.showroomId, async (_tx, showroom) => {
    if (latitude === null && showroom.status === 'PUBLISHED') throw cannotClear('location');
    return {
      result: undefined,
      mapPinsChanged:
        roundedLatitude !== (showroom.latitude?.toNumber() ?? null) ||
        roundedLongitude !== (showroom.longitude?.toNumber() ?? null),
      data: { latitude: roundedLatitude, longitude: roundedLongitude },
    };
  });
  return loadMyShowroom(scope.showroomId);
}

export async function setShowroomOpeningHours(
  scope: ShowroomScope,
  { hours, acceptsVisitors }: Schema<'OpeningHoursInput'>,
) {
  if (new Set(hours.map(({ weekday }) => weekday)).size !== hours.length) {
    throw invalidField('hours', 'Mỗi ngày trong tuần chỉ được khai một lần.');
  }
  const rows = hours.map(({ weekday, isClosed, openTime, closeTime }) => {
    if (isClosed) return { weekday, isClosed, openTime: null, closeTime: null };
    if (!openTime || !closeTime || openTime >= closeTime) {
      throw showErrors.create('ERR-SHOW-04');
    }
    return { weekday, isClosed, openTime, closeTime };
  });
  await changeShowroom(scope.showroomId, async (tx) => {
    await repository.replaceOpeningHours(tx, scope.showroomId, rows);
    return { result: undefined, mapPinsChanged: true, data: { acceptsVisitors } };
  });
  return loadMyShowroom(scope.showroomId);
}

async function nextSlug(tx: Tx, name: string): Promise<string> {
  await repository.lockSlugAllocation(tx);
  const base = slugify(name);
  let slug = base;
  for (let n = 2; await repository.slugExists(tx, slug); n++) slug = withSuffix(base, n);
  return slug;
}

export async function publishShowroom(scope: ShowroomScope) {
  const published = await changeShowroom(scope.showroomId, async (tx, showroom) => {
    if (showroom.status === 'PUBLISHED') return { result: false, data: null };
    const missing = missingForPublish(showroom);
    if (missing.length) {
      throw showErrors.create('ERR-SHOW-02', {
        params: { items: missing.map((field) => publishLabels[field]).join(', ') },
        details: { missing },
      });
    }
    const slug = showroom.slug ?? (await nextSlug(tx, showroom.name));
    return { result: true, data: { slug, publishedAt: new Date(), status: 'PUBLISHED' } };
  });
  if (published) await auth.invalidateUserSnapshot(scope.userId);
  return loadMyShowroom(scope.showroomId);
}
