// Thông điệp tiếng Việt của các mã ERR-MAP-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const mapErrors = defineErrors({
  // Không tải được nền bản đồ
  'ERR-MAP-01': "Không tải được bản đồ. Bạn vẫn có thể xem danh sách xưởng bên dưới.",
  // Tham số bộ lọc bản đồ không hợp lệ
  'ERR-MAP-02': "Bộ lọc không hợp lệ. Vui lòng chọn lại.",
});
