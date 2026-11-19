// Service: luật nghiệp vụ, quyền sở hữu, mở transaction / khóa bản ghi, gọi module khác qua index.ts,
// phát thông báo / audit trong cùng transaction. KHÔNG đọc req / res.
import { PAGE_SIZE, toPage, type Page } from '../../shared/http/pagination';
import { toExampleItem, type ExampleItem } from './example.mapper';
import * as repo from './example.repository';

export async function listMyExamples(userId: string, page: number): Promise<Page<ExampleItem>> {
  const size = PAGE_SIZE.admin;
  const { rows, total } = await repo.findByOwner(userId, page, size);
  return toPage(rows.map(toExampleItem), total, page, size);
}
