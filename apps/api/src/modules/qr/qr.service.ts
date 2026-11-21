import type { Schema } from '../../contract';
import { cached } from '../../shared/redis/cache';
import { listFor } from '../media';
import { qrErrors } from './qr.errors';
import { toBatchTrace } from './qr.mapper';
import { findBatchTrace } from './qr.repository';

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
