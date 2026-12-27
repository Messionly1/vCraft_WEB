# Xin phép dùng ảnh và thông tin xưởng

Mỗi xưởng trong `workshops/` phải đồng ý trước khi đưa ảnh và thông tin vào repo. Nhóm quyết định (24/11) không lưu ảnh chụp tin nhắn: người liên hệ ghi tên và ngày vào cột "Trạng thái".

| Xưởng | Liên hệ công khai | Hỏi thêm | Trạng thái |
|---|---|---|---|
| Quạt Chàng Sơn – Cô Tuấn | Zalo trên quatchangson.vn | Giá sỉ quạt giấy (tọa độ đã có: Số 37 Xóm Đình) | Đã đồng ý (Trí liên hệ, 24/11); ảnh trang Facebook: đã đồng ý (Trí liên hệ, 26/11) |
| Xưởng Quạt Từ Tâm | Hotline / Zalo trên quattutam.vn/lien-he | Giá sỉ quạt vải, quạt tranh 1 m; dùng ảnh báo Dân trí, Hà Nội Mới về xưởng | Đã đồng ý (Trí liên hệ, 24/11) |
| Quạt nghệ thuật Dương Văn Đoàn | Chưa có (chỉ có báo chí) | Địa chỉ, ảnh tác phẩm độ phân giải cao, giá quạt trang trí | Đã đồng ý (Trí liên hệ, 24/11) |
| Cơ sở bà Nguyễn Thị Thuận | Chưa có (công ty của con gái bà, theo Dân Việt) | Địa chỉ, ảnh sản phẩm, giá | Đã đồng ý (Trí liên hệ, 24/11) |

`workshops/xuong-quat-hoa-an/` là xưởng hư cấu (ảnh CC BY-SA từ Wikimedia Commons, ghi nguồn ở `CREDITS.md`), không cần xin phép. Kịch bản K7 khóa xưởng này thay vì một xưởng thật.

Năm hộ thêm ngày 19/12 cũng là **hộ hư cấu**, không cần xin phép: `workshops/ho-vot-nan-bo-tre/`, `workshops/quat-giay-nep-gap/`, `workshops/quat-mua-lua-dao/`, `workshops/quat-que-gieng-lang/`, `workshops/xuong-quat-dong-sen/`. Tên người không trùng ai trong các bài báo ở `CREDITS.md`; ảnh nghệ nhân chỉ có bàn tay. Muốn đưa một hộ có thật vào thì phải xin phép và thêm dòng vào bảng trên trước.

## Mẫu tin nhắn

> Chào cô/chú/anh/chị, cháu là sinh viên nhóm 7 môn Phát triển ứng dụng Web (INT3306, Trường ĐH Công nghệ, ĐHQGHN). Nhóm cháu làm đồ án "vCraft – triển lãm số làng quạt Chàng Sơn", giới thiệu các xưởng quạt của làng (không bán hàng, không thu phí). Nhóm xin phép dùng ảnh và thông tin trên website / bài báo về xưởng mình để làm dữ liệu demo, có ghi rõ nguồn. Nếu được, cô/chú cho nhóm xin thêm vị trí xưởng và giá tham khảo một vài loại quạt ạ. Cháu cảm ơn ạ!

Khi xưởng **không** đồng ý: xóa thư mục `workshops/<slug>/`, chạy lại `npm run seed`.

## Hỏi thêm để thay ảnh minh họa bằng ảnh thật (13/12/2026)

Đợt bổ sung 13/12 đã thêm sản phẩm và lô cho bà Thuận, anh Đoàn và Hòa An bằng ảnh minh họa Wikimedia Commons (xem `CREDITS.md`). Khi liên hệ lại các xưởng, nên hỏi:

| Xưởng | Câu hỏi |
|---|---|
| Bà Nguyễn Thị Thuận | 4–6 ảnh sản phẩm đang bán chạy (chụp nền trơn); giá sỉ quạt vải in chữ theo mốc 500 / 1.000 / 2.000 chiếc; xưởng có nhận quạt múa không; thời gian làm một đơn 1.000 chiếc |
| Anh Dương Văn Đoàn | Ảnh tác phẩm độ phân giải cao (quạt thủy mặc, rồng phượng, sông nước); khổ quạt phổ biến và giá theo khổ; mỗi chiếc khổ lớn mất bao lâu; tên khách sạn, triển lãm được phép nhắc |
| Cả hai | Ảnh các công đoạn tại xưởng (chẻ nan, bồi giấy, vẽ) để thay ảnh mốc dùng chung; giờ mở cửa thật; vị trí chính xác trên bản đồ |

Có ảnh thật thì thay tệp cùng tên trong `workshops/<slug>/products/`, sửa dòng tương ứng trong `CREDITS.md`, chạy lại `npm run seed`.
