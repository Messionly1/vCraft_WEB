import { randomInt, randomUUID } from 'node:crypto';
import type { ArtisanProfileStatus, Product, QuoteRequest, Showroom, User } from '@prisma/client';
import bcrypt from 'bcrypt';
import { CATEGORIES } from '../prisma/seed/prod.seed';
import { prisma } from '../src/shared/db/prisma';
import { runSeed } from './seed';

export const TEST_PASSWORD = 'Test1234';
export type UserOverrides = Partial<Omit<User, 'passwordHash'>>;

async function userData(overrides: UserOverrides) {
  const suffix = randomUUID();
  return {
    email: `user-${suffix}@example.test`,
    displayName: `Test user ${suffix}`,
    passwordHash: await bcrypt.hash(TEST_PASSWORD, 4),
    role: 'BUYER' as const,
    ...overrides,
  };
}

export async function createUser(overrides: UserOverrides = {}) {
  return prisma.user.create({ data: await userData(overrides) });
}

function showroomData() {
  return { name: `Workshop ${randomUUID()}`, contactPhone: '0901234567' };
}

type ArtisanOverrides = Omit<UserOverrides, 'role'> & {
  profileStatus?: ArtisanProfileStatus;
  withShowroom?: boolean;
};

export async function createArtisan({
  profileStatus = 'APPROVED',
  withShowroom = true,
  ...overrides
}: ArtisanOverrides = {}) {
  const user = await userData({ ...overrides, role: 'ARTISAN' });
  const nationalId = String(randomInt(100_000_000_000, 1_000_000_000_000));
  return prisma.user.create({
    data: {
      ...user,
      artisanProfile: {
        create: {
          status: profileStatus,
          ownerName: user.displayName,
          nationalId,
          activeNationalId: profileStatus === 'REJECTED' ? null : nationalId,
          phone: user.phone ?? '0901234567',
          workshopAddress: '12 Workshop Road',
        },
      },
      showroom:
        profileStatus === 'APPROVED' && withShowroom ? { create: showroomData() } : undefined,
    },
    include: { artisanProfile: true, showroom: true },
  });
}

export async function createShowroom({ ownerId, ...overrides }: Partial<Showroom> = {}) {
  ownerId ??= (await createArtisan({ withShowroom: false })).id;
  return prisma.showroom.create({ data: { ...showroomData(), ...overrides, ownerId } });
}

export async function createProduct({
  showroomId,
  categoryId,
  name = `Fan ${randomUUID()}`,
  ...overrides
}: Partial<Product> = {}) {
  if (!categoryId) {
    const where = { name: CATEGORIES[0] };
    let category = await prisma.category.findUnique({ where });
    if (!category) {
      await runSeed();
      category = await prisma.category.findUniqueOrThrow({ where });
    }
    categoryId = category.id;
  }
  showroomId ??= (await createShowroom()).id;
  const nameNormalized = name
    .toLowerCase()
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .replace(/đ/g, 'd');
  return prisma.product.create({
    data: { showroomId, categoryId, name, nameNormalized, ...overrides },
  });
}

export async function createQuoteRequest({ buyerId, ...overrides }: Partial<QuoteRequest> = {}) {
  buyerId ??= (await createUser()).id;
  return prisma.quoteRequest.create({
    data: { buyerId, title: `Wholesale fans ${randomUUID()}`, ...overrides },
  });
}
