import { z } from 'zod';
import type { Schemas } from '../../shared/api/client';

export const missingItems = {
  name: { label: 'Tên hộ', tab: 'profile' },
  coverImage: { label: 'Ảnh bìa', tab: 'profile' },
  story: { label: 'Câu chuyện làm nghề', tab: 'profile' },
  address: { label: 'Địa chỉ xưởng', tab: 'profile' },
  location: { label: 'Tọa độ xưởng', tab: 'location' },
} as const;

type MissingItem = keyof typeof missingItems;
export function isMissingItem(value: unknown): value is MissingItem {
  return typeof value === 'string' && Object.hasOwn(missingItems, value);
}

export const weekdays = [
  'Thứ Hai',
  'Thứ Ba',
  'Thứ Tư',
  'Thứ Năm',
  'Thứ Sáu',
  'Thứ Bảy',
  'Chủ nhật',
];

export type Day = {
  weekday: number;
  status: 'unset' | 'closed' | 'open';
  openTime: string;
  closeTime: string;
};

export function openingDays(hours: Schemas['OpeningHour'][]): Day[] {
  return weekdays.map((_, index) => {
    const weekday = index + 1;
    const hour = hours.find((entry) => entry.weekday === weekday);
    return {
      weekday,
      status: hour ? (hour.isClosed ? 'closed' : 'open') : 'unset',
      openTime: hour?.openTime ?? '',
      closeTime: hour?.closeTime ?? '',
    };
  });
}

const time = z.string().regex(/^([01][0-9]|2[0-3]):[0-5][0-9]$/);

export function validateOpeningDay(day: Day) {
  const errors: { openTime?: string; closeTime?: string } = {};
  if (day.status !== 'open') return errors;
  if (!time.safeParse(day.openTime).success) errors.openTime = 'Nhập giờ mở cửa theo dạng HH:mm.';
  if (!time.safeParse(day.closeTime).success)
    errors.closeTime = 'Nhập giờ đóng cửa theo dạng HH:mm.';
  else if (!errors.openTime && day.closeTime <= day.openTime)
    errors.closeTime = 'Giờ đóng cửa phải sau giờ mở cửa.';
  return errors;
}

export function toOpeningHours(days: Day[]): Schemas['OpeningHour'][] {
  return days.flatMap<Schemas['OpeningHour']>(({ weekday, status, openTime, closeTime }) => {
    if (status === 'unset') return [];
    if (status === 'closed') return [{ weekday, isClosed: true }];
    return [{ weekday, isClosed: false, openTime, closeTime }];
  });
}

export const MAX_FEATURED_PRODUCTS = 6;

export function moveItem(ids: string[], index: number, direction: -1 | 1): string[] {
  const target = index + direction;
  if (index < 0 || index >= ids.length || target < 0 || target >= ids.length) return ids;

  const next = [...ids];
  const moved = next.splice(index, 1);
  next.splice(target, 0, ...moved);
  return next;
}

export function toggleFeaturedProduct(ids: string[], id: string): string[] {
  if (ids.includes(id)) return ids.filter((selected) => selected !== id);
  return ids.length < MAX_FEATURED_PRODUCTS ? [...ids, id] : ids;
}

export function mergeCollectionOrder(
  collectionProductIds: readonly string[] | undefined,
  publicProductIds: Iterable<string>,
): string[] {
  const remaining = new Set(publicProductIds);
  const ordered = (collectionProductIds ?? []).filter((id) => remaining.delete(id));
  return [...ordered, ...remaining];
}
