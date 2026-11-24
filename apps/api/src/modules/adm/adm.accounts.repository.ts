// TASK-ADM-05: account queries (FR-ADM-08 … 10).
import type { Prisma } from '@prisma/client';
import { prisma, type Tx } from '../../shared/db/prisma';
import type { ListUsersQuery } from './adm.accounts.schemas';

export const userAdminSelect = {
  id: true,
  email: true,
  displayName: true,
  role: true,
  status: true,
  lockReason: true,
  createdAt: true,
  artisanProfile: { select: { status: true } },
  showroom: { select: { slug: true } },
} satisfies Prisma.UserSelect;

export type UserAdminRow = Prisma.UserGetPayload<{ select: typeof userAdminSelect }>;

function listWhere({ role, status, q }: ListUsersQuery): Prisma.UserWhereInput {
  return {
    // Admin accounts are never listed for lock / unlock (FR-ADM-08).
    role: role === 'ALL' ? { in: ['BUYER', 'ARTISAN'] } : role,
    ...(status !== 'ALL' && { status }),
    ...(q && {
      OR: [
        { email: { contains: q, mode: 'insensitive' } },
        { displayName: { contains: q, mode: 'insensitive' } },
      ],
    }),
  };
}

export async function listUsers(query: ListUsersQuery, skip: number, take: number) {
  const where = listWhere(query);
  const [rows, total] = await prisma.$transaction([
    prisma.user.findMany({
      where,
      select: userAdminSelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip,
      take,
    }),
    prisma.user.count({ where }),
  ]);
  return { rows, total };
}

export function findUser(tx: Tx, id: string) {
  return tx.user.findUnique({ where: { id }, select: userAdminSelect });
}

export function setLocked(tx: Tx, id: string, actorId: string, reason: string) {
  return tx.user.update({
    where: { id },
    data: { status: 'LOCKED', lockReason: reason, lockedAt: new Date(), lockedById: actorId },
    select: userAdminSelect,
  });
}

export function setActive(tx: Tx, id: string) {
  return tx.user.update({
    where: { id },
    data: { status: 'ACTIVE', lockReason: null, lockedAt: null, lockedById: null },
    select: userAdminSelect,
  });
}
