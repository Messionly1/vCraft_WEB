// Thông điệp tiếng Việt của các mã ERR-NEWS-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const newsErrors = defineErrors({
  // Tiêu đề, nội dung, ảnh sai độ dài / số lượng
  'ERR-NEWS-01': "Tin tức chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.",
  // Loại tin ngoài tập cho phép
  'ERR-NEWS-02': "Vui lòng chọn loại tin hợp lệ.",
  // Ghim khi đã có 3 tin ghim
  'ERR-NEWS-03': "Chỉ được ghim tối đa 3 tin. Hãy gỡ ghim một tin khác trước.",
  // Tin không tồn tại, đã xóa, là nháp
  'ERR-NEWS-04': "Không tìm thấy tin tức.",
  // Ghim tin chưa đăng, hoặc đưa tin đang ghim về Nháp
  'ERR-NEWS-05': "Chỉ ghim được tin đã đăng. Hãy gỡ ghim trước khi chuyển tin về nháp.",
});
