// Thông điệp tiếng Việt của các mã ERR-BID-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const bidErrors = defineErrors({
  // Trường của báo giá sai kiểu, ghi chú quá 1.000 ký tự
  'ERR-BID-01': "Báo giá chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.",
  // Đơn giá ≤ 0 hoặc vượt giới hạn
  'ERR-BID-02': "Đơn giá phải lớn hơn 0.",
  // Số lượng nhận < 1 hoặc > số lượng yêu cầu
  'ERR-BID-03': "Số lượng nhận phải từ 1 đến {n} chiếc.",
  // Ngày hoàn thành ở quá khứ
  'ERR-BID-04': "Ngày hoàn thành không được ở quá khứ.",
  // Artisan đã có báo giá cho yêu cầu này
  'ERR-BID-05': "Bạn đã có báo giá cho yêu cầu này. Hãy sửa hoặc gửi lại báo giá hiện có.",
  // Gửi mới / gửi lại sau hạn nhận báo giá
  'ERR-BID-06': "Yêu cầu đã hết hạn nhận báo giá.",
  // Gửi, sửa, rút khi yêu cầu đã chốt
  'ERR-BID-07': "Yêu cầu đã chốt.",
  // Gửi, sửa, rút khi yêu cầu đã hủy / hết hạn / chưa đăng
  'ERR-BID-08': "Yêu cầu không còn nhận báo giá.",
  // Báo giá không ở đúng trạng thái nguồn của thao tác
  'ERR-BID-09': "Báo giá đang ở trạng thái {status} nên không thể thực hiện thao tác này.",
  // Báo giá / kênh không tồn tại hoặc người dùng không được xem
  'ERR-BID-10': "Không tìm thấy báo giá.",
  // Gửi tin vào kênh chỉ đọc
  'ERR-BID-11': "Kênh bàn bạc đã đóng, bạn chỉ còn xem được nội dung.",
  // Tin nhắn rỗng, quá 2.000 ký tự, hoặc quá 3 ảnh
  'ERR-BID-12': "Tin nhắn cần có nội dung (tối đa 2.000 ký tự) hoặc ảnh (tối đa 3 ảnh).",
  // Quá 5 ảnh mẫu
  'ERR-BID-13': "Mỗi báo giá tối đa 5 ảnh mẫu.",
  // Lưu báo giá không có thay đổi so với phiên bản hiệu lực
  'ERR-BID-14': "Báo giá không có thay đổi so với phiên bản hiện tại.",
  // Thua một thao tác đồng thời trên cùng yêu cầu / báo giá
  'ERR-BID-15': "Báo giá vừa được cập nhật ở nơi khác. Vui lòng tải lại để xem trạng thái mới nhất.",
});
