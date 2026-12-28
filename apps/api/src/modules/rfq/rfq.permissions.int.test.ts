import { randomUUID } from 'node:crypto';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { dbAvailable } from '../../../test/db';
import { denialFor, sessionFor } from '../../../test/permissions';
import { createApp } from '../../app';
import { prisma } from '../../shared/db/prisma';
import { redis } from '../../shared/redis/client';

const app = createApp();
const id = randomUUID();

/** Operations shared by Buyer and Artisan whose x-roles leave out ARTISAN_UNAPPROVED (SRS 6.1). */
const OPERATIONS = [
  ['getQuoteRequestHistory', 'get', `/quote-requests/${id}/history`],
  ['getAllotment', 'get', `/allotments/${id}`],
  ['getBid', 'get', `/bids/${id}`],
  ['listBidMessages', 'get', `/bids/${id}/messages`],
  ['sendBidMessage', 'post', `/bids/${id}/messages`],
] as const;

describe.skipIf(!dbAvailable())('RFQ and BID operations refuse unapproved Artisans', () => {
  const tokens = new Map<string, string>();

  beforeAll(async () => {
    for (const cls of ['ARTISAN_UNAPPROVED', 'REJECTED', 'ARTISAN', 'BUYER'] as const) {
      tokens.set(cls, (await sessionFor(cls))!.token);
    }
  });

  afterAll(async () => {
    await Promise.allSettled([prisma.$disconnect(), redis.quit()]);
  });

  const call = (cls: string, method: 'get' | 'post', path: string) => {
    const url = `/api/v1${path}`;
    const pending =
      method === 'post'
        ? request(app).post(url).send({ content: 'Permission test' })
        : request(app).get(url);
    return pending.set('Authorization', `Bearer ${tokens.get(cls)}`);
  };

  it.each(OPERATIONS)('%s denies pending and rejected profiles', async (_name, method, path) => {
    for (const cls of ['ARTISAN_UNAPPROVED', 'REJECTED'] as const) {
      const response = await call(cls, method, path);
      expect({ status: response.status, code: response.body.code }).toEqual(denialFor(cls));
    }
  });

  it.each(OPERATIONS)(
    '%s still lets Buyers and approved Artisans through',
    async (_name, method, path) => {
      for (const cls of ['BUYER', 'ARTISAN']) {
        expect((await call(cls, method, path)).status).toBe(404);
      }
    },
  );
});
