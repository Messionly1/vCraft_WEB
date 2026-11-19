// Thông điệp tiếng Việt của các mã ERR-QR-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const qrErrors = defineErrors({
  // Mã lô trong URL không tồn tại hoặc lô đã bị xóa
  'ERR-QR-01': "Không tìm thấy lô sản phẩm. Mã QR có thể đã hỏng hoặc không thuộc vCraft.",
  // Không dựng được ảnh QR
  'ERR-QR-02': "Không tạo được ảnh QR. Vui lòng thử lại.",
});
