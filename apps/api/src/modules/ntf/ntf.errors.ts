// Thông điệp tiếng Việt của các mã ERR-NTF-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const ntfErrors = defineErrors({
  // Thông báo không tồn tại hoặc không thuộc người dùng
  'ERR-NTF-01': "Không tìm thấy thông báo.",
  // Đối tượng liên quan của thông báo không còn truy cập được
  'ERR-NTF-02': "Nội dung liên quan không còn khả dụng.",
});
