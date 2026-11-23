import type { Schema } from '../../contract';
import { cached } from '../../shared/redis/cache';
import { listHomeNews } from '../news';
import { listLatestPublic } from '../prod';
import { listOpenSummaries } from '../rfq';
import { listFeaturedShowrooms } from '../show';

type HomeData = Schema<'HomeData'>;

async function loadBlock<T>(name: keyof HomeData, load: () => Promise<T[]>): Promise<T[]> {
  try {
    return await load();
  } catch (error) {
    console.warn(`[home] Failed to load ${name}`, error);
    return [];
  }
}

export function loadHome(): Promise<HomeData> {
  return cached('cache:home:public', async () => {
    const [featuredShowrooms, latestProducts, news, openRequests] = await Promise.all([
      loadBlock('featuredShowrooms', () => listFeaturedShowrooms(6)),
      loadBlock('latestProducts', () => listLatestPublic(8)),
      loadBlock('news', () => listHomeNews(3)),
      loadBlock('openRequests', () => listOpenSummaries(3)),
    ]);
    return { featuredShowrooms, latestProducts, news, openRequests };
  });
}
