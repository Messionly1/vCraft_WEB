import { Prisma } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';
import type { MatchCriteria } from './index';

const showroomDetails = {
  coverImage: true,
  categories: { orderBy: [{ sortOrder: 'asc' }, { id: 'asc' }] },
  stages: { orderBy: { sortOrder: 'asc' } },
  artisans: { include: { portraitImage: true }, orderBy: { sortOrder: 'asc' } },
  certificates: {
    include: { image: true },
    orderBy: [{ issuedYear: { sort: 'desc', nulls: 'last' } }, { createdAt: 'asc' }, { id: 'asc' }],
  },
  openingHours: { orderBy: { weekday: 'asc' } },
  products: {
    where: { featuredOrder: { not: null } },
    orderBy: [{ featuredOrder: 'asc' }, { id: 'asc' }],
    select: { id: true },
  },
} satisfies Prisma.ShowroomInclude;

export type ShowroomDetails = Prisma.ShowroomGetPayload<{ include: typeof showroomDetails }>;
export type CertificateWithImage = Prisma.CertificateGetPayload<{ include: { image: true } }>;

export function findDetails(id: string) {
  return prisma.showroom.findUnique({ where: { id }, include: showroomDetails });
}

export function findShowroom(tx: Tx, id: string) {
  return tx.showroom.findUnique({ where: { id } });
}

export function updateShowroom(tx: Tx, id: string, data: Prisma.ShowroomUpdateInput) {
  return tx.showroom.update({
    where: { id },
    data: { ...data, version: { increment: 1 } },
    select: { status: true, slug: true },
  });
}

export async function replaceArtisans(
  tx: Tx,
  showroomId: string,
  rows: Omit<Prisma.ShowroomArtisanCreateManyInput, 'showroomId'>[],
) {
  const oldRows = await tx.showroomArtisan.findMany({
    where: { showroomId },
    select: { portraitImageId: true },
  });
  await tx.showroomArtisan.deleteMany({ where: { showroomId } });
  if (rows.length) {
    await tx.showroomArtisan.createMany({ data: rows.map((row) => ({ ...row, showroomId })) });
  }
  return oldRows.flatMap(({ portraitImageId }) => (portraitImageId ? [portraitImageId] : []));
}

export function countCertificates(tx: Tx, showroomId: string) {
  return tx.certificate.count({ where: { showroomId } });
}

export function findCertificate(tx: Tx, showroomId: string, id: string) {
  return tx.certificate.findUnique({ where: { id, showroomId } });
}

export function createCertificate(tx: Tx, data: Prisma.CertificateUncheckedCreateInput) {
  return tx.certificate.create({ data, include: { image: true } });
}

export function updateCertificate(
  tx: Tx,
  id: string,
  data: Prisma.CertificateUncheckedUpdateInput,
) {
  return tx.certificate.update({ where: { id }, data, include: { image: true } });
}

export function deleteCertificate(tx: Tx, id: string) {
  return tx.certificate.delete({ where: { id } });
}

export function countActiveCategories(tx: Tx, ids: string[]) {
  return tx.category.count({ where: { id: { in: ids }, status: 'ACTIVE' } });
}

export function countStages(tx: Tx, ids: string[]) {
  return tx.processStage.count({ where: { id: { in: ids } } });
}

export async function replaceOpeningHours(
  tx: Tx,
  showroomId: string,
  rows: Omit<Prisma.OpeningHourCreateManyInput, 'showroomId'>[],
) {
  await tx.openingHour.deleteMany({ where: { showroomId } });
  if (rows.length) {
    await tx.openingHour.createMany({ data: rows.map((row) => ({ ...row, showroomId })) });
  }
}

export async function lockSlugAllocation(tx: Tx): Promise<void> {
  // Hai showroom khác nhau có thể cùng tên hoặc có tên trùng với hậu tố của nhau.
  await tx.$queryRaw`SELECT 1 FROM pg_advisory_xact_lock(hashtextextended('showroom:slug', 0))`;
}

export async function slugExists(tx: Tx, slug: string): Promise<boolean> {
  const row = await tx.showroom.findUnique({ where: { slug }, select: { id: true } });
  return Boolean(row);
}

export function findRefs(userIds: string[]) {
  return prisma.$queryRaw<{ ownerId: string; id: string; name: string; slug: string | null }[]>`
    SELECT showroom."ownerId", showroom.id, showroom.name,
      CASE WHEN showroom.status = 'PUBLISHED' AND owner.status = 'ACTIVE'
        AND profile.status = 'APPROVED' THEN showroom.slug END AS slug
    FROM "Showroom" AS showroom
    JOIN "User" AS owner ON owner.id = showroom."ownerId"
    LEFT JOIN "ArtisanProfile" AS profile ON profile."userId" = owner.id
    WHERE showroom."ownerId" IN (${Prisma.join(userIds.map((id) => Prisma.sql`${id}::uuid`))})
  `;
}

function specialtiesFilter(criteria: MatchCriteria): Pick<Prisma.ShowroomWhereInput, 'OR'> {
  const conditions: Prisma.ShowroomWhereInput[] = [
    { categories: { some: { id: criteria.categoryId } } },
  ];
  if (criteria.stageIds.length) {
    conditions.push({ stages: { some: { id: { in: criteria.stageIds } } } });
  }
  if (criteria.referenceProductId) {
    conditions.push({ products: { some: { id: criteria.referenceProductId } } });
  }
  return { OR: conditions };
}

export function findMatchingOwners(tx: Tx, criteria: MatchCriteria) {
  return tx.showroom.findMany({
    where: {
      ...specialtiesFilter(criteria),
      owner: { role: 'ARTISAN', status: 'ACTIVE', artisanProfile: { status: 'APPROVED' } },
    },
    orderBy: { ownerId: 'asc' },
    select: { ownerId: true },
  });
}

export function findMatchingShowroom(ownerId: string, criteria: MatchCriteria) {
  return prisma.showroom.findUnique({
    where: { ownerId, ...specialtiesFilter(criteria) },
    select: { id: true },
  });
}
