// Thông điệp tiếng Việt của các mã ERR-ADM-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const admErrors = defineErrors({
  // Hồ sơ xét duyệt thiếu trường bắt buộc hoặc sai độ dài
  'ERR-ADM-01': "Hồ sơ chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.",
  // Số CCCD không gồm đúng 12 chữ số
  'ERR-ADM-02': "Số CCCD phải gồm đúng 12 chữ số.",
  // CCCD đã thuộc một hồ sơ Chờ duyệt / Đã duyệt
  'ERR-ADM-03': "CCCD đã được đăng ký.",
  // CCCD trùng CCCD của một tài khoản Admin
  'ERR-ADM-04': "Số CCCD này không thể dùng để đăng ký tài khoản hộ làm nghề.",
  // Hồ sơ không có ảnh xưởng
  'ERR-ADM-05': "Cần ít nhất 1 ảnh xưởng.",
  // Lý do từ chối / khóa trống hoặc dưới 10 ký tự
  'ERR-ADM-06': "Vui lòng nhập lý do (ít nhất 10 ký tự).",
  // Duyệt / từ chối hồ sơ không còn ở Chờ duyệt
  'ERR-ADM-07': "Hồ sơ này đã được xử lý trước đó. Vui lòng tải lại để xem kết quả.",
  // Nộp lại hồ sơ không ở trạng thái Từ chối
  'ERR-ADM-08': "Chỉ hồ sơ bị từ chối mới được nộp lại.",
  // Khóa tài khoản đã bị khóa, hoặc mở khóa tài khoản đang hoạt động
  'ERR-ADM-09': "Tài khoản đang ở trạng thái không phù hợp với thao tác này.",
  // Khóa / mở khóa tài khoản Admin
  'ERR-ADM-10': "Không thể khóa tài khoản quản trị.",
  // Bộ lọc audit log sai (từ ngày sau đến ngày, loại không tồn tại)
  'ERR-ADM-11': "Bộ lọc không hợp lệ. Vui lòng kiểm tra khoảng thời gian.",
  // Duyệt / từ chối hồ sơ của tài khoản đang bị khóa
  'ERR-ADM-12': "Tài khoản đang bị khóa. Hãy mở khóa trước khi xét duyệt hồ sơ.",
});
