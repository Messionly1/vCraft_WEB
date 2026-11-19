// Mapper: NƠI DUY NHẤT quyết định trường nào có mặt trong phản hồi. Trường ngoài quyền vắng mặt hẳn (không null).
// Module thật khai báo kiểu trả về bằng Schema<'TênSchema'> từ ../../contract để bắt lệch hợp đồng.
import type { Product } from '@prisma/client';

export interface ExampleItem {
  id: string;
  name: string;
  status: string;
}

export function toExampleItem(p: Product): ExampleItem {
  return { id: p.id, name: p.name, status: p.status };
}
