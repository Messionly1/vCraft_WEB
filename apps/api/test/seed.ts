import { runSeed as seedModules } from '../prisma/seed';
import { prisma } from '../src/shared/db/prisma';

export function runSeed() {
  return seedModules(prisma);
}
