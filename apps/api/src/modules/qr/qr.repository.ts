import { prisma } from '../../shared/db/prisma';

export function findBatchTrace(code: string) {
  return prisma.batch.findUnique({
    where: { code },
    select: {
      code: true,
      quantity: true,
      startDate: true,
      status: true,
      completedDate: true,
      note: true,
      product: { select: { id: true, name: true, status: true } },
      showroom: {
        select: {
          id: true,
          slug: true,
          name: true,
          status: true,
          latitude: true,
          longitude: true,
          story: true,
          coverImage: {
            select: {
              id: true,
              kind: true,
              visibility: true,
              storageKey: true,
              width: true,
              height: true,
              createdAt: true,
            },
          },
          certificates: {
            orderBy: [{ issuedYear: { sort: 'desc', nulls: 'last' } }, { id: 'asc' }],
            select: { name: true, issuer: true, issuedYear: true },
          },
          owner: {
            select: { status: true, artisanProfile: { select: { status: true } } },
          },
        },
      },
      milestones: {
        orderBy: [{ performedDate: 'asc' }, { createdAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          stageId: true,
          stageName: true,
          performedDate: true,
          description: true,
          createdAt: true,
        },
      },
    },
  });
}

export type BatchTraceRow = NonNullable<Awaited<ReturnType<typeof findBatchTrace>>>;

export type RecentBatchScope = { showroomId: string } | { productId: string };

export function findRecentBatches(scope: RecentBatchScope) {
  return prisma.batch.findMany({
    where: { ...scope, product: { status: 'PUBLIC' } },
    orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    take: 5,
    select: { code: true, status: true, product: { select: { name: true } } },
  });
}

export type RecentBatchRow = Awaited<ReturnType<typeof findRecentBatches>>[number];
