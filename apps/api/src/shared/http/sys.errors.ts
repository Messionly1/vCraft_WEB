// Lỗi dùng chung ERR-SYS-01 … 04 (AS-SRS-17).
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from './errors';

export const sysErrors = defineErrors({
  // Đối tượng không tồn tại, hoặc người dùng không được biết tới sự tồn tại của nó (khi module không có mã riêng)
  'ERR-SYS-01': "Không tìm thấy nội dung bạn yêu cầu.",
  // Vượt giới hạn tần suất (đăng ký, tin nhắn, đặt lại mật khẩu)
  'ERR-SYS-02': "Bạn thao tác quá nhanh. Vui lòng thử lại sau {n} phút.",
  // Lỗi không lường trước của hệ thống
  'ERR-SYS-03': "Hệ thống đang gặp sự cố. Nội dung bạn nhập vẫn được giữ, vui lòng thử lại sau ít phút.",
  // Dữ liệu vừa bị thay đổi bởi phiên khác (ngoài luồng báo giá)
  'ERR-SYS-04': "Dữ liệu vừa được thay đổi ở nơi khác. Vui lòng tải lại trang.",
});
