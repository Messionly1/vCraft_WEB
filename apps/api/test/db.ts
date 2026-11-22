import { PrismaClient } from '@prisma/client';
import { describe, inject } from 'vitest';
import { workerSchema } from './worker-db';

export const dbAvailable = () => inject('dbUp');
export const describeDb = describe.skipIf(!dbAvailable());

export async function resetDb() {
  // Use a separate client so application-level mocks cannot intercept the reset.
  const prisma = new PrismaClient();
  try {
    const tables = await prisma.$queryRaw<{ qualified: string }[]>`
      SELECT format('%I.%I', schemaname, tablename) AS qualified FROM pg_tables
      WHERE schemaname = current_schema() AND schemaname = ${workerSchema()}
        AND tablename <> '_prisma_migrations'
    `;
    if (!tables.length) throw new Error(`No migrated tables in worker schema ${workerSchema()}`);
    const names = tables.map(({ qualified }) => qualified).join(', ');
    await prisma.$executeRawUnsafe(`TRUNCATE TABLE ${names} RESTART IDENTITY CASCADE`);
  } finally {
    await prisma.$disconnect();
  }
}
