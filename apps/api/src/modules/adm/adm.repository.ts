import type { Prisma } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';
import { PAGE_SIZE, skipTake } from '../../shared/http/pagination';
import type { ListQuery } from './adm.schemas';

const withOwner = { user: { select: { email: true, status: true } } } as const;

export async function listProfiles({ q, status, page }: ListQuery) {
  const where: Prisma.ArtisanProfileWhereInput = {};
  if (status !== 'ALL') where.status = status;
  if (q) {
    const text = { contains: q, mode: 'insensitive' } as const;
    where.OR = [{ ownerName: text }, { user: { email: text } }];
  }
  const direction = status === 'PENDING' ? 'asc' : 'desc';
  const paging = skipTake(page, PAGE_SIZE.admin);
  const total = await prisma.artisanProfile.count({ where });
  const rows =
    paging.skip >= total
      ? []
      : await prisma.artisanProfile.findMany({
          where,
          orderBy: [{ submittedAt: direction }, { id: direction }],
          include: withOwner,
          ...paging,
        });
  return { rows, total };
}

export function findDetail(id: string) {
  return prisma.artisanProfile.findUnique({
    where: { id },
    include: {
      user: { select: { email: true, status: true, lockReason: true } },
      submissions: {
        orderBy: { submissionNo: 'desc' },
        select: {
          id: true,
          submissionNo: true,
          submittedAt: true,
          decision: true,
          decidedAt: true,
          reason: true,
          decidedBy: { select: { displayName: true } },
        },
      },
    },
  });
}

export function findForReview(tx: Tx, id: string) {
  return tx.artisanProfile.findUnique({ where: { id }, include: withOwner });
}

export type Review = { status: 'APPROVED' } | { status: 'REJECTED'; reason: string };

export async function recordReview(tx: Tx, id: string, actorId: string, review: Review) {
  const latest = await tx.artisanProfileSubmission.findFirstOrThrow({
    where: { profileId: id },
    orderBy: { submissionNo: 'desc' },
    select: { id: true },
  });
  const now = new Date();
  const reason = review.status === 'REJECTED' ? review.reason : null;
  return tx.artisanProfile.update({
    where: { id },
    data: {
      status: review.status,
      reviewedById: actorId,
      reviewedAt: now,
      version: { increment: 1 },
      rejectReason: reason,
      ...(review.status === 'REJECTED' && { activeNationalId: null }),
      submissions: {
        update: {
          where: { id: latest.id },
          data: { decision: review.status, decidedById: actorId, decidedAt: now, reason },
        },
      },
    },
    include: withOwner,
  });
}

export function findOwnProfile(userId: string) {
  return prisma.artisanProfile.findUnique({
    where: { userId },
    select: {
      id: true,
      status: true,
      submittedAt: true,
      submissionCount: true,
      rejectReason: true,
      reviewedAt: true,
      ownerName: true,
      nationalId: true,
      phone: true,
      workshopAddress: true,
      submissions: { orderBy: { submissionNo: 'desc' }, take: 1, select: { id: true } },
    },
  });
}
