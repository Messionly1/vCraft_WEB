import { prisma } from '../../shared/db/prisma';

export function findActiveCategories() {
  return prisma.category.findMany({ where: { status: 'ACTIVE' }, orderBy: { sortOrder: 'asc' } });
}

export function findStages() {
  return prisma.processStage.findMany({ orderBy: { sortOrder: 'asc' } });
}
