// Thông điệp tiếng Việt của các mã ERR-AUTH-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const authErrors = defineErrors({
  // Gọi chức năng cần đăng nhập khi chưa đăng nhập, hoặc phiên không hợp lệ
  'ERR-AUTH-01': "Vui lòng đăng nhập để tiếp tục.",
  // Phiên đã quá 7 ngày không hoạt động
  'ERR-AUTH-02': "Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.",
  // Vai trò, trạng thái hồ sơ hoặc quyền sở hữu không cho phép thao tác
  'ERR-AUTH-03': "Bạn không có quyền thực hiện thao tác này.",
  // Email đã thuộc một tài khoản
  'ERR-AUTH-04': "Email đã được sử dụng.",
  // Mật khẩu không đạt chính sách
  'ERR-AUTH-05': "Mật khẩu cần 8–72 ký tự, gồm cả chữ và số.",
  // Sai email hoặc mật khẩu
  'ERR-AUTH-06': "Email hoặc mật khẩu không đúng.",
  // Đang trong thời gian khóa tạm do nhập sai nhiều lần
  'ERR-AUTH-07': "Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau {n} phút.",
  // Tài khoản bị Admin khóa
  'ERR-AUTH-08': "Tài khoản đã bị khóa. Lý do: {reason}. Vui lòng liên hệ Ban quản lý làng nghề.",
  // Mật khẩu hiện tại không khớp khi đổi mật khẩu
  'ERR-AUTH-09': "Mật khẩu hiện tại không đúng.",
  // Tài khoản còn cờ "phải đổi mật khẩu" mà gọi chức năng khác
  'ERR-AUTH-10': "Bạn cần đổi mật khẩu trước khi tiếp tục.",
  // Tên hiển thị, số điện thoại hoặc email sai định dạng / độ dài
  'ERR-AUTH-11': "Thông tin chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.",
  // Mật khẩu mới trùng mật khẩu hiện tại
  'ERR-AUTH-13': "Mật khẩu mới phải khác mật khẩu hiện tại.",
});
