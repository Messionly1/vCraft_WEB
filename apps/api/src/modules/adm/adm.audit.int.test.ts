import { randomUUID } from 'node:crypto';
import { AuditAction, AuditTargetType } from '@prisma/client';
import { afterAll, expect, it } from 'vitest';
import { createUser, describeDb } from '../../../test';
import { prisma } from '../../shared/db/prisma';
import { audit } from './index';

class Rollback extends Error {}

function auditInput(actorId: string, targetId: string, targetLabel: string) {
  return {
    actorId,
    action: AuditAction.NEWS_UPDATE,
    targetType: AuditTargetType.NEWS,
    targetId,
    targetLabel,
    reason: 'Corrected the event date',
  };
}

describeDb('ADM audit', () => {
  afterAll(async () => {
    await prisma.$disconnect();
  });

  it.each([
    ['preserves a short target label', 'Village fair', 'Village fair'],
    [
      'truncates a long target label to 250 characters',
      'a'.repeat(249) + 'bc',
      'a'.repeat(249) + 'b',
    ],
  ])('writes exactly one audit row and %s', async (_description, targetLabel, expectedLabel) => {
    const actor = await createUser({ role: 'ADMIN' });
    const targetId = randomUUID();
    const rollback = new Rollback();
    await expect(
      prisma.$transaction(async (tx) => {
        const input = auditInput(actor.id, targetId, targetLabel);
        await audit(tx, input);

        expect(await tx.auditLog.count({ where: { targetId } })).toBe(1);
        const row = await tx.auditLog.findFirstOrThrow({ where: { targetId } });
        expect(row).toMatchObject({ ...input, targetLabel: expectedLabel });
        throw rollback;
      }),
    ).rejects.toBe(rollback);
  });

  it('leaves zero audit rows when the operation fails after auditing', async () => {
    const actor = await createUser({ role: 'ADMIN' });
    const targetId = randomUUID();
    const failure = new Rollback('Simulated operation failure');
    await expect(
      prisma.$transaction(async (tx) => {
        const input = auditInput(actor.id, targetId, 'Village fair');
        await audit(tx, input);
        throw failure;
      }),
    ).rejects.toBe(failure);

    expect(await prisma.auditLog.count({ where: { targetId } })).toBe(0);
  });
});
