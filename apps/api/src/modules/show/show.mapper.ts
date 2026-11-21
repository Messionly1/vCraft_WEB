import type { Showroom } from '@prisma/client';
import type { Schema } from '../../contract';
import { vnIsoWeekday, vnTimeOfDay } from '../../shared/time/vn';
import { toImageRef, type ImageRef } from '../media';
import type { CertificateWithImage, ShowroomCardRow, ShowroomDetails } from './show.repository';

type PublishField = Schema<'MyShowroom'>['missingForPublish'][number];

export function missingForPublish(
  row: Pick<Showroom, 'name' | 'coverImageId' | 'story' | 'address' | 'latitude' | 'longitude'>,
): PublishField[] {
  const fields: PublishField[] = [];
  if (!row.name.trim()) fields.push('name');
  if (!row.coverImageId) fields.push('coverImage');
  if (!row.story || row.story.trim().length < 50) fields.push('story');
  if (!row.address?.trim()) fields.push('address');
  if (row.latitude == null || row.longitude == null) fields.push('location');
  return fields;
}

export function toCertificate(row: CertificateWithImage): Schema<'Certificate'> {
  return {
    id: row.id,
    name: row.name,
    ...(row.issuer != null ? { issuer: row.issuer } : {}),
    ...(row.issuedYear != null ? { issuedYear: row.issuedYear } : {}),
    ...(row.image != null ? { image: toImageRef(row.image) } : {}),
  };
}

export function toShowroomRef(row: {
  id: string;
  name: string;
  slug: string | null;
}): Schema<'ShowroomRef'> {
  return { id: row.id, name: row.name, ...(row.slug != null ? { slug: row.slug } : {}) };
}

export function toMyShowroom(
  row: ShowroomDetails,
  gallery: ImageRef[],
  order: { featuredProductIds: string[]; collectionProductIds: string[] },
): Schema<'MyShowroom'> {
  return {
    ...showroomFields(row, gallery),
    status: row.status,
    version: row.version,
    ...(row.publishedAt != null ? { publishedAt: row.publishedAt.toISOString() } : {}),
    ...order,
    missingForPublish: missingForPublish(row),
  };
}

function cardFields(row: ShowroomCardRow) {
  const { id, name, acceptsVisitors } = row;
  return {
    id,
    name,
    acceptsVisitors,
    categories: row.categories.map(({ id, name }) => ({ id, name })),
    stages: row.stages.map(({ id, name }) => ({ id, name })),
    ...(row.coverImage != null ? { coverImage: toImageRef(row.coverImage) } : {}),
  };
}

function showroomFields(row: ShowroomDetails, gallery: ImageRef[]) {
  return {
    ...cardFields(row),
    contactPhone: row.contactPhone,
    ...(row.slug != null ? { slug: row.slug } : {}),
    ...(row.story != null ? { story: row.story } : {}),
    ...(row.familyHistory != null ? { familyHistory: row.familyHistory } : {}),
    ...(row.address != null ? { address: row.address } : {}),
    ...(row.contactEmail != null ? { contactEmail: row.contactEmail } : {}),
    ...(row.otherLinks != null ? { otherLinks: row.otherLinks } : {}),
    ...(row.latitude != null ? { latitude: row.latitude.toNumber() } : {}),
    ...(row.longitude != null ? { longitude: row.longitude.toNumber() } : {}),
    artisans: row.artisans.map(({ id, name, bio, portraitImage }) => ({
      id,
      name,
      ...(bio != null ? { bio } : {}),
      ...(portraitImage != null ? { portrait: toImageRef(portraitImage) } : {}),
    })),
    certificates: row.certificates.map(toCertificate),
    gallery,
    openingHours: row.openingHours.map(({ weekday, isClosed, openTime, closeTime }) => ({
      weekday,
      isClosed,
      ...(openTime != null ? { openTime } : {}),
      ...(closeTime != null ? { closeTime } : {}),
    })),
  };
}

export function toShowroomCard(row: ShowroomCardRow): Schema<'ShowroomCard'> {
  if (row.slug === null) throw new Error(`Missing publication data for showroom ${row.id}`);
  return { ...cardFields(row), slug: row.slug };
}

type PublicCollection = Pick<
  Schema<'ShowroomPublic'>,
  'featuredProducts' | 'products' | 'productTotal'
>;

export function toShowroomPublic(
  row: ShowroomDetails,
  gallery: ImageRef[],
  collection: PublicCollection,
): Schema<'ShowroomPublic'> {
  const fields = showroomFields(row, gallery);
  const { slug, coverImage, story, address, latitude, longitude } = fields;
  if (
    slug === undefined ||
    coverImage === undefined ||
    story === undefined ||
    address === undefined ||
    latitude === undefined ||
    longitude === undefined
  ) {
    throw new Error(`Missing publication data for showroom ${row.id}`);
  }
  return {
    ...fields,
    slug,
    coverImage,
    story,
    address,
    latitude,
    longitude,
    ...collection,
    // TODO(TASK-QR-02): lô gần đây (FR-QR-05)
    recentBatches: [],
    isOpenNow: isShowroomOpen(fields.openingHours),
  };
}

export function isShowroomOpen(hours: Schema<'OpeningHour'>[], now = new Date()): boolean {
  const weekday = vnIsoWeekday(now);
  const time = vnTimeOfDay(now);
  return hours.some(
    (hour) =>
      hour.weekday === weekday &&
      !hour.isClosed &&
      hour.openTime !== undefined &&
      hour.closeTime !== undefined &&
      hour.openTime <= time &&
      time < hour.closeTime,
  );
}
