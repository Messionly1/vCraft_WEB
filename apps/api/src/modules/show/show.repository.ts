import { Prisma } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';
import type { MatchCriteria } from './index';
import { idSchema } from './show.schemas';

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
} satisfies Prisma.ShowroomInclude;

const publicShowroomWhere = {
  status: 'PUBLISHED',
  owner: { status: 'ACTIVE', artisanProfile: { status: 'APPROVED' } },
} satisfies Prisma.ShowroomWhereInput;

const showroomCard = {
  id: true,
  slug: true,
  name: true,
  coverImage: true,
  categories: showroomDetails.categories,
  stages: showroomDetails.stages,
  acceptsVisitors: true,
} satisfies Prisma.ShowroomSelect;

export type ShowroomCardRow = Prisma.ShowroomGetPayload<{ select: typeof showroomCard }>;
export type ShowroomDetails = Prisma.ShowroomGetPayload<{ include: typeof showroomDetails }>;
export type CertificateWithImage = Prisma.CertificateGetPayload<{ include: { image: true } }>;

export function listPublicShowroomCards() {
  return prisma.showroom.findMany({
    where: publicShowroomWhere,
    select: showroomCard,
    orderBy: { id: 'asc' },
  });
}

export function findPublicShowroom(slug: string) {
  return prisma.showroom.findUnique({
    where: { ...publicShowroomWhere, slug },
    select: { id: true },
  });
}

export function findPublicDetails(slug: string) {
  return prisma.showroom.findUnique({
    where: { ...publicShowroomWhere, slug },
    include: showroomDetails,
  });
}

export function listMapPinRows() {
  return prisma.showroom.findMany({
    where: {
      ...publicShowroomWhere,
      slug: { not: null },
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

export type MapPinRow = Awaited<ReturnType<typeof listMapPinRows>>[number];

const vietnameseNames = new Intl.Collator('vi');

export function compareShowroomNames(
  first: { id: string; name: string },
  second: { id: string; name: string },
): number {
  return vietnameseNames.compare(first.name, second.name) || first.id.localeCompare(second.id);
}

export async function listPublicShowrooms(
  { categoryId, stageId }: { categoryId?: string; stageId?: string },
  { skip, take }: { skip: number; take: number },
) {
  return prisma.$transaction(
    async (tx) => {
      const where: Prisma.ShowroomWhereInput = {
        ...publicShowroomWhere,
        ...(categoryId ? { categories: { some: { id: categoryId } } } : {}),
        ...(stageId ? { stages: { some: { id: stageId } } } : {}),
      };
      // Sắp xếp toàn bộ tên khớp bộ lọc trước khi lấy một trang.
      const names = await tx.showroom.findMany({ where, select: { id: true, name: true } });
      const ids = names
        .sort(compareShowroomNames)
        .slice(skip, skip + take)
        .map(({ id }) => id);
      const rows = ids.length
        ? await tx.showroom.findMany({ where: { id: { in: ids } }, select: showroomCard })
        : [];
      return { rows: rows.sort(compareShowroomNames), total: names.length };
    },
    { isolationLevel: Prisma.TransactionIsolationLevel.RepeatableRead },
  );
}

export async function hasPublicShowrooms(ids: string[]): Promise<boolean> {
  if (!ids.length) return true;
  return (
    (await prisma.showroom.count({ where: { ...publicShowroomWhere, id: { in: ids } } })) ===
    ids.length
  );
}

export async function arePublicFiltersValid(
  categoryId?: string,
  stageId?: string,
): Promise<boolean> {
  const [categories, stages] = await Promise.all([
    categoryId ? countActiveCategories(prisma, [categoryId]) : 1,
    // Công đoạn mẫu chỉ có danh sách cố định, không có trạng thái ẩn.
    stageId ? countStages(prisma, [stageId]) : 1,
  ]);
  return categories === 1 && stages === 1;
}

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

function specialtyConditions(criteria: MatchCriteria): Prisma.ShowroomWhereInput[] {
  const category = idSchema.safeParse(criteria.categoryId);
  const stageIds = criteria.stageIds.flatMap((id) => {
    const stage = idSchema.safeParse(id);
    return stage.success ? [stage.data] : [];
  });
  const referenceProduct = idSchema.safeParse(criteria.referenceProductId);
  const conditions: Prisma.ShowroomWhereInput[] = [];
  if (category.success) {
    conditions.push({ categories: { some: { id: category.data } } });
  }
  if (stageIds.length) {
    conditions.push({ stages: { some: { id: { in: stageIds } } } });
  }
  if (referenceProduct.success) {
    conditions.push({ products: { some: { id: referenceProduct.data } } });
  }
  return conditions;
}

export async function findMatchingOwners(tx: Tx, criteria: MatchCriteria) {
  const conditions = specialtyConditions(criteria);
  if (!conditions.length) return [];
  return tx.showroom.findMany({
    where: {
      OR: conditions,
      owner: { role: 'ARTISAN', status: 'ACTIVE', artisanProfile: { status: 'APPROVED' } },
    },
    orderBy: { ownerId: 'asc' },
    select: { ownerId: true },
  });
}

export async function findMatchingShowroom(ownerId: string, criteria: MatchCriteria) {
  const conditions = specialtyConditions(criteria);
  if (!conditions.length) return null;
  return prisma.showroom.findUnique({
    where: {
      ownerId,
      OR: conditions,
      owner: { role: 'ARTISAN', status: 'ACTIVE', artisanProfile: { status: 'APPROVED' } },
    },
    select: { id: true },
  });
}

/** One bounded query used by RFQ's match-first board ordering. */
export function findMatchProfile(ownerId: string) {
  return prisma.showroom.findUnique({
    where: {
      ownerId,
      owner: { role: 'ARTISAN', status: 'ACTIVE', artisanProfile: { status: 'APPROVED' } },
    },
    select: {
      categories: { select: { id: true } },
      stages: { select: { id: true } },
      products: { select: { id: true } },
    },
  });
}
