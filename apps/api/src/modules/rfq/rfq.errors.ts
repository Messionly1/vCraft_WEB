// Thông điệp tiếng Việt của các mã ERR-RFQ-xx.
// SINH TỰ ĐỘNG từ docs/03-SRS.md §10 bằng tools/gen-errors.py — không sửa tay.
import { defineErrors } from '../../shared/http/errors';

export const rfqErrors = defineErrors({
  // Trường của yêu cầu thiếu hoặc sai độ dài / khoảng giá trị
  'ERR-RFQ-01': "Yêu cầu chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.",
  // Hạn nhận báo giá ngoài khoảng 1–30 ngày kể từ ngày đăng, hoặc ở quá khứ
  'ERR-RFQ-02': "Hạn nhận báo giá phải cách ngày đăng từ 1 đến 30 ngày.",
  // Hạn giao hàng không sau hạn nhận báo giá ít nhất 1 ngày
  'ERR-RFQ-03': "Hạn giao hàng phải sau hạn nhận báo giá ít nhất 1 ngày.",
  // Quá 5 tệp đính kèm
  'ERR-RFQ-04': "Mỗi yêu cầu tối đa 5 tệp đính kèm.",
  // Sửa nội dung yêu cầu đã có báo giá (từ Bidding)
  'ERR-RFQ-05': "Yêu cầu đã có báo giá nên không thể sửa. Bạn có thể hủy và đăng lại yêu cầu mới.",
  // Chuyển trạng thái không có trong bảng 5.1
  'ERR-RFQ-06': "Thao tác không hợp lệ khi yêu cầu đang ở trạng thái {status}.",
  // Chốt, hủy khi yêu cầu đã chốt (Accepted trở đi)
  'ERR-RFQ-07': "Yêu cầu đã chốt.",
  // Thao tác trên yêu cầu đã Expired
  'ERR-RFQ-08': "Yêu cầu đã hết hạn.",
  // Thao tác trên yêu cầu đã Cancelled
  'ERR-RFQ-09': "Yêu cầu đã bị hủy.",
  // Tổng số lượng các báo giá được chọn < số lượng yêu cầu
  'ERR-RFQ-10': "Chưa đủ số lượng: còn thiếu {n} chiếc. Hãy chọn thêm báo giá.",
  // Một báo giá được chọn đã có phiên bản mới hơn phiên bản Buyer đã thấy
  'ERR-RFQ-11': "Báo giá của {tên hộ} đã thay đổi. Vui lòng xem lại phiên bản mới nhất trước khi chốt.",
  // Một báo giá được chọn không còn Submitted
  'ERR-RFQ-12': "Báo giá của {tên hộ} không còn hiệu lực. Vui lòng chọn lại.",
  // Thua một thao tác đồng thời trên cùng yêu cầu
  'ERR-RFQ-13': "Yêu cầu vừa được cập nhật bởi một thao tác khác. Trạng thái hiện tại: {status}.",
  // Admin hủy yêu cầu mà lý do trống hoặc dưới 10 ký tự
  'ERR-RFQ-14': "Vui lòng nhập lý do hủy (ít nhất 10 ký tự).",
  // Yêu cầu không tồn tại, hoặc người xem không được biết tới (Draft của người khác, yêu cầu bị Admin hủy)
  'ERR-RFQ-15': "Không tìm thấy yêu cầu.",
  // Chốt mà không chọn báo giá nào, hoặc danh sách trùng lặp
  'ERR-RFQ-16': "Hãy chọn ít nhất 1 báo giá.",
  // Phần việc không ở đúng trạng thái nguồn của thao tác, hoặc không thuộc người thao tác
  'ERR-RFQ-17': "Phần việc đang ở trạng thái {status} nên không thể thực hiện thao tác này.",
  // Báo bàn giao khi chưa gắn lô nào
  'ERR-RFQ-18': "Cần gắn ít nhất 1 lô sản xuất trước khi báo bàn giao.",
  // Gắn lô không thuộc hộ thực hiện
  'ERR-RFQ-19': "Chỉ gắn được lô của chính xưởng bạn.",
  // Phần trăm tiến độ ngoài 0–100, ghi chú quá dài
  'ERR-RFQ-20': "Tiến độ phải là số nguyên từ 0 đến 100.",
  // Gắn / gỡ lô, sửa tiến độ sau khi đã bàn giao
  'ERR-RFQ-21': "Phần việc đã bàn giao nên không thể thay đổi lô hay tiến độ.",
  // Buyer xác nhận phần việc chưa Handed Over
  'ERR-RFQ-22': "Hộ chưa báo bàn giao phần việc này.",
  // Sản phẩm mẫu không tồn tại hoặc không còn công khai
  'ERR-RFQ-23': "Sản phẩm mẫu không còn khả dụng. Vui lòng chọn sản phẩm khác hoặc bỏ trống.",
  // Admin mở chi tiết báo giá / kênh khi yêu cầu còn Sent / Bidding
  'ERR-RFQ-24': "Chỉ xem được chi tiết báo giá sau khi yêu cầu đã đóng.",
  // Xóa yêu cầu không còn ở Draft
  'ERR-RFQ-25': "Yêu cầu đã đăng không thể xóa. Bạn có thể hủy yêu cầu.",
});
