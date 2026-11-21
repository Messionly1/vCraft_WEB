import { Prisma } from '@prisma/client';
import { randomUUID } from 'node:crypto';
import { afterEach, describe, expect, it, vi } from 'vitest';
import type { Tx } from '../../shared/db/prisma';
import * as transactions from '../../shared/db/tx';
import * as cache from '../../shared/redis/cache';
import * as codes from './batch.code';
import * as repository from './batch.repository';
import { batchInput, milestoneInput } from './batch.schemas';
import { checkNotFuture, createBatch, resolveStage } from './batch.service';

const tx = {} as Tx;

afterEach(() => {
  vi.restoreAllMocks();
  vi.useRealTimers();
});

describe('milestone stages', () => {
  it('uses the selected stage name and ID', async () => {
    const id = randomUUID();
    const stage = vi.spyOn(repository, 'findStage').mockResolvedValue({ id, name: 'Chẻ nan' });
    await expect(resolveStage(tx, { stageId: id })).resolves.toEqual({
      stageId: id,
      stageName: 'Chẻ nan',
    });
    expect(stage).toHaveBeenCalledWith(tx, id);
  });

  it('prefers a custom name and clears the sample stage reference', async () => {
    const stage = vi.spyOn(repository, 'findStage');
    for (const stageName of ['AB', 'a'.repeat(60)]) {
      await expect(resolveStage(tx, { stageId: randomUUID(), stageName })).resolves.toEqual({
        stageId: null,
        stageName,
      });
    }
    expect(stage).not.toHaveBeenCalled();
  });

  it('rejects missing, unknown and malformed stages and out-of-range names', async () => {
    const stage = vi.spyOn(repository, 'findStage').mockResolvedValue(null);
    for (const input of [
      {},
      { stageId: randomUUID() },
      { stageId: 'invalid' },
      { stageName: 'a' },
      { stageId: randomUUID(), stageName: 'a'.repeat(61) },
    ]) {
      await expect(resolveStage(tx, input)).rejects.toMatchObject({ code: 'ERR-BATCH-05' });
    }
    expect(stage).toHaveBeenCalledTimes(1);
  });
});

describe('calendar date rules', () => {
  it('validates dates as real calendar days', () => {
    const product = { productId: randomUUID(), quantity: 1 };
    expect(batchInput.safeParse({ ...product, startDate: '2024-02-29' }).success).toBe(true);
    expect(batchInput.safeParse({ ...product, startDate: '2025-02-29' }).success).toBe(false);
    expect(
      milestoneInput.safeParse({
        performedDate: '2026-11-31',
        description: 'Preparation',
        images: [],
      }).success,
    ).toBe(false);
  });

  it('changes the upper bound at midnight in Vietnam', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date('2026-11-20T16:59:59.999Z'));
    expect(() => checkNotFuture('2026-11-21', 'ERR-BATCH-02')).toThrow(
      expect.objectContaining({ code: 'ERR-BATCH-02' }),
    );

    vi.setSystemTime(new Date('2026-11-20T17:00:00.000Z'));
    expect(() => checkNotFuture('2026-11-20', 'ERR-BATCH-02')).not.toThrow();
    expect(() => checkNotFuture('2026-11-21', 'ERR-BATCH-02')).not.toThrow();
    expect(() => checkNotFuture('2026-11-22', 'ERR-BATCH-04')).toThrow(
      expect.objectContaining({ code: 'ERR-BATCH-04' }),
    );
  });
});

describe('batch code collision retries', () => {
  it.each([
    { target: 'code', attempts: 6 },
    { target: 'id', attempts: 1 },
  ])(
    'makes $attempts insert attempts on a unique violation for $target',
    async ({ target, attempts }) => {
      const productId = randomUUID();
      const artisan = { showroomId: randomUUID(), artisanId: randomUUID() };
      const transaction = vi.spyOn(transactions, 'withTx').mockImplementation((write) => write(tx));
      const generate = vi.spyOn(codes, 'generateBatchCode');
      const invalidate = vi.spyOn(cache, 'invalidate');
      vi.spyOn(repository, 'findEligibleProduct').mockResolvedValue({
        id: productId,
        showroomId: artisan.showroomId,
      });
      const conflict = new Prisma.PrismaClientKnownRequestError('Unique constraint violated', {
        code: 'P2002',
        clientVersion: 'test',
        meta: { target: [target] },
      });
      const insert = vi.spyOn(repository, 'createBatch').mockRejectedValue(conflict);

      await expect(
        createBatch(artisan, { productId, startDate: '2024-01-01', quantity: 1 }),
      ).rejects.toBe(conflict);
      expect(transaction).toHaveBeenCalledTimes(attempts);
      expect(generate).toHaveBeenCalledTimes(attempts);
      expect(insert).toHaveBeenCalledTimes(attempts);
      expect(invalidate).not.toHaveBeenCalled();
    },
  );
});
