import request from 'supertest';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { createArtisan, createShowroom, describeDb, loginAs, resetDb } from '../../../test';
import { createApp } from '../../app';
import { invalidate } from '../../shared/redis/cache';
import * as news from '../news';
import { listFeaturedShowrooms } from '../show';

const app = createApp();
const home = () => request(app).get('/api/v1/home');

describeDb('getHome', () => {
  beforeEach(async () => {
    await resetDb();
    await invalidate('cache:home:public');
  });
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('returns the same four public blocks with viewer-specific cache headers', async () => {
    const guest = await home().expect(200).expect('Cache-Control', 'public, max-age=30');
    expect(guest.body).toEqual({
      featuredShowrooms: [],
      latestProducts: [],
      news: [],
      openRequests: [],
    });
    await home()
      .set('Authorization', 'Bearer invalid')
      .expect(200)
      .expect('Cache-Control', 'public, max-age=30');
    const { auth } = await loginAs('BUYER');
    const buyer = await auth(home()).expect(200).expect('Cache-Control', 'private, no-store');
    expect(buyer.body).toEqual(guest.body);
    const temporary = await loginAs('BUYER', { mustChangePassword: true });
    await temporary.auth(home()).expect(200).expect('Cache-Control', 'public, max-age=30');
  });

  it('rotates six public cards in ID order at Vietnam midnight', async () => {
    await createShowroom();
    for (const overrides of [{ status: 'LOCKED' }, { profileStatus: 'PENDING' }] as const) {
      const owner = await createArtisan({ ...overrides, withShowroom: false });
      await createShowroom({ ownerId: owner.id, status: 'PUBLISHED', slug: owner.id });
    }
    const publicIds: string[] = [];
    for (let i = 0; i < 7; i++) {
      const row = await createShowroom({ status: 'PUBLISHED', slug: `workshop-${i}` });
      publicIds.push(row.id);
    }
    publicIds.sort();
    const idsAt = async (iso: string) =>
      (await listFeaturedShowrooms(6, new Date(iso))).map(({ id }) => id);
    // January 2 is day 1 since the epoch: start at index 6, then wrap.
    const dayOne = [publicIds[6], ...publicIds.slice(0, 5)];
    expect(await idsAt('1970-01-01T17:00:00Z')).toEqual(dayOne);
    expect(await idsAt('1970-01-02T16:59:59Z')).toEqual(dayOne);
    expect(await idsAt('1970-01-02T17:00:00Z')).toEqual([
      ...publicIds.slice(5),
      ...publicIds.slice(0, 4),
    ]);
  });

  it('preserves the other blocks when a source throws', async () => {
    const showroom = await createShowroom({ status: 'PUBLISHED', slug: 'public-workshop' });
    const failure = new Error('news unavailable');
    const source = vi.spyOn(news, 'listHomeNews').mockImplementationOnce(() => {
      throw failure;
    });
    const log = vi.spyOn(console, 'warn').mockImplementation(() => {});
    // Browsers must not keep the partial copy either (nit #74).
    const { body } = await home().expect(200).expect('Cache-Control', 'no-store');
    expect(body.featuredShowrooms).toEqual([expect.objectContaining({ id: showroom.id })]);
    expect(body.news).toEqual([]);
    expect(source).toHaveBeenCalledWith(3);
    expect(log).toHaveBeenCalledWith(expect.stringContaining('news'), failure);
    // The partial result is not cached: the next request asks the failed source again.
    await home().expect(200);
    expect(source).toHaveBeenCalledTimes(2);
    // A complete result is cached.
    await home().expect(200);
    expect(source).toHaveBeenCalledTimes(2);
  });
});
