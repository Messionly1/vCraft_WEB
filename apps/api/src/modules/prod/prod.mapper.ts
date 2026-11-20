import type { Category, ProcessStage } from '@prisma/client';
import type { Schema } from '../../contract';

export function toCategory(
  category: Pick<Category, 'id' | 'name' | 'sortOrder' | 'status' | 'description'>,
): Schema<'Category'> {
  const { id, name, sortOrder, status, description } = category;
  return { id, name, sortOrder, status, ...(description != null ? { description } : {}) };
}

export function toProcessStage(stage: ProcessStage): Schema<'ProcessStage'> {
  const { id, name, sortOrder } = stage;
  return { id, name, sortOrder };
}
