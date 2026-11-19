// Thông điệp tiếng Việt của các mã ERR-BATCH-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const batchErrors = defineErrors({
  // Số lượng lô không phải số nguyên trong 1 … 1.000.000
  'ERR-BATCH-01': "Số lượng lô phải là số nguyên từ 1 đến 1.000.000.",
  // Ngày bắt đầu sai định dạng hoặc ở tương lai
  'ERR-BATCH-02': "Ngày bắt đầu không hợp lệ hoặc ở tương lai.",
  // Mốc nhật ký không có ảnh
  'ERR-BATCH-03': "Mỗi mốc nhật ký cần ít nhất 1 ảnh minh chứng.",
  // Ngày thực hiện của mốc ở tương lai
  'ERR-BATCH-04': "Ngày thực hiện không được ở tương lai.",
  // Công đoạn, mô tả của mốc sai độ dài; quá 10 ảnh
  'ERR-BATCH-05': "Thông tin mốc chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.",
  // Thêm / sửa / xóa mốc hoặc sửa thông tin của lô đã Hoàn thành
  'ERR-BATCH-06': "Lô đã hoàn thành nên nhật ký đã khóa.",
  // Đánh dấu Hoàn thành khi lô chưa có mốc
  'ERR-BATCH-07': "Lô cần ít nhất 1 mốc nhật ký trước khi đánh dấu hoàn thành.",
  // Xóa lô đã có mốc hoặc đã gắn vào phần việc
  'ERR-BATCH-08': "Không thể xóa lô đã có nhật ký hoặc đã gắn vào phần việc.",
  // Lô không tồn tại hoặc không thuộc Artisan
  'ERR-BATCH-09': "Không tìm thấy lô.",
  // Tạo lô cho sản phẩm của hộ khác hoặc sản phẩm còn Nháp
  'ERR-BATCH-11': "Chỉ tạo lô cho sản phẩm đã công khai hoặc đang ẩn của xưởng bạn.",
});
