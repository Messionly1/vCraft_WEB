import type { Schema } from '../../contract';
import { cached, PUBLIC_TTL_SECONDS } from '../../shared/redis/cache';
import { listHomeNews } from '../news';
import { listLatestPublic } from '../prod';
import { listOpenSummaries } from '../rfq';
import { listFeaturedShowrooms } from '../show';

type HomeData = Schema<'HomeData'>;

/** `partial` is true when a block failed: the caller must not let browsers cache it either. */
export async function loadHome(): Promise<{ data: HomeData; partial: boolean }> {
  // A failed block is returned as [] so the other blocks still render, but the partial
  // result is not cached: the next request retries the failed source.
  let failed = false;
  async function loadBlock<T>(name: keyof HomeData, load: () => Promise<T[]>): Promise<T[]> {
    try {
      return await load();
    } catch (error) {
      failed = true;
      console.warn(`[home] Failed to load ${name}`, error);
      return [];
    }
  }
  const data = await cached(
    'cache:home:public',
    async () => {
      const [featuredShowrooms, latestProducts, news, openRequests] = await Promise.all([
        loadBlock('featuredShowrooms', () => listFeaturedShowrooms(6)),
        loadBlock('latestProducts', () => listLatestPublic(8)),
        loadBlock('news', () => listHomeNews(3)),
        loadBlock('openRequests', () => listOpenSummaries(3)),
      ]);
      return { featuredShowrooms, latestProducts, news, openRequests };
    },
    PUBLIC_TTL_SECONDS,
    () => !failed,
  );
  return { data, partial: failed };
}
