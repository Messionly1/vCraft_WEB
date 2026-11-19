// Phân trang cố định ở máy chủ (AS-SRS-18, design §10.1). Phản hồi { items, meta: {page, pageSize, total} }.
import { z } from 'zod';

export const PAGE_SIZE = {
  products: 24,
  showrooms: 12,
  quoteRequests: 20,
  news: 10,
  notifications: 20,
  admin: 20,
  auditLogs: 50,
  messages: 50,
} as const;

export const pageQuery = z.coerce.number().int().min(1).default(1);

export interface Page<T> {
  items: T[];
  meta: { page: number; pageSize: number; total: number };
}

export function skipTake(page: number, pageSize: number) {
  return { skip: (page - 1) * pageSize, take: pageSize };
}

export function toPage<T>(items: T[], total: number, page: number, pageSize: number): Page<T> {
  return { items, meta: { page, pageSize, total } };
}
