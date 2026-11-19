// Thông điệp tiếng Việt của các mã ERR-PROD-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const prodErrors = defineErrors({
  // Trường của sản phẩm sai độ dài / khoảng giá trị (gồm thiếu giá khi công khai); từ khóa tìm kiếm sai độ dài
  'ERR-PROD-01': "Thông tin sản phẩm chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.",
  // Đặt Công khai khi chưa có ảnh
  'ERR-PROD-02': "Cần ít nhất 1 ảnh để công khai sản phẩm.",
  // Xóa sản phẩm đã có lô
  'ERR-PROD-03': "Sản phẩm đã có lô sản xuất nên không thể xóa. Bạn có thể chuyển sang trạng thái Ẩn.",
  // Sản phẩm không tồn tại, không công khai (với người xem), hoặc không thuộc Artisan (khi quản lý)
  'ERR-PROD-04': "Không tìm thấy sản phẩm.",
  // Danh mục không tồn tại hoặc đã ẩn
  'ERR-PROD-05': "Vui lòng chọn một danh mục hợp lệ.",
  // Quá 10 ảnh cho một sản phẩm
  'ERR-PROD-06': "Mỗi sản phẩm tối đa 10 ảnh.",
  // Chuyển trạng thái sản phẩm không hợp lệ (vd. Công khai → Nháp)
  'ERR-PROD-09': "Không thể chuyển sản phẩm từ {trạng thái hiện tại} sang {trạng thái mới}.",
});
