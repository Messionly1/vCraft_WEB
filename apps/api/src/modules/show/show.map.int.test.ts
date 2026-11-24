import { randomUUID } from 'node:crypto';
import { Prisma } from '@prisma/client';
import { afterAll, expect, it } from 'vitest';
import { createArtisan, createShowroom, describeDb } from '../../../test';
import { prisma } from '../../shared/db/prisma';
import { listMapPinRows } from './index';

describeDb('SHOW map pins', () => {
  afterAll(() => prisma.$disconnect());

  it('includes a published showroom with coordinates once its owner is active again', async () => {
    const owner = await createArtisan({ status: 'LOCKED', withShowroom: false });
    const showroom = await createShowroom({
      ownerId: owner.id,
      status: 'PUBLISHED',
      slug: randomUUID(),
      latitude: new Prisma.Decimal(21),
      longitude: new Prisma.Decimal(105),
    });

    expect((await listMapPinRows()).some(({ id }) => id === showroom.id)).toBe(false);

    await prisma.user.update({ where: { id: owner.id }, data: { status: 'ACTIVE' } });

    expect((await listMapPinRows()).some(({ id }) => id === showroom.id)).toBe(true);
  });
});
