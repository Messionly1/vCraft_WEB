import { Prisma } from '@prisma/client';
import { prisma } from '../../shared/db/prisma';
import { currentUserSelect } from './auth.mapper';
import type { RegisterBuyerInput } from './auth.schemas';

const sessionSelect = { id: true, userId: true, expiresAt: true } as const;

export interface NewSession {
  tokenHash: string;
  expiresAt: Date;
  userAgent?: string;
  ipAddress?: string;
}

export function findUser(id: string) {
  return prisma.user.findUnique({ where: { id }, select: currentUserSelect });
}

export function findCredentials(email: string) {
  return prisma.user.findUnique({
    where: { email },
    select: { id: true, passwordHash: true },
  });
}

export async function lockLoginUser(tx: Prisma.TransactionClient, id: string) {
  // Serialize session creation with password and account-status changes.
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id}::uuid FOR SHARE`;
  return tx.user.findUnique({
    where: { id },
    select: { ...currentUserSelect, passwordHash: true, lockReason: true },
  });
}

export function createSession(userId: string, data: NewSession, tx: Prisma.TransactionClient) {
  return tx.session.create({ data: { userId, ...data }, select: sessionSelect });
}

export function createBuyer(input: RegisterBuyerInput, passwordHash: string, data: NewSession) {
  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email: input.email,
        displayName: input.displayName,
        phone: input.phone,
        passwordHash,
        role: 'BUYER',
        status: 'ACTIVE',
      },
      select: currentUserSelect,
    });
    return { user, session: await createSession(user.id, data, tx) };
  });
}

export function isDuplicateEmail(error: unknown): boolean {
  if (!(error instanceof Prisma.PrismaClientKnownRequestError) || error.code !== 'P2002')
    return false;
  const target = error.meta?.target;
  return Array.isArray(target) && target.includes('email');
}

export async function rotateSession(
  tx: Prisma.TransactionClient,
  oldHash: string,
  newHash: string,
  now: Date,
  expiresAt: Date,
) {
  const updated = await tx.session.updateMany({
    where: { tokenHash: oldHash, expiresAt: { gt: now } },
    data: { tokenHash: newHash, expiresAt, lastUsedAt: now },
  });
  if (!updated.count) {
    const expired = await tx.session.deleteMany({
      where: { tokenHash: oldHash, expiresAt: { lte: now } },
    });
    return { error: expired.count ? 'ERR-AUTH-02' : 'ERR-AUTH-01' } as const;
  }
  const session = await tx.session.findUniqueOrThrow({
    where: { tokenHash: newHash },
    select: { ...sessionSelect, user: { select: { ...currentUserSelect, lockReason: true } } },
  });
  return { session } as const;
}

/** A live session by its current token hash (rotation grace replay, auth.grace.ts). */
export function findLiveSession(tokenHash: string, now: Date) {
  return prisma.session.findFirst({
    where: { tokenHash, expiresAt: { gt: now } },
    select: { ...sessionSelect, user: { select: { ...currentUserSelect, lockReason: true } } },
  });
}

export async function deleteSession(tokenHash: string) {
  try {
    return await prisma.session.delete({ where: { tokenHash }, select: { id: true } });
  } catch (error) {
    if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2025')
      return null;
    throw error;
  }
}

export function deleteUserSessions(userId: string, exceptSessionId?: string): Promise<string[]> {
  return prisma.$transaction((tx) => deleteSessionsInTx(tx, userId, exceptSessionId));
}

/** Deletes every session of `userId` except `exceptSessionId`; returns the deleted ids. */
export async function deleteSessionsInTx(
  tx: Prisma.TransactionClient,
  userId: string,
  exceptSessionId?: string,
): Promise<string[]> {
  const sessions = await tx.session.findMany({
    where: { userId, id: { not: exceptSessionId } },
    select: { id: true },
  });
  const ids = sessions.map(({ id }) => id);
  await tx.session.deleteMany({ where: { id: { in: ids } } });
  return ids;
}

export function findPasswordHash(id: string) {
  return prisma.user.findUnique({ where: { id }, select: { passwordHash: true } });
}

/** Lock order User → other rows, same as ADM lock / unlock (context §9). */
export async function lockUserForUpdate(tx: Prisma.TransactionClient, id: string) {
  await tx.$queryRaw`SELECT id FROM "User" WHERE id = ${id}::uuid FOR UPDATE`;
  return tx.user.findUnique({
    where: { id },
    select: {
      id: true,
      email: true,
      role: true,
      phone: true,
      passwordHash: true,
      mustChangePassword: true,
    },
  });
}

export function updateProfile(
  tx: Prisma.TransactionClient,
  id: string,
  data: { displayName: string; phone?: string },
) {
  return tx.user.update({ where: { id }, data, select: currentUserSelect });
}

export function setPassword(tx: Prisma.TransactionClient, id: string, passwordHash: string) {
  return tx.user.update({
    where: { id },
    data: { passwordHash, mustChangePassword: false },
    select: { id: true },
  });
}
