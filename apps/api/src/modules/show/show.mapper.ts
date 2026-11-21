import type { Showroom } from '@prisma/client';
import type { Schema } from '../../contract';
import { toImageRef, type ImageRef } from '../media';
import type { CertificateWithImage, ShowroomDetails } from './show.repository';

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
  featuredProductIds: string[],
): Schema<'MyShowroom'> {
  const { id, status, name, contactPhone, acceptsVisitors, version } = row;
  return {
    id,
    status,
    name,
    contactPhone,
    acceptsVisitors,
    version,
    ...(row.slug != null ? { slug: row.slug } : {}),
    ...(row.publishedAt != null ? { publishedAt: row.publishedAt.toISOString() } : {}),
    ...(row.coverImage != null ? { coverImage: toImageRef(row.coverImage) } : {}),
    ...(row.story != null ? { story: row.story } : {}),
    ...(row.familyHistory != null ? { familyHistory: row.familyHistory } : {}),
    ...(row.address != null ? { address: row.address } : {}),
    ...(row.contactEmail != null ? { contactEmail: row.contactEmail } : {}),
    ...(row.otherLinks != null ? { otherLinks: row.otherLinks } : {}),
    ...(row.latitude != null ? { latitude: row.latitude.toNumber() } : {}),
    ...(row.longitude != null ? { longitude: row.longitude.toNumber() } : {}),
    categories: row.categories.map(({ id, name }) => ({ id, name })),
    stages: row.stages.map(({ id, name }) => ({ id, name })),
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
    featuredProductIds,
    missingForPublish: missingForPublish(row),
  };
}
