// Module thật dùng file <mod>.errors.ts SINH TỪ SRS (tools/gen-errors.py), không tự viết như file mẫu này.
import { defineErrors } from '../../shared/http/errors';

export const exampleErrors = defineErrors({
  'ERR-EXAMPLE-01': 'Thông tin chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.',
});
