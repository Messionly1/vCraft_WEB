import type { Schema } from '../../contract';
import { cached } from '../../shared/redis/cache';
import { listFor } from '../media';
import { qrErrors } from './qr.errors';
import { toBatchTrace, toRecentBatch } from './qr.mapper';
import { findBatchTrace, findRecentBatches, type RecentBatchScope } from './qr.repository';

export async function listRecentBatches(scope: RecentBatchScope): Promise<Schema<'RecentBatch'>[]> {
  return (await findRecentBatches(scope)).map(toRecentBatch);
}

export function getBatchTrace(code: string): Promise<Schema<'BatchTrace'>> {
  return cached(`cache:trace:${code}`, async () => {
    const batch = await findBatchTrace(code);
    if (batch === null) throw qrErrors.create('ERR-QR-01');

    const [products, milestoneImages] = await Promise.all([
      listFor('PRODUCT', [batch.product.id]),
      listFor(
        'MILESTONE',
        batch.milestones.map(({ id }) => id),
      ),
    ]);
    return toBatchTrace(batch, products.get(batch.product.id)?.[0], milestoneImages);
  });
}
