import { prisma } from '../../shared/db/prisma';

export function listMapPinRows() {
  return prisma.showroom.findMany({
    where: {
      status: 'PUBLISHED',
      // Filter incomplete rows here so one bad row never fails the whole list.
      slug: { not: null },
      owner: { role: 'ARTISAN', status: 'ACTIVE', artisanProfile: { status: 'APPROVED' } },
      latitude: { not: null },
      longitude: { not: null },
    },
    orderBy: { id: 'asc' },
    select: {
      id: true,
      slug: true,
      name: true,
      latitude: true,
      longitude: true,
      contactPhone: true,
      acceptsVisitors: true,
      coverImage: true,
      categories: {
        select: { id: true, name: true },
        orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }],
      },
      openingHours: {
        select: { weekday: true, isClosed: true, openTime: true, closeTime: true },
        orderBy: { weekday: 'asc' },
      },
    },
  });
}
