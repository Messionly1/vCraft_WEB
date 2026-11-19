// Thông điệp tiếng Việt của các mã ERR-SHOW-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const showErrors = defineErrors({
  // Trường của hồ sơ xưởng / chứng nhận sai độ dài, định dạng
  'ERR-SHOW-01': "Thông tin xưởng chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.",
  // Công khai khi thiếu thông tin tối thiểu (BRULE-09)
  'ERR-SHOW-02': "Showroom chưa đủ thông tin để công khai. Còn thiếu: {items}.",
  // Tọa độ ngoài bán kính 5 km quanh tâm làng
  'ERR-SHOW-03': "Vị trí xưởng phải nằm trong phạm vi làng Chàng Sơn (bán kính 5 km).",
  // Giờ đóng ≤ giờ mở, hoặc giờ sai định dạng
  'ERR-SHOW-04': "Giờ đóng cửa phải sau giờ mở cửa.",
  // Chọn quá 6 sản phẩm nổi bật
  'ERR-SHOW-05': "Chỉ chọn tối đa 6 sản phẩm nổi bật.",
  // Showroom không tồn tại, chưa công khai, hoặc hộ đang bị khóa
  'ERR-SHOW-06': "Không tìm thấy showroom. Mời bạn xem danh bạ các hộ làm nghề.",
  // Sản phẩm nổi bật / thứ tự bộ sưu tập chứa sản phẩm không thuộc hộ hoặc không Công khai
  'ERR-SHOW-07': "Chỉ chọn được sản phẩm đang công khai của xưởng bạn.",
  // Showroom đang công khai mà bỏ trống trường tối thiểu
  'ERR-SHOW-08': "Showroom đang công khai nên không thể bỏ trống {tên trường}.",
  // Vượt số lượng tối đa (10 chứng nhận, 10 nghệ nhân, 30 ảnh thư viện)
  'ERR-SHOW-09': "Đã đạt số lượng tối đa ({n}) cho mục này.",
  // Danh mục / công đoạn chuyên môn không tồn tại hoặc đã ẩn
  'ERR-SHOW-10': "Danh mục hoặc công đoạn đã chọn không hợp lệ.",
});
