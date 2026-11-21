import { randomUUID } from 'node:crypto';
import { AuditAction, AuditTargetType, Role } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { prisma, type Tx } from '../../shared/db/prisma';
import { redis } from '../../shared/redis/client';
import { audit } from './index';

class Rollback extends Error {}

async function createAuditInput(tx: Tx, targetId: string, targetLabel: string) {
  const actor = await tx.user.create({
    data: {
      email: `audit-${randomUUID()}@example.com`,
      displayName: 'Audit test admin',
      passwordHash: 'test-hash',
      role: Role.ADMIN,
    },
  });
  return {
    actorId: actor.id,
    action: AuditAction.NEWS_UPDATE,
    targetType: AuditTargetType.NEWS,
    targetId,
    targetLabel,
    reason: 'Corrected the event date',
  };
}

describe('ADM audit', () => {
  let dbUp = false;

  beforeAll(async () => {
    dbUp = await prisma.$queryRaw`SELECT 1`.then(
      () => true,
      () => false,
    );
  });

  beforeEach(({ skip }) => {
    if (!dbUp) skip('PostgreSQL is unavailable');
  });

  afterAll(async () => {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  });

  it.each([
    ['preserves a short target label', 'Village fair', 'Village fair'],
    ['truncates a long target label to 250 characters', 'a'.repeat(249) + 'bc', 'a'.repeat(249) + 'b'],
  ])('writes exactly one audit row and %s', async (_description, targetLabel, expectedLabel) => {
    const targetId = randomUUID();
    const rollback = new Rollback();
    await expect(
      prisma.$transaction(async (tx) => {
        const input = await createAuditInput(tx, targetId, targetLabel);
        await audit(tx, input);

        expect(await tx.auditLog.count({ where: { targetId } })).toBe(1);
        const row = await tx.auditLog.findFirstOrThrow({ where: { targetId } });
        expect(row).toMatchObject({ ...input, targetLabel: expectedLabel });
        throw rollback;
      }),
    ).rejects.toBe(rollback);
  });

  it('leaves zero audit rows when the operation fails after auditing', async () => {
    const targetId = randomUUID();
    const failure = new Rollback('Simulated operation failure');
    await expect(
      prisma.$transaction(async (tx) => {
        const input = await createAuditInput(tx, targetId, 'Village fair');
        await audit(tx, input);
        throw failure;
      }),
    ).rejects.toBe(failure);

    expect(await prisma.auditLog.count({ where: { targetId } })).toBe(0);
  });
});
