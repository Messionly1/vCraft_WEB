// Kiểu DTO lấy thẳng từ openapi.yaml (sinh bằng `npm run gen:api-types`, ADR-12).
// Mapper của từng module khai báo kiểu trả về bằng Schema<'...'> để TypeScript bắt lệch hợp đồng.
import type { components, operations } from './api-types.gen';

export type Schema<K extends keyof components['schemas']> = components['schemas'][K];
export type Operation<K extends keyof operations> = operations[K];
