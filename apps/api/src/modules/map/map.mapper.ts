import type { Schema } from '../../contract';
import { toImageRef } from '../media';
import type { MapPinRow } from '../show';

export type Pin = Omit<Schema<'MapWorkshop'>, 'isOpenNow'>;

/** null for a row without slug / coordinates (already excluded by the query). */
export function toPin(row: MapPinRow): Pin | null {
  if (row.slug === null || row.latitude === null || row.longitude === null) return null;
  return {
    showroomId: row.id,
    slug: row.slug,
    name: row.name,
    latitude: row.latitude.toNumber(),
    longitude: row.longitude.toNumber(),
    contactPhone: row.contactPhone,
    acceptsVisitors: row.acceptsVisitors,
    categories: row.categories,
    ...(row.coverImage && { coverImage: toImageRef(row.coverImage) }),
    openingHours: row.openingHours.map(({ weekday, isClosed, openTime, closeTime }) => ({
      weekday,
      isClosed,
      openTime: openTime ?? undefined,
      closeTime: closeTime ?? undefined,
    })),
  };
}
