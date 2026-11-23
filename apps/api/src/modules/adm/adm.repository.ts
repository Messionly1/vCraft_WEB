import { Prisma } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';
import { PAGE_SIZE, skipTake } from '../../shared/http/pagination';
import { vnStartOfDay } from '../../shared/time/vn';
import type { AuditQuery, ListQuery, ProfileInput } from './adm.schemas';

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

export function findOwnProfile(userId: string, db: Tx | typeof prisma = prisma) {
  return db.artisanProfile.findUnique({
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

/** Which uniqueness rule an artisan registration would break, checked before the slow image work. */
export async function findRegistrationConflict(
  db: Tx | typeof prisma,
  email: string | undefined,
  nationalId: string,
): Promise<'EMAIL' | 'ADMIN_NATIONAL_ID' | 'ACTIVE_NATIONAL_ID' | null> {
  const [user, admin, profile] = await Promise.all([
    email
      ? db.user.findFirst({
          where: { email: { equals: email, mode: 'insensitive' } },
          select: { id: true },
        })
      : null,
    db.user.findUnique({ where: { adminNationalId: nationalId }, select: { id: true } }),
    db.artisanProfile.findUnique({ where: { activeNationalId: nationalId }, select: { id: true } }),
  ]);
  if (user) return 'EMAIL';
  if (admin) return 'ADMIN_NATIONAL_ID';
  if (profile) return 'ACTIVE_NATIONAL_ID';
  return null;
}

export interface NewArtisan {
  email: string;
  passwordHash: string;
  ownerName: string;
  nationalId: string;
  phone: string;
  workshopAddress: string;
}

/**
 * Create an active artisan and the initial submission. Admin-created profiles start approved.
 * Email and activeNationalId are unique: a concurrent duplicate fails here with P2002.
 */
export async function createArtisanAccount(tx: Tx, input: NewArtisan, reviewerId?: string) {
  const { email, passwordHash, ownerName, nationalId, phone, workshopAddress } = input;
  const fields = { ownerName, nationalId, phone, workshopAddress };
  const reviewedAt = new Date();
  const user = await tx.user.create({
    data: {
      email,
      passwordHash,
      role: 'ARTISAN',
      mustChangePassword: !!reviewerId,
      status: 'ACTIVE',
      displayName: ownerName,
      phone,
      artisanProfile: {
        create: {
          ...fields,
          activeNationalId: nationalId,
          ...(reviewerId && {
            status: 'APPROVED',
            reviewedBy: { connect: { id: reviewerId } },
            reviewedAt,
          }),
          submissions: {
            create: {
              ...fields,
              submissionNo: 1,
              ...(reviewerId && {
                decision: 'APPROVED',
                decidedBy: { connect: { id: reviewerId } },
                decidedAt: reviewedAt,
              }),
            },
          },
        },
      },
    },
    select: {
      id: true,
      email: true,
      displayName: true,
      role: true,
      status: true,
      createdAt: true,
      artisanProfile: { select: { id: true, submissions: { select: { id: true } } } },
    },
  });
  const profile = user.artisanProfile!;
  return { user, userId: user.id, profileId: profile.id, submissionId: profile.submissions[0]!.id };
}

export async function listAdminIds(tx: Tx): Promise<string[]> {
  const admins = await tx.user.findMany({ where: { role: 'ADMIN' }, select: { id: true } });
  return admins.map(({ id }) => id);
}

export function isDuplicateActiveNationalId(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002') {
    return false;
  }
  const target = error.meta?.target;
  return Array.isArray(target) && target.includes('activeNationalId');
}

/** Chủ tài khoản của một lần nộp hồ sơ, dùng cho quyền xem ảnh hồ sơ (adm.access.ts) */
export async function findSubmissionOwnerId(submissionId: string): Promise<string | undefined> {
  const row = await prisma.artisanProfileSubmission.findUnique({
    where: { id: submissionId },
    select: { profile: { select: { userId: true } } },
  });
  return row?.profile.userId;
}

export async function recordResubmission(
  tx: Tx,
  id: string,
  submissionNo: number,
  input: ProfileInput,
) {
  const { ownerName, nationalId, phone, workshopAddress } = input;
  const fields = { ownerName, nationalId, phone, workshopAddress, submittedAt: new Date() };
  await tx.artisanProfile.update({
    where: { id },
    data: {
      ...fields,
      activeNationalId: nationalId,
      status: 'PENDING',
      version: { increment: 1 },
      submissionCount: submissionNo,
      reviewedById: null,
      reviewedAt: null,
      rejectReason: null,
    },
  });
  return tx.artisanProfileSubmission.create({ data: { ...fields, submissionNo, profileId: id } });
}

export async function listAuditRows({ from, to, action, actorId, page }: AuditQuery) {
  const end = vnStartOfDay(to);
  end.setUTCDate(end.getUTCDate() + 1);
  const where = { action, actorId, createdAt: { gte: vnStartOfDay(from), lt: end } };
  const paging = skipTake(page, PAGE_SIZE.auditLogs);
  const total = await prisma.auditLog.count({ where });
  const rows =
    paging.skip >= total
      ? []
      : await prisma.auditLog.findMany({
          where,
          include: { actor: { select: { id: true, displayName: true } } },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          ...paging,
        });
  return { rows, total };
}

export async function findProfileId(tx: Tx, userId: string) {
  const profile = await tx.artisanProfile.findUnique({ where: { userId }, select: { id: true } });
  return profile?.id;
}
