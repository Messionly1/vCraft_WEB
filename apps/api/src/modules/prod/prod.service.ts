import { cached } from '../../shared/redis/cache';
import { toCategory, toProcessStage } from './prod.mapper';
import * as repository from './prod.repository';

export function listCategories() {
  return cached('cache:categories', async () => ({
    items: (await repository.findActiveCategories()).map(toCategory),
  }));
}

export function listProcessStages() {
  return cached('cache:stages', async () => ({
    items: (await repository.findStages()).map(toProcessStage),
  }));
}
