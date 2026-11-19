// Thông điệp tiếng Việt của các mã ERR-MEDIA-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const mediaErrors = defineErrors({
  // Tệp không phải JPG / PNG / WebP (hoặc PDF ở ngữ cảnh cho phép)
  'ERR-MEDIA-01': "Tệp {tên tệp} không đúng định dạng. Chỉ nhận JPG, PNG, WebP.",
  // Tệp lớn hơn 10 MB
  'ERR-MEDIA-02': "Tệp {tên tệp} vượt quá 10 MB.",
  // Hơn 10 tệp trong một lần tải
  'ERR-MEDIA-03': "Mỗi lần chỉ tải tối đa 10 ảnh.",
  // Tệp hỏng, không giải mã được, hoặc cạnh dài > 12.000 px
  'ERR-MEDIA-05': "Tệp {tên tệp} bị hỏng hoặc quá lớn để xử lý.",
  // Truy cập ảnh / tệp kín khi không có quyền
  'ERR-MEDIA-06': "Bạn không có quyền xem tệp này.",
  // Vượt số ảnh tối đa của đối tượng
  'ERR-MEDIA-07': "Đã đạt số ảnh tối đa ({n}) cho mục này.",
  // Xử lý ảnh thất bại hoặc quá thời gian
  'ERR-MEDIA-08': "Xử lý ảnh {tên tệp} chưa thành công. Vui lòng tải lại.",
  // Tải PDF ở ngữ cảnh không phải tệp đính kèm yêu cầu
  'ERR-MEDIA-09': "Tệp PDF chỉ dùng làm tệp đính kèm của yêu cầu báo giá.",
  // Gắn vào đối tượng một ảnh không tồn tại, không do mình tải, hoặc sai ngữ cảnh
  'ERR-MEDIA-10': "Ảnh không hợp lệ. Vui lòng tải lại ảnh.",
});
