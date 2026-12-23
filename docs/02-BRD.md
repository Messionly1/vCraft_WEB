# BRD – Tài liệu Yêu cầu Nghiệp vụ (Business Requirements Document)

**Dự án vCraft – "Tinh hoa làng nghề, muôn phương lan tỏa" · Làng quạt Chàng Sơn**

---

## 1. Document control

| Mục | Nội dung |
|---|---|
| Tên tài liệu | BRD – vCraft (làng quạt Chàng Sơn, Thạch Thất, Hà Nội) |
| Mã tài liệu | `docs/02-BRD.md` |
| Phiên bản | 1.3 |
| Ngày phát hành | 16/11/2026 |
| Trạng thái | **Approved v1.3** (đủ 3 chữ ký ngày 19/11/2026, xem bảng duyệt bên dưới). Mọi Open Issue đã đóng |
| Môn học | INT3306 – Phát triển ứng dụng web, Fall 2026 |
| Đơn vị soạn | Nhóm 7 |
| Thành viên | Nguyễn Đình Thắng (Tech lead) · Phạm Vinh Trí · Bùi Công Huy |
| Người rà soát / phê duyệt | Cả 3 thành viên Nhóm 7 |
| Tài liệu nguồn | `docs/00-de-bai.md` (đề bài – thẩm quyền cao nhất) · `docs/01-quyet-dinh-nghiep-vu.md` (quyết định của nhóm) |
| Tài liệu kế tiếp | SRS → Design → Tasks → Code (quy trình Spec-Driven SDLC) |

**Bảng duyệt** (mỗi người tự điền khi đã đọc và đồng ý; đủ 3 dòng thì đổi Trạng thái sang Approved)

| Thành viên | Vai trò | Phiên bản duyệt | Ngày | Ghi chú |
|---|---|---|---|---|
| Nguyễn Đình Thắng | Tech lead | 1.3 | 19/11/2026 | Đã rà toàn bộ (R1 … R10) và phần AUTH, ADM, NEWS, MAP, NTF |
| Phạm Vinh Trí | Dev | 1.3 | 19/11/2026 | Đã rà phần SHOW, PROD, BATCH, QR, MEDIA |
| Bùi Công Huy | Dev | 1.3 | 19/11/2026 | Đã rà phần RFQ, BID, state machine và đối chiếu hợp đồng 1.3.0 |

**Lịch sử thay đổi**

| Phiên bản | Ngày | Người sửa | Nội dung |
|---|---|---|---|
| 1.0 | 15/11/2026 | Nhóm 7 | Bản đầu tiên |
| 1.1 | 15/11/2026 | Nhóm 7 | Xử lý Open Issues (mục 16): OI-01 theo điều chỉnh của giảng viên; thêm BR-71, BRULE-57; hạ BR-30, BR-68 xuống Should; chốt phương án môi trường demo; cập nhật AS-03, AS-05, AS-21, RISK-01, mục 14 |
| 1.2 | 16/11/2026 | Nhóm 7 | Đóng OI-03 (chốt không bán lẻ); sửa lời BR-01, BR-36 cho khớp BRULE-57 (OI-SRS-01); chuyển module Thông báo (BR-61 … BR-63) từ Huy sang Thắng (OI-SRS-12) |
| 1.3 | 16/11/2026 | Nhóm 7 | Rút gọn phạm vi theo tiêu chí chấm điểm của giảng viên (`00-de-bai.md`). **Hủy 9 BR**: BR-07, BR-23, BR-31, BR-44, BR-46, BR-60, BR-63, BR-69, BR-70 (U1 … U5 ở §6.3, F04, CON-08, thực thể Ghi chú đính chính). **Hạ Must → Should**: BR-06, BR-43. BR-29, BRULE-16: bỏ ghi chú đính chính. BRULE-54: mọi tin đã đăng đều công khai. NFR-09: bỏ giới hạn số lần tải lên. Thêm NFR-18 … NFR-20 và §14.4 đối chiếu tiêu chí chấm điểm · **19/11/2026 (sửa lời, không đổi version):** sửa lỗi hình thức R1 … R10 theo `06-tasks.md` §2, không đổi nghiệp vụ hay ID; thêm bảng duyệt · **23/12/2026 (không đổi version):** đổi Trạng thái sang Approved vì bảng duyệt đã đủ 3 chữ ký |

**Quy ước ID** (cố định, không đánh số lại khi sửa; ID bị bỏ thì ghi "Đã hủy", không tái sử dụng)

| Tiền tố | Ý nghĩa | Tiền tố | Ý nghĩa |
|---|---|---|---|
| `BO-xx` | Mục tiêu kinh doanh | `AS-xx` | Giả định |
| `BR-xx` | Yêu cầu nghiệp vụ | `CON-xx` | Ràng buộc |
| `BRULE-xx` | Luật nghiệp vụ | `DEP-xx` | Phụ thuộc |
| `ST-xx` | Dòng chuyển trạng thái (state transition) | `RISK-xx` | Rủi ro |
| `NFR-xx` | Yêu cầu phi chức năng | `OI-xx` | Vấn đề mở |

**Quy ước trích nguồn**

| Mã | Mục trong đề bài | Mã | Mục trong đề bài |
|---|---|---|---|
| ĐB-2 | §2 Mô tả tổng quan | ĐB-4.1a | §4.1 Lưu vòng đời lô (mốc thời gian + ảnh) |
| ĐB-3.A1 | §3 Artisan – Quản lý hồ sơ xưởng | ĐB-4.1b | §4.1 QR cho mỗi lô + landing page |
| ĐB-3.A2 | §3 Artisan – Đăng sản phẩm kèm nhật ký sản xuất | ĐB-4.2a | §4.2 State machine báo giá |
| ĐB-3.A3 | §3 Artisan – Nhận và chào giá yêu cầu báo giá | ĐB-4.2b | §4.2 Khóa bản ghi, cập nhật trạng thái |
| ĐB-3.B1 | §3 Buyer – Xem danh mục theo Hộ / Phân loại | ĐB-4.3a | §4.3 Tích hợp API bản đồ |
| ĐB-3.B2 | §3 Buyer – Bản đồ làng nghề | ĐB-4.3b | §4.3 Pin theo tọa độ + popup |
| ĐB-3.B3 | §3 Buyer – Tạo yêu cầu báo giá, gửi tới hộ phù hợp | ĐB-4.4a | §4.4 Giao diện đẹp, image-centric |
| ĐB-3.C1 | §3 Admin – Kiểm duyệt, cấp tài khoản hộ | ĐB-4.4b | §4.4 Upload nhiều ảnh, tối ưu kích thước |
| ĐB-3.C2 | §3 Admin – Tin tức cộng đồng | QĐ §n | Mục n của file quyết định nghiệp vụ |

---

## 2. Executive summary

vCraft là nền tảng web dành cho Ban quản lý (BQL) làng quạt Chàng Sơn, đóng vai trò một **"Triển lãm số" (digital exhibition)** thay vì một sàn bán lẻ. Sản phẩm giải quyết bốn việc:

1. **Trưng bày**: mỗi hộ gia đình / nghệ nhân (Artisan) có một showroom riêng kể câu chuyện làm nghề và trưng bày sản phẩm.
2. **Truy xuất nguồn gốc (traceability)**: mỗi lô sản phẩm có nhật ký sản xuất và một mã QR dẫn tới trang kể lại toàn bộ quy trình.
3. **Kết nối đơn sỉ**: khách mua sỉ (Buyer) đăng yêu cầu lên sàn công khai, các hộ gửi **báo giá kín (sealed bid)**, hai bên bàn bạc, Buyer chốt một hoặc nhiều hộ để chia đơn lớn; hệ thống theo dõi đến khi giao hàng.
4. **Vận hành làng nghề**: BQL (Admin) duyệt đúng người trong làng, đăng tin cộng đồng, giám sát sàn; du khách xem bản đồ để biết xưởng nào đang mở cửa.

| Chỉ số tóm tắt | Giá trị |
|---|---|
| Số yêu cầu nghiệp vụ | 71 ID BR: 48 Must · 14 Should · 0 Could · 9 đã hủy (v1.3) |
| Số luật nghiệp vụ | 57 BRULE (BRULE-01 … BRULE-57) + 22 dòng chuyển trạng thái (ST) |
| Thời hạn | 14/12/2026 (4 tuần kể từ 15/11/2026) |
| Nguồn lực | 3 lập trình viên full-stack làm song song theo module dọc |
| Điểm khác biệt nghiệp vụ | Không bán lẻ; báo giá kín; Admin không được nhận đơn (nguyên tắc công bằng) |

---

## 3. Bối cảnh & problem statement

### 3.1. Bối cảnh

- Làng Chàng Sơn (Thạch Thất, Hà Nội) là làng nghề làm quạt truyền thống: quạt giấy, quạt lụa, quạt nan tre, quạt trang trí, quạt biểu diễn và quạt quà tặng in logo.
- Sản xuất theo hộ gia đình. Một số hộ làm trọn sản phẩm, một số hộ chỉ chuyên một công đoạn (ví dụ chuyên vót nan).
- Đề bài yêu cầu nền tảng phục vụ BQL làng nghề, trọng tâm là trưng bày, minh bạch quy trình và điều phối đơn mua buôn, không phải bán lẻ.
- Nhóm chưa khảo sát thực địa; các "nỗi đau" dưới đây suy ra từ đề bài và được coi là giả định (AS-01).

### 3.2. Problem statement

| # | Vấn đề hiện tại | Ai chịu ảnh hưởng | Hệ quả | vCraft giải quyết bằng |
|---|---|---|---|---|
| P1 | Hộ làm nghề không có không gian số để kể câu chuyện và trưng bày sản phẩm độc bản | Artisan, Guest | Giá trị thủ công không được nhận biết, khó phân biệt với hàng công nghiệp | Showroom riêng cho từng hộ (BO-01) |
| P2 | Khách không kiểm chứng được sản phẩm làm ở đâu, làm thế nào; hàng nhái trà trộn | Buyer, Guest, BQL | Mất niềm tin, mất uy tín làng nghề | Nhật ký lô + QR (BO-02); duyệt Artisan (BO-04) |
| P3 | Đơn sỉ lớn (vài nghìn chiếc) vượt năng lực một hộ; khách không biết hỏi hộ nào; việc chia đơn thiếu minh bạch | Buyer, Artisan, BQL | Mất đơn, hoặc đơn dồn về một vài hộ quen | Sàn yêu cầu + báo giá kín + chia đơn cho nhiều hộ (BO-03) |
| P4 | Du khách không biết xưởng nào đang mở cửa, có nhận khách trải nghiệm không | Guest / Tourist | Bỏ lỡ khách tham quan | Bản đồ tương tác (BO-05) |
| P5 | Thông tin chung (giá tre, giấy; lịch cúp điện; chính sách) truyền miệng, không tới đủ các hộ | Artisan, BQL | Hộ bị động trong sản xuất | Tin tức cộng đồng (BO-06) |

---

## 4. Mục tiêu kinh doanh (Business Objectives)

KPI được đo trên môi trường demo với bộ dữ liệu mẫu (AS-22), tại thời điểm nghiệm thu 14/12/2026.

| ID | Mục tiêu | KPI đo được | Cách đo |
|---|---|---|---|
| BO-01 | Tạo "Triển lãm số" cho làng quạt: mỗi hộ một showroom kể chuyện nghề và trưng bày sản phẩm | (a) ≥ 30 showroom và ≥ 300 sản phẩm công khai trong dữ liệu demo; (b) một Artisan mới hoàn thiện showroom tối thiểu trong ≤ 15 phút; (c) 100% showroom có URL cố định | Đếm dữ liệu; bấm giờ kịch bản thử |
| BO-02 | Minh bạch hóa quy trình sản xuất bằng truy xuất nguồn gốc theo lô | (a) 100% lô có đúng 1 QR; (b) quét QR bằng điện thoại ra trang lô trong ≤ 3 giây trên 4G; (c) trang lô hiển thị 100% mốc nhật ký theo đúng thứ tự thời gian | Kiểm thử tự động + quét thử trên 2 điện thoại |
| BO-03 | Kết nối đơn mua sỉ và chia đơn lớn cho nhiều hộ một cách công bằng, minh bạch | (a) kịch bản "5.000 quạt in logo" chạy trọn Draft → Delivered, chia cho ≥ 2 hộ; (b) 0 trường hợp hai thao tác xung đột cùng thành công trong ≥ 20 lần thử đồng thời; (c) 0 báo giá do Admin tạo; (d) 0 lần lộ giá cho người không có quyền trong bộ kiểm thử phân quyền | Demo end-to-end; kiểm thử đồng thời; kiểm thử phân quyền |
| BO-04 | Bảo đảm chỉ người trong làng mới được trưng bày và nhận đơn | (a) 100% showroom công khai thuộc Artisan đã duyệt; (b) 100% quyết định duyệt / từ chối / khóa có người thực hiện, thời điểm và lý do (nếu có) trong audit log | Truy vấn đối chiếu dữ liệu |
| BO-05 | Thu hút khách tham quan, trải nghiệm tại xưởng | (a) 100% xưởng đã duyệt có tọa độ đều có pin; (b) trạng thái "Đang mở cửa" đúng 100% so với giờ khai báo trong 10 ca thử; (c) từ pin đến showroom ≤ 2 lần bấm | Kiểm thử thủ công theo ca thử |
| BO-06 | Có một kênh thông tin chính thức của BQL tới các hộ | (a) tin mới đăng xuất hiện trên trang tin trong ≤ 1 phút; (b) đủ 4 loại tin, lọc được theo loại | Kiểm thử thủ công |
| BO-07 | Trải nghiệm tập trung vào hình ảnh, nhanh trên di động | (a) trang danh sách tải xong ≤ 3 giây trên 4G với 500 sản phẩm; (b) ảnh thumbnail trung bình ≤ 40 KB; (c) không cuộn ngang ở bề rộng 360 px | Đo bằng công cụ của trình duyệt (giả lập 4G) |
| BO-08 | Bàn giao sản phẩm demo được đúng hạn | 100% BR mức Must đạt tiêu chí chấp nhận vào 14/12/2026 | Bảng nghiệm thu theo BR |

---

## 5. Stakeholders & vai trò

### 5.1. Stakeholders

| Stakeholder | Vai trò với dự án | Mối quan tâm chính | Mức ảnh hưởng |
|---|---|---|---|
| Giảng viên INT3306 | Người ra đề, chấm vấn đáp | Đáp ứng đủ đề bài §3 và §4.1–4.4; demo trực tiếp chạy ổn | Rất cao |
| BQL làng nghề / Hội làng nghề Chàng Sơn (persona) | Chủ sở hữu nghiệp vụ, người dùng vai trò Admin | Đúng người trong làng; công bằng giữa các hộ; thông tin tới các hộ | Cao |
| Hộ gia đình / nghệ nhân (persona) | Người dùng vai trò Artisan | Có nơi trưng bày; nhận được đơn sỉ; thao tác đơn giản trên điện thoại | Cao |
| Khách mua sỉ: trường học, doanh nghiệp, đoàn nghệ thuật (persona) | Người dùng vai trò Buyer | So sánh được báo giá; giao đúng hạn; biết nguồn gốc | Cao |
| Du khách / người quét QR (persona) | Người dùng vai trò Guest | Xem nhanh, không cần tài khoản | Trung bình |
| Nhóm 7 | Phân tích, phát triển, kiểm thử | Phạm vi vừa sức 4 tuần; ít xung đột khi làm song song | Rất cao |

### 5.2. Vai trò người dùng trong hệ thống

| Vai trò | Mô tả | Cách có tài khoản | Nguồn |
|---|---|---|---|
| **Guest** (khách vãng lai / Tourist) | Xem mọi nội dung công khai, quét QR | Không cần tài khoản | QĐ §2 |
| **Buyer** (khách mua sỉ) | Đăng yêu cầu báo giá, xem báo giá, bàn bạc, chốt, xác nhận nhận hàng | Tự đăng ký bằng email + mật khẩu | ĐB §3, QĐ §2 |
| **Artisan** (hộ gia đình / nghệ nhân) | Quản lý showroom, sản phẩm, lô, nhật ký; gửi báo giá; thực hiện phần việc | Tự đăng ký → Chờ duyệt → Admin duyệt | ĐB §3, QĐ §2 |
| **Admin** (Chủ tịch xã / Hội làng nghề) | Duyệt Artisan, khóa tài khoản, quản lý tin tức, giám sát sàn, xem audit log. **Không nhận đơn** | Tạo sẵn (seed) | ĐB §3, QĐ §2 |

### 5.3. Ma trận phân quyền (vai trò × chức năng)

Ký hiệu: ✔ được phép · ◐ được phép có điều kiện (xem ghi chú) · ✖ không được phép.

| # | Chức năng | Guest | Buyer | Artisan chờ duyệt / bị từ chối | Artisan đã duyệt | Admin |
|---|---|:-:|:-:|:-:|:-:|:-:|
| F01 | Xem showroom, danh bạ hộ, sản phẩm, trang QR | ✔ | ✔ | ✔ | ✔ | ✔ |
| F02 | Xem bản đồ làng nghề | ✔ | ✔ | ✔ | ✔ | ✔ |
| F03 | Xem tin tức công khai | ✔ | ✔ | ✔ | ✔ | ✔ |
| F04 | *(Đã hủy v1.3)* Xem tin "Chỉ Artisan" | ✖ | ✖ | ✖ | ✔ | ✔ |
| F05 | Xem sàn yêu cầu (phần mô tả công khai + số lượng báo giá) | ✔ | ✔ | ✔ | ✔ | ✔ |
| F06 | Xem tệp đính kèm và ngân sách dự kiến của yêu cầu | ✖ | ◐ chỉ yêu cầu của mình | ✖ | ✔ | ✔ |
| F07 | Đăng ký tài khoản | ✔ | – | – | – | ✖ (seed) |
| F08 | Nộp / nộp lại hồ sơ xét duyệt Artisan | ✖ | ✖ | ✔ | ✖ | ✖ |
| F09 | Duyệt / từ chối hồ sơ Artisan | ✖ | ✖ | ✖ | ✖ | ✔ |
| F10 | Khóa / mở khóa tài khoản | ✖ | ✖ | ✖ | ✖ | ✔ |
| F11 | Quản lý showroom của mình | ✖ | ✖ | ✖ | ✔ | ✖ |
| F12 | Quản lý sản phẩm của mình | ✖ | ✖ | ✖ | ✔ | ✖ |
| F13 | Quản lý lô, nhật ký, tải QR của mình | ✖ | ✖ | ✖ | ✔ | ✖ |
| F14 | Soạn, đăng, sửa, hủy yêu cầu báo giá của mình | ✖ | ✔ | ✖ | ✖ | ✖ |
| F15 | Gửi, sửa, rút báo giá | ✖ | ✖ | ✖ | ✔ | **✖** |
| F16 | Xem nội dung báo giá (giá, số lượng, thời gian) | ✖ | ◐ mọi báo giá của yêu cầu mình | ✖ | ◐ chỉ báo giá của mình | ◐ chỉ sau khi yêu cầu đã đóng; trước đó chỉ thấy số lượng |
| F17 | Trao đổi trong kênh bàn bạc | ✖ | ◐ với từng hộ đã báo giá cho yêu cầu mình | ✖ | ◐ với Buyer của báo giá mình | ◐ chỉ đọc, sau khi yêu cầu đã đóng |
| F18 | Chốt báo giá | ✖ | ◐ yêu cầu của mình | ✖ | ✖ | **✖** |
| F19 | Cập nhật tiến độ, gắn lô, báo bàn giao phần việc | ✖ | ✖ | ✖ | ◐ phần việc của mình | ✖ |
| F20 | Xác nhận đã nhận hàng | ✖ | ◐ yêu cầu của mình | ✖ | ✖ | ✖ |
| F21 | Ẩn / hủy yêu cầu vi phạm | ✖ | ✖ | ✖ | ✖ | ◐ bắt buộc lý do, có audit log |
| F22 | Xem bảng điều phối đơn (phân bổ + tiến độ) | ✖ | ✖ | ✖ | ✖ | ✔ chỉ đọc |
| F23 | Quản lý tin tức (thêm, sửa, xóa, ghim) | ✖ | ✖ | ✖ | ✖ | ✔ |
| F24 | Xem audit log | ✖ | ✖ | ✖ | ✖ | ✔ chỉ đọc |
| F25 | Nhận thông báo trong ứng dụng | ✖ | ✔ | ✔ | ✔ | ✔ |
| F26 | Tải ảnh lên | ✖ | ◐ tệp đính kèm yêu cầu, tin nhắn | ◐ ảnh hồ sơ xét duyệt | ✔ | ◐ ảnh tin tức |

---

## 6. Phạm vi

### 6.1. In-scope (bản phát hành 14/12/2026)

| # | Hạng mục | BR liên quan |
|---|---|---|
| S1 | Tài khoản, đăng nhập, phân quyền 4 vai trò | BR-01 … BR-07 |
| S2 | Đăng ký và duyệt Artisan; khóa tài khoản | BR-08 … BR-12 |
| S3 | Showroom từng hộ, danh bạ các hộ | BR-13 … BR-17 |
| S4 | Sản phẩm trưng bày theo Hộ / Phân loại, giá tham khảo | BR-18 … BR-23 |
| S5 | Lô sản xuất, nhật ký theo công đoạn, QR, trang truy xuất | BR-24 … BR-31 |
| S6 | Sàn yêu cầu công khai, báo giá kín, phiên bản báo giá | BR-32 … BR-44 |
| S7 | Kênh bàn bạc không realtime | BR-45, BR-46 |
| S8 | Chốt một / nhiều hộ, khóa bản ghi, sản xuất, giao nhận, điều phối | BR-47 … BR-53 |
| S9 | Bản đồ làng nghề tương tác | BR-54 … BR-56 |
| S10 | Tin tức cộng đồng | BR-57 … BR-60 |
| S11 | Thông báo trong ứng dụng | BR-61 … BR-63 |
| S12 | Tải nhiều ảnh, tối ưu ảnh, giao diện image-centric, responsive | BR-64 … BR-66, NFR |
| S13 | Audit log, công cụ quản trị | BR-67 … BR-70 |

### 6.2. Out-of-scope

| # | Hạng mục ngoài phạm vi | Lý do | Nguồn |
|---|---|---|---|
| X1 | Bán lẻ: giỏ hàng, đặt mua lẻ | Nhóm chốt chỉ trưng bày; mọi giao dịch qua yêu cầu báo giá | QĐ §3, §13 |
| X2 | Thanh toán online, đặt cọc, hợp đồng điện tử | Thực hiện ngoài hệ thống | QĐ §4, §13 |
| X3 | Vận chuyển, theo dõi vận đơn | Ngoài hệ thống | QĐ §13 |
| X4 | Chat realtime | Kênh bàn bạc dạng tin nhắn không realtime | QĐ §4, §13 |
| X5 | Đánh giá sao, bình luận | Ngoài phạm vi | QĐ §13 |
| X6 | Ứng dụng mobile native | Dùng web responsive | QĐ §13 |
| X7 | Đặt lịch tham quan | Chỉ hiển thị số điện thoại | QĐ §7, §13 |
| X8 | Hủy đơn / xử lý tranh chấp sau khi đã chốt ngay trong hệ thống | Xử lý ngoài hệ thống; Admin chỉ có quyền xem để hỗ trợ | AS-11 |
| X9 | Nhiều làng nghề / nhiều nghề trên một hệ thống | Bản này phục vụ riêng làng Chàng Sơn | CON-14 |
| X10 | Xác thực CCCD với cơ quan nhà nước, xác minh email | Admin đối chiếu thủ công | AS-12, AS-23 |

### 6.3. Future (sau 14/12/2026 hoặc khi còn thời gian)

| # | Hạng mục | Mức hiện tại |
|---|---|---|
| U1 | Thông báo qua email; quên mật khẩu qua email | **Đã hủy (v1.3)** (BR-63, BR-07) |
| U2 | Giao diện tiếng Anh (i18n) | **Đã hủy (v1.3)** (BR-70) |
| U3 | Thống kê cho Admin | **Đã hủy (v1.3)** (BR-69) |
| U4 | Lưu nháp ngoại tuyến khi mạng ở xưởng yếu | **Đã hủy (v1.3)** (BR-31, BR-44) |
| U5 | Admin quản lý danh mục sản phẩm | **Đã hủy (v1.3)** (BR-23); danh mục nạp bằng dữ liệu seed |
| U6 | Tự động xác nhận nhận hàng sau 7 ngày kể từ khi hộ báo bàn giao | Future |
| U7 | Buyer chốt thiếu số lượng, hoặc điều chỉnh số lượng phân bổ cho từng hộ khi chốt | Future (OI-06) |
| U8 | Hủy / tranh chấp / phân bổ lại phần việc sau khi chốt | Future (OI-07). Bản 1.0: BQL hỗ trợ ngoài hệ thống, theo dõi qua bảng điều phối (BR-53) |
| U9 | Đặt lịch tham quan, đánh giá sao, thanh toán | Future |

---

## 7. Quy trình To-Be

### 7.1. P1 – Đăng ký & duyệt Artisan

| Bước | Tác nhân | Hành động | Kết quả |
|---|---|---|---|
| 1 | Artisan | Điền form đăng ký: email, mật khẩu, tên chủ hộ, số CCCD, địa chỉ xưởng trong làng, ảnh xưởng (≥ 1), giấy chứng nhận (nếu có) | Hồ sơ được gửi |
| 2 | Hệ thống | Kiểm tra đủ trường, email và CCCD chưa được dùng, CCCD không trùng Admin | Tài khoản ở trạng thái **Chờ duyệt** |
| 3 | Admin | Mở hàng chờ duyệt, xem hồ sơ, đối chiếu với danh sách hộ trong làng | – |
| 4a | Admin | Duyệt | Trạng thái **Đã duyệt**; mở quyền showroom, sản phẩm, lô, báo giá |
| 4b | Admin | Từ chối kèm lý do | Trạng thái **Từ chối**; Artisan thấy lý do |
| 5 | Hệ thống | Gửi thông báo cho Artisan; ghi audit log | – |
| 6 | Artisan | (Nếu bị từ chối) sửa hồ sơ, nộp lại | Quay về **Chờ duyệt** |

```mermaid
flowchart TD
    A["Artisan điền form đăng ký và hồ sơ xét duyệt"] --> B{"Hồ sơ hợp lệ?"}
    B -- "Không" --> A
    B -- "Có" --> C["Trạng thái: Chờ duyệt"]
    C --> D["Admin xem hàng chờ, đối chiếu hồ sơ"]
    D --> E{"Quyết định của Admin"}
    E -- "Duyệt" --> F["Trạng thái: Đã duyệt"]
    E -- "Từ chối kèm lý do" --> G["Trạng thái: Từ chối"]
    F --> H["Thông báo cho Artisan, ghi audit log"]
    G --> H
    H --> I{"Bị từ chối?"}
    I -- "Có" --> J["Artisan sửa hồ sơ và nộp lại"]
    J --> C
    I -- "Không" --> K["Artisan bắt đầu dựng showroom"]
```

### 7.2. P2 – Quản lý showroom

| Bước | Tác nhân | Hành động | Kết quả |
|---|---|---|---|
| 1 | Artisan đã duyệt | Khai hồ sơ xưởng: tên hộ, ảnh bìa, câu chuyện làm nghề, lịch sử gia đình, nghệ nhân, chứng nhận, thư viện ảnh xưởng, liên hệ, danh mục và công đoạn chuyên môn | Bản nháp showroom |
| 2 | Artisan | Chọn vị trí xưởng trên bản đồ; khai giờ mở cửa theo ngày trong tuần; bật / tắt cờ nhận khách tham quan | Có tọa độ và giờ mở cửa |
| 3 | Hệ thống | Kiểm tra thông tin tối thiểu (BRULE-09) | Showroom được công khai tại URL cố định |
| 4 | Artisan | (Tùy chọn) chọn sản phẩm nổi bật, sắp xếp bộ sưu tập | Showroom được tùy biến |
| 5 | Guest / Buyer | Mở showroom từ danh bạ hộ, bản đồ, trang sản phẩm hoặc trang QR | Xem câu chuyện, sản phẩm, lô gần đây, vị trí |

```mermaid
flowchart LR
    A["Artisan đã duyệt"] --> B["Khai hồ sơ xưởng và tải ảnh"]
    B --> C["Chọn tọa độ, giờ mở cửa, cờ nhận khách"]
    C --> D{"Đủ thông tin tối thiểu?"}
    D -- "Chưa" --> B
    D -- "Đủ" --> E["Showroom công khai tại URL cố định"]
    E --> F["Tùy biến: sản phẩm nổi bật, thứ tự bộ sưu tập"]
    E --> G["Pin xuất hiện trên bản đồ làng"]
    E --> H["Guest và Buyer xem showroom"]
```

### 7.3. P3 – Đăng sản phẩm & nhật ký lô

| Bước | Tác nhân | Hành động | Kết quả |
|---|---|---|---|
| 1 | Artisan | Tạo sản phẩm (mẫu): tên, danh mục, mô tả, chất liệu, kích thước, giá tham khảo, ảnh | Sản phẩm ở trạng thái Nháp hoặc Công khai |
| 2 | Artisan | Tạo lô cho sản phẩm: số lượng, ngày bắt đầu | Lô ở trạng thái **Đang sản xuất**; hệ thống sinh QR |
| 3 | Artisan | Ghi mốc nhật ký cho từng công đoạn: công đoạn, ngày, mô tả, ảnh minh chứng (≥ 1) | Mốc xuất hiện trên trang QR |
| 4 | Artisan | Lặp lại bước 3 đến mốc Thành phẩm | Dòng thời gian đầy đủ |
| 5 | Artisan | Đánh dấu lô **Hoàn thành** | Nhật ký bị khóa hoàn toàn |
| 6 | Artisan | Tải ảnh QR về để in, dán lên sản phẩm / bao bì của lô | Mọi sản phẩm cùng lô dùng chung một QR |

```mermaid
flowchart TD
    A["Artisan tạo sản phẩm kèm ảnh và giá tham khảo"] --> B["Tạo lô: số lượng, ngày bắt đầu"]
    B --> C["Hệ thống sinh QR và URL công khai của lô"]
    C --> D["Ghi mốc nhật ký: công đoạn, ngày, mô tả, ảnh"]
    D --> E{"Đã tới mốc Thành phẩm?"}
    E -- "Chưa" --> D
    E -- "Rồi" --> F["Đánh dấu lô Hoàn thành"]
    F --> G["Nhật ký bị khóa"]
    C --> H["Tải QR để in và dán lên sản phẩm"]
```

### 7.4. P4 – Quét QR truy xuất nguồn gốc

| Bước | Tác nhân | Hành động | Kết quả |
|---|---|---|---|
| 1 | Guest | Dùng camera điện thoại quét QR trên sản phẩm | Trình duyệt mở URL công khai của lô, không cần đăng nhập |
| 2 | Hệ thống | Hiển thị phần (a): tóm tắt showroom của hộ (ảnh, câu chuyện, chứng nhận, link showroom) | – |
| 3 | Hệ thống | Hiển thị phần (b): thông tin sản phẩm, lô (mã lô, số lượng, trạng thái) và toàn bộ dòng thời gian từ mốc đầu tiên | – |
| 4 | Guest | (Tùy chọn) mở showroom đầy đủ, xem sản phẩm khác, xem vị trí trên bản đồ | Chuyển sang luồng khám phá |

```mermaid
sequenceDiagram
    actor G as Guest
    participant S as vCraft
    G->>S: Quét QR trên sản phẩm, mở URL của lô
    S-->>G: Phần a - tóm tắt showroom của hộ
    S-->>G: Phần b - sản phẩm, lô và dòng thời gian từ mốc đầu tiên
    G->>S: Bấm xem showroom đầy đủ
    S-->>G: Trang showroom của hộ
```

### 7.5. P5 – Yêu cầu → báo giá kín → bàn bạc → chốt → sản xuất → giao

| Bước | Tác nhân | Hành động | Trạng thái yêu cầu sau bước |
|---|---|---|---|
| 1 | Buyer | Soạn yêu cầu: tiêu đề, danh mục / sản phẩm mẫu, số lượng, mô tả tùy chỉnh, tệp đính kèm, ngân sách (tùy chọn), hạn giao, hạn nhận báo giá | Draft |
| 2 | Buyer | Đăng lên sàn | Sent |
| 3 | Hệ thống | Hiển thị trên sàn công khai; gửi thông báo tới các hộ phù hợp (trùng danh mục hoặc công đoạn chuyên môn) | Sent |
| 4 | Artisan | Xem yêu cầu, gửi báo giá kín: đơn giá, số lượng nhận, thời gian hoàn thành, ghi chú, ảnh mẫu | Bidding (từ báo giá đầu tiên) |
| 5 | Buyer ↔ Artisan | Trao đổi riêng trong kênh gắn với từng báo giá | Bidding |
| 6 | Artisan | Cập nhật báo giá (tạo phiên bản mới) hoặc rút | Bidding |
| 7 | Buyer | So sánh, chọn một hoặc nhiều báo giá sao cho tổng số lượng ≥ số lượng yêu cầu, bấm Chốt | Accepted |
| 8 | Hệ thống | Trong một thao tác nguyên tử: khóa yêu cầu, đánh dấu báo giá được chọn / bị từ chối, tạo phần việc cho từng hộ được chọn, gửi thông báo | Accepted |
| 9 | Artisan được chọn | Bắt đầu sản xuất, cập nhật tiến độ, gắn lô (có QR) vào phần việc | In Production |
| 10 | Artisan được chọn | Báo đã bàn giao phần việc | In Production |
| 11 | Buyer | Xác nhận đã nhận từng phần việc | Delivered khi mọi phần việc đã nhận |
| N1 | Buyer | Hủy trước khi chốt | Cancelled |
| N2 | Admin | Ẩn / hủy yêu cầu vi phạm, kèm lý do | Cancelled |
| N3 | Hệ thống | Hết hạn mà không có báo giá, hoặc Buyer không chốt trong 7 ngày sau hạn | Expired |

```mermaid
sequenceDiagram
    autonumber
    actor B as Buyer
    participant S as vCraft
    actor A1 as Artisan A
    actor A2 as Artisan B
    B->>S: Soạn yêu cầu 5.000 quạt in logo (Draft)
    B->>S: Đăng lên sàn (Sent)
    S-->>A1: Thông báo yêu cầu phù hợp
    S-->>A2: Thông báo yêu cầu phù hợp
    A1->>S: Gửi báo giá kín, nhận 3.000 chiếc (Bidding)
    A2->>S: Gửi báo giá kín, nhận 2.000 chiếc
    S-->>B: Thông báo có báo giá mới
    B->>S: Nhắn tin bàn bạc với Artisan A
    S-->>A1: Thông báo tin nhắn mới
    A1->>S: Cập nhật báo giá, phiên bản 2
    B->>S: Chốt báo giá A phiên bản 2 và B phiên bản 1
    S->>S: Khóa yêu cầu, tạo 2 phần việc, từ chối các báo giá còn lại (Accepted)
    S-->>A1: Thông báo báo giá được chọn
    S-->>A2: Thông báo báo giá được chọn
    A1->>S: Bắt đầu sản xuất, gắn lô có QR (In Production)
    A2->>S: Bắt đầu sản xuất, gắn lô có QR
    A1->>S: Báo đã bàn giao
    B->>S: Xác nhận đã nhận phần việc của A
    A2->>S: Báo đã bàn giao
    B->>S: Xác nhận đã nhận phần việc của B
    S->>S: Mọi phần việc đã nhận, yêu cầu chuyển Delivered
```

### 7.6. P6 – Bản đồ làng nghề

| Bước | Tác nhân | Hành động | Kết quả |
|---|---|---|---|
| 1 | Guest / Buyer | Mở trang Bản đồ | Bản đồ căn giữa làng Chàng Sơn, hiển thị pin của các xưởng |
| 2 | Hệ thống | Tính trạng thái "Đang mở cửa" theo giờ hiện tại và giờ mở cửa khai báo | Pin đang mở / đang đóng phân biệt được bằng mắt |
| 3 | Guest / Buyer | Lọc: đang mở cửa · có trải nghiệm · danh mục | Chỉ còn pin thỏa bộ lọc |
| 4 | Guest / Buyer | Bấm vào một pin | Popup: ảnh đại diện, tên hộ, giờ mở cửa, trạng thái, số điện thoại, link showroom |
| 5 | Guest / Buyer | Bấm link showroom | Mở showroom của hộ |

```mermaid
flowchart LR
    A["Mở trang Bản đồ"] --> B["Hiển thị pin các xưởng đã duyệt"]
    B --> C["Tính trạng thái Đang mở cửa theo giờ hiện tại"]
    C --> D{"Dùng bộ lọc?"}
    D -- "Có" --> E["Lọc: đang mở, có trải nghiệm, danh mục"]
    D -- "Không" --> F["Bấm vào pin"]
    E --> F
    F --> G["Popup: ảnh, tên hộ, giờ mở cửa, điện thoại"]
    G --> H["Mở showroom của hộ"]
```

### 7.7. P7 – Tin tức cộng đồng

| Bước | Tác nhân | Hành động | Kết quả |
|---|---|---|---|
| 1 | Admin | Soạn tin: tiêu đề, loại tin, nội dung, ảnh | Tin nháp |
| 2 | Admin | Đăng tin; (tùy chọn) ghim | Tin xuất hiện trên trang tin tức; tin ghim nằm trên đầu |
| 3 | Hệ thống | Ghi audit log | – |
| 4 | Guest / Buyer / Artisan | Mở trang tin tức, lọc theo loại, đọc chi tiết | Mọi tin đã đăng đều công khai |
| 5 | Admin | Sửa, gỡ ghim, xóa tin | Thay đổi được phản ánh trên trang tin; ghi audit log |

```mermaid
flowchart TD
    A["Admin soạn tin: tiêu đề, loại, nội dung, ảnh"] --> C["Đăng tin, mọi người xem được"]
    C --> E{"Ghim tin?"}
    E -- "Có" --> F["Tin nằm trên đầu danh sách"]
    E -- "Không" --> G["Tin xếp theo thời gian đăng"]
    F --> H["Ghi audit log"]
    G --> H
```

---

## 8. Yêu cầu nghiệp vụ (Business Requirements)

**Tổng hợp MoSCoW**

| Mức | Số lượng | BR |
|---|---|---|
| Must | 48 | 01–04, 08–10, 12–16, 18–21, 24–28, 32, 34–42, 45, 47–51, 53–58, 61, 64–67 |
| Should | 14 | 05, 06, 11, 17, 22, 29, 30, 33, 43, 52, 59, 62, 68, 71 |
| Could | 0 | – |
| Đã hủy (v1.3) | 9 | 07, 23, 31, 44, 46, 60, 63, 69, 70 |

Tiêu chí chấp nhận viết theo dạng **G** (Given) – **W** (When) – **T** (Then). Một BR có thể có nhiều tiêu chí, đánh số (1), (2)…

### 8.1. Tài khoản & phân quyền — phụ trách: Nguyễn Đình Thắng

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-01 | Guest xem được mọi nội dung công khai mà không cần đăng nhập: trang chủ, danh bạ hộ, showroom, sản phẩm, bản đồ, tin công khai, sàn yêu cầu (phần công khai), trang QR | Guest | Must | QĐ §2; ĐB-3.B1, ĐB-3.B2 | (1) **G** người dùng chưa đăng nhập **W** mở lần lượt 8 loại trang nêu trên **T** nội dung công khai hiển thị đúng phạm vi dành cho Guest (riêng sàn yêu cầu ở dạng danh sách rút gọn theo BRULE-57), không bị chuyển tới trang đăng nhập. (2) **G** Guest **W** bấm "Đăng yêu cầu" hoặc "Gửi báo giá" **T** được dẫn tới đăng nhập / đăng ký và sau khi đăng nhập quay lại đúng trang đang xem |
| BR-02 | Buyer tự đăng ký tài khoản bằng email và mật khẩu | Buyer | Must | QĐ §2; ĐB-3.B3 | (1) **G** email chưa tồn tại, mật khẩu ≥ 8 ký tự gồm cả chữ và số **W** gửi form đăng ký **T** tài khoản Buyer được tạo và đăng nhập được ngay. (2) **G** email đã tồn tại **W** gửi form **T** bị từ chối với thông báo "Email đã được sử dụng", không có tài khoản mới |
| BR-03 | Đăng nhập, đăng xuất; chống dò mật khẩu | Buyer, Artisan, Admin | Must | QĐ §2 | (1) **G** thông tin đúng **W** đăng nhập **T** vào trang làm việc đúng vai trò. (2) **G** nhập sai 5 lần liên tiếp trong 15 phút **W** thử lần thứ 6 **T** bị từ chối kể cả khi đúng mật khẩu, kèm thời gian phải chờ. (3) **G** đã đăng xuất **W** mở một trang cần quyền **T** bị yêu cầu đăng nhập |
| BR-04 | Mọi chức năng được kiểm soát theo vai trò đúng ma trận mục 5.3 | Tất cả | Must | QĐ §2; ĐB §3 | (1) **G** từng vai trò **W** thực hiện từng chức năng F01–F26 **T** kết quả cho phép / từ chối khớp 100% ma trận 5.3. (2) **G** người dùng không có quyền **W** cố truy cập trực tiếp bằng đường dẫn **T** bị từ chối và không lộ dữ liệu |
| BR-05 | Người dùng sửa hồ sơ cá nhân (tên hiển thị, số điện thoại) và đổi mật khẩu | Buyer, Artisan, Admin | Should | AS-13 | **G** đã đăng nhập, nhập đúng mật khẩu cũ **W** đổi mật khẩu mới hợp lệ **T** đăng nhập được bằng mật khẩu mới, mật khẩu cũ không còn dùng được |
| BR-06 | Admin khóa / mở khóa tài khoản Buyer hoặc Artisan, kèm lý do | Admin | Should | QĐ §2 | (1) **G** tài khoản đang hoạt động **W** Admin khóa và nhập lý do ≥ 10 ký tự **T** tài khoản không đăng nhập được, nhận thông báo lý do khi cố đăng nhập, thao tác có trong audit log. (2) **G** Artisan bị khóa **W** Guest mở danh bạ hộ, danh sách sản phẩm, bản đồ **T** showroom, sản phẩm và pin của hộ đó không xuất hiện (BRULE-07). (3) **G** không nhập lý do **W** bấm khóa **T** bị từ chối |
| BR-07 | Quên mật khẩu: đặt lại qua email | Buyer, Artisan | **Đã hủy (v1.3)** | QĐ §10, §14 | **G** email tồn tại **W** yêu cầu đặt lại **T** nhận email chứa liên kết có hiệu lực 30 phút, dùng được đúng 1 lần |

### 8.2. Đăng ký & duyệt Artisan — phụ trách: Nguyễn Đình Thắng

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-08 | Artisan tự đăng ký kèm hồ sơ xét duyệt: tên chủ hộ, số CCCD, địa chỉ xưởng trong làng, ảnh xưởng (≥ 1), giấy chứng nhận (tùy chọn) | Artisan | Must | ĐB-3.C1; QĐ §2 | (1) **G** đủ các trường bắt buộc, CCCD 12 chữ số, ≥ 1 ảnh xưởng **W** gửi **T** tài khoản được tạo ở trạng thái Chờ duyệt và xuất hiện trong hàng chờ của Admin. (2) **G** thiếu ảnh xưởng hoặc CCCD sai định dạng **W** gửi **T** bị từ chối, chỉ rõ trường lỗi |
| BR-09 | Admin xem hàng chờ, xem chi tiết hồ sơ, duyệt hoặc từ chối (từ chối bắt buộc có lý do) | Admin | Must | ĐB-3.C1; QĐ §2 | (1) **G** hồ sơ Chờ duyệt **W** Admin bấm Duyệt **T** trạng thái thành Đã duyệt, Artisan nhận thông báo, audit log ghi người duyệt và thời điểm. (2) **G** hồ sơ Chờ duyệt **W** Admin từ chối với lý do ≥ 10 ký tự **T** trạng thái thành Từ chối, Artisan thấy đúng lý do đó. (3) **G** lý do trống **W** từ chối **T** thao tác không được thực hiện |
| BR-10 | Artisan chưa được duyệt không thể hiện diện công khai hay tham gia sàn | Artisan | Must | ĐB-3.C1; QĐ §2 | (1) **G** Artisan Chờ duyệt hoặc Từ chối **W** đăng nhập **T** chỉ thấy trang trạng thái hồ sơ; không tạo được showroom, sản phẩm, lô, báo giá. (2) **G** Artisan chưa duyệt **W** Guest tìm trong danh bạ hộ và bản đồ **T** không thấy hộ đó |
| BR-11 | Artisan bị từ chối được sửa hồ sơ và nộp lại | Artisan | Should | QĐ §2 | **G** hồ sơ ở trạng thái Từ chối **W** Artisan sửa và nộp lại **T** hồ sơ quay về Chờ duyệt, lịch sử lần từ chối trước (lý do, thời điểm) vẫn còn để Admin xem |
| BR-12 | Mỗi hộ một tài khoản; một người (theo CCCD) không đồng thời là Admin và Artisan | Artisan, Admin | Must | QĐ §2 [Chốt] công bằng | (1) **G** CCCD đã thuộc một hồ sơ Chờ duyệt / Đã duyệt **W** đăng ký Artisan mới với cùng CCCD **T** bị từ chối với thông báo "CCCD đã được đăng ký". (2) **G** CCCD trùng CCCD của một tài khoản Admin **W** đăng ký Artisan **T** bị từ chối. (3) **G** người dùng không phải Admin **W** xem bất kỳ trang nào **T** không thấy số CCCD của bất kỳ ai |
| BR-71 | Admin tạo tài khoản Artisan trực tiếp cho hộ không tự đăng ký được (vd. chủ hộ lớn tuổi), nhập hồ sơ như BR-08; tài khoản ở trạng thái Đã duyệt, hộ nhận mật khẩu ban đầu và phải đổi ở lần đăng nhập đầu | Admin | Should | ĐB-3.C1 ("cấp tài khoản"); OI-04 | (1) **G** Admin nhập đủ trường bắt buộc như BR-08 **W** bấm Tạo **T** tài khoản Artisan ở trạng thái Đã duyệt; audit log ghi người tạo và thời điểm. (2) **G** CCCD đã tồn tại hoặc trùng CCCD của Admin **W** bấm Tạo **T** bị từ chối như BR-12. (3) **G** tài khoản do Admin tạo **W** hộ đăng nhập lần đầu **T** bắt buộc đổi mật khẩu trước khi dùng chức năng khác |

### 8.3. Showroom hộ gia đình — phụ trách: Phạm Vinh Trí

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-13 | Artisan quản lý hồ sơ xưởng: tên hộ, ảnh bìa, câu chuyện làm nghề, lịch sử gia đình, nghệ nhân, chứng nhận chất lượng, thư viện ảnh xưởng, thông tin liên hệ, danh mục và công đoạn chuyên môn | Artisan | Must | ĐB-3.A1; QĐ §1, §5 | (1) **G** Artisan đã duyệt **W** lưu hồ sơ có đủ lịch sử gia đình, ≥ 1 ảnh xưởng, ≥ 1 chứng nhận **T** cả ba nhóm thông tin hiển thị trên showroom công khai trong ≤ 1 phút. (2) **G** Artisan A **W** cố sửa hồ sơ của Artisan B **T** bị từ chối. (3) **G** Artisan chọn công đoạn chuyên môn "Chẻ & vót nan" **W** lưu **T** showroom hiển thị nhãn công đoạn đó |
| BR-14 | Mỗi hộ có một trang showroom công khai tại URL cố định, gồm: ảnh bìa, câu chuyện, lịch sử, nghệ nhân, chứng nhận, thư viện ảnh, bộ sưu tập sản phẩm, lô gần đây, vị trí trên bản đồ, giờ mở cửa, liên hệ | Guest, Buyer | Must | ĐB-2; QĐ §5 [Chốt] | (1) **G** showroom đã công khai **W** Guest mở URL của hộ **T** thấy đủ 11 khối nội dung (khối chưa có dữ liệu thì ẩn, không báo lỗi). (2) **G** Artisan đổi tên hộ sau khi showroom đã công khai **W** mở URL cũ **T** vẫn ra đúng showroom đó. (3) **G** URL không tồn tại **W** mở **T** thấy trang "Không tìm thấy" có đường về danh bạ hộ |
| BR-15 | Danh bạ các hộ: liệt kê showroom, lọc theo danh mục và công đoạn chuyên môn | Guest, Buyer | Must | ĐB-3.B1; QĐ §5 | (1) **G** 30 hộ đã duyệt có showroom công khai **W** mở danh bạ **T** thấy đủ 30 hộ (có phân trang), mỗi thẻ có ảnh bìa, tên hộ, danh mục. (2) **G** lọc danh mục "Quạt giấy" **W** áp dụng **T** chỉ còn các hộ có danh mục đó |
| BR-16 | Artisan khai vị trí xưởng (chọn điểm trên bản đồ), giờ mở cửa theo từng ngày trong tuần và cờ "Nhận khách tham quan / trải nghiệm" | Artisan | Must | ĐB-3.B2, ĐB-4.3b; QĐ §7 | (1) **G** Artisan chọn một điểm trên bản đồ và lưu **W** mở trang Bản đồ **T** pin của hộ nằm đúng điểm đã chọn. (2) **G** khai Thứ Hai 08:00–17:00, Chủ nhật nghỉ **W** lưu **T** showroom và popup hiển thị đúng giờ đó. (3) **G** giờ đóng ≤ giờ mở **W** lưu **T** bị từ chối |
| BR-17 | Tùy biến showroom mức cơ bản: chọn tối đa 6 sản phẩm nổi bật, sắp xếp thứ tự bộ sưu tập | Artisan | Should | QĐ §5 [Đề xuất], §14 | **G** Artisan chọn 3 sản phẩm nổi bật và đổi thứ tự bộ sưu tập **W** Guest mở showroom **T** 3 sản phẩm đó nằm ở khối nổi bật, bộ sưu tập theo đúng thứ tự đã đặt; chọn sản phẩm thứ 7 thì bị từ chối |

### 8.4. Sản phẩm & danh mục — phụ trách: Phạm Vinh Trí

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-18 | Hệ thống có sẵn 6 danh mục của làng quạt: Quạt giấy · Quạt vải / lụa · Quạt nan tre · Quạt trang trí treo tường · Quạt biểu diễn (múa) · Quạt quà tặng in logo | Tất cả | Must | ĐB-3.B1; QĐ §1 | **G** hệ thống vừa khởi tạo **W** mở bộ lọc danh mục ở trang sản phẩm, danh bạ hộ, form yêu cầu báo giá **T** cả ba nơi đều liệt kê đúng 6 danh mục |
| BR-19 | Artisan thêm, sửa, ẩn sản phẩm: tên, danh mục, mô tả, chất liệu, kích thước, giá tham khảo, 1–10 ảnh, trạng thái (Nháp / Công khai / Ẩn) | Artisan | Must | ĐB-3.A2; QĐ §3 | (1) **G** Artisan đã duyệt **W** tạo sản phẩm có tên, danh mục, giá tham khảo > 0, ≥ 1 ảnh và đặt Công khai **T** sản phẩm xuất hiện ở danh sách công khai và showroom của hộ. (2) **G** không có ảnh **W** đặt Công khai **T** bị từ chối. (3) **G** sản phẩm đã có lô **W** xóa **T** bị từ chối, chỉ cho phép Ẩn |
| BR-20 | Khách xem danh mục sản phẩm theo Hộ gia đình hoặc theo Phân loại, có phân trang | Guest, Buyer | Must | ĐB-3.B1 | (1) **G** 300 sản phẩm công khai **W** mở danh sách **T** hiển thị 24 sản phẩm mỗi trang, mỗi thẻ gồm ảnh thumbnail, tên, giá tham khảo, tên hộ. (2) **G** chọn phân loại "Quạt vải / lụa" **W** lọc **T** chỉ còn sản phẩm thuộc phân loại đó. (3) **G** chọn một hộ **W** lọc **T** chỉ còn sản phẩm của hộ đó |
| BR-21 | Trang chi tiết sản phẩm: thư viện ảnh, mô tả, giá tham khảo, hộ làm (link showroom), lô gần đây (link trang QR). Không có chức năng mua | Guest, Buyer | Must | ĐB-3.A2; QĐ §3 [Chốt] | (1) **G** sản phẩm công khai có 5 ảnh và 2 lô **W** mở trang chi tiết **T** xem được cả 5 ảnh ở cỡ lớn, thấy nhãn "Giá tham khảo", link showroom và link tới 2 trang lô. (2) **G** bất kỳ trang nào **W** rà soát giao diện **T** không có nút "Thêm vào giỏ", "Mua ngay" hay "Thanh toán" |
| BR-22 | Tìm sản phẩm theo từ khóa; sắp xếp theo mới nhất / giá tham khảo | Guest, Buyer | Should | QĐ §12 | **G** có sản phẩm tên "Quạt lụa vẽ sen" **W** tìm "lụa sen" **T** sản phẩm đó nằm trong kết quả; đổi sắp xếp "giá tăng dần" thì thứ tự kết quả đúng theo giá |
| BR-23 | Admin thêm, sửa, ẩn danh mục | Admin | **Đã hủy (v1.3)** | QĐ §1 [Đề xuất] | **G** Admin thêm danh mục mới **W** Artisan tạo sản phẩm **T** chọn được danh mục mới; danh mục đã có sản phẩm thì chỉ ẩn được, không xóa được |

### 8.5. Lô sản phẩm, nhật ký sản xuất & QR — phụ trách: Phạm Vinh Trí

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-24 | Artisan tạo lô cho một sản phẩm: số lượng, ngày bắt đầu; hệ thống tự cấp mã lô | Artisan | Must | ĐB-4.1a; QĐ §6 [Chốt] | (1) **G** sản phẩm của chính Artisan **W** tạo lô với số lượng 200 **T** lô được tạo ở trạng thái Đang sản xuất, có mã lô duy nhất, gắn với đúng 1 sản phẩm. (2) **G** số lượng ≤ 0 **W** tạo lô **T** bị từ chối. (3) **G** một sản phẩm **W** tạo lô thứ hai **T** thành công, sản phẩm có 2 lô độc lập |
| BR-25 | Artisan ghi các mốc nhật ký của lô: công đoạn, ngày, mô tả, ít nhất 1 ảnh minh chứng | Artisan | Must | ĐB-3.A2, ĐB-4.1a; QĐ §6 | (1) **G** lô Đang sản xuất **W** thêm mốc có công đoạn, ngày, mô tả, 2 ảnh **T** mốc xuất hiện trên dòng thời gian của lô theo đúng thứ tự ngày. (2) **G** mốc không có ảnh **W** lưu **T** bị từ chối với thông báo cần ít nhất 1 ảnh. (3) **G** ngày ở tương lai **W** lưu **T** bị từ chối |
| BR-26 | Hệ thống gợi ý 9 công đoạn mẫu của nghề quạt (Chọn tre / nứa → Chẻ & vót nan → Phơi / sấy nan → Khoan lỗ, xâu chốt, ghép khung → Bồi giấy / vải → Vẽ / in hoa văn → Hoàn thiện → Kiểm phẩm → Thành phẩm); Artisan được thêm, bớt, đổi tên công đoạn | Artisan | Must | ĐB-3.A2; QĐ §1 | (1) **G** Artisan mở form thêm mốc **W** chọn công đoạn **T** thấy đủ 9 công đoạn mẫu theo đúng thứ tự. (2) **G** hộ chỉ làm một công đoạn **W** nhập tên công đoạn riêng "Nhuộm nan" **T** mốc được lưu với tên đó và hiển thị trên trang QR |
| BR-27 | Hệ thống tự sinh một mã QR cho mỗi lô ngay khi tạo lô; Artisan xem và tải ảnh QR để in | Artisan | Must | ĐB-4.1b; QĐ §6 [Chốt] | (1) **G** vừa tạo lô **W** mở trang quản lý lô **T** thấy QR mà không cần thao tác thêm. (2) **G** ảnh QR tải về **W** quét bằng camera điện thoại **T** mở đúng URL công khai của lô đó. (3) **G** 2 lô khác nhau của cùng sản phẩm **W** so sánh **T** 2 QR dẫn tới 2 URL khác nhau; QR của một lô không đổi sau khi sửa lô |
| BR-28 | Trang QR công khai (landing page) của lô gồm: (a) tóm tắt showroom của hộ (ảnh, câu chuyện, chứng nhận, link showroom); (b) thông tin sản phẩm, lô và toàn bộ dòng thời gian từ mốc đầu tiên | Guest | Must | ĐB-4.1b; QĐ §6 [Chốt] | (1) **G** lô có 9 mốc **W** Guest chưa đăng nhập mở URL của lô trên điện thoại **T** thấy phần (a) và phần (b) với đủ 9 mốc, sắp từ mốc sớm nhất, mỗi mốc có công đoạn, ngày, mô tả, ảnh. (2) **G** mạng 4G **W** mở trang **T** nội dung chính hiển thị trong ≤ 3 giây. (3) **G** lô chưa có mốc nào **W** mở trang **T** vẫn hiển thị phần (a) và ghi "Lô đang được chuẩn bị" |
| BR-29 | Artisan đánh dấu lô Hoàn thành; sau đó nhật ký bị khóa hoàn toàn (v1.3: bỏ ghi chú đính chính) | Artisan | Should | QĐ §6 [Đề xuất] | (1) **G** lô có ≥ 1 mốc **W** đánh dấu Hoàn thành **T** trang QR hiện nhãn "Hoàn thành" và ngày hoàn thành. (2) **G** lô Hoàn thành **W** Artisan sửa hoặc xóa một mốc **T** bị từ chối. |
| BR-30 | Showroom và trang chi tiết sản phẩm hiển thị các lô gần đây, có link tới trang QR | Guest, Buyer | Should | QĐ §5 [Chốt] | **G** hộ có 7 lô **W** mở showroom **T** thấy 5 lô mới nhất, mỗi lô có tên sản phẩm, mã lô, trạng thái và link mở đúng trang QR |
| BR-31 | Lưu nháp nhật ký trên thiết bị khi mạng ở xưởng yếu, gửi lại khi có mạng | Artisan | **Đã hủy (v1.3)** | QĐ §0 (IndexedDB – Could) | **G** đang soạn mốc và mất mạng **W** mở lại form sau khi có mạng **T** nội dung chữ đã nhập còn nguyên và gửi được |

### 8.6. Sàn yêu cầu & báo giá kín — phụ trách: Bùi Công Huy

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-32 | Buyer soạn yêu cầu báo giá ở trạng thái nháp: tiêu đề, danh mục, sản phẩm mẫu tham chiếu (tùy chọn), số lượng, mô tả tùy chỉnh, tệp đính kèm (tối đa 5), ngân sách dự kiến (tùy chọn), hạn giao hàng, hạn chót nhận báo giá | Buyer | Must | ĐB-3.B3, ĐB-4.2a; QĐ §4 | (1) **G** Buyer đã đăng nhập **W** lưu nháp khi mới nhập tiêu đề **T** nháp được lưu ở trạng thái Draft, chỉ Buyer đó nhìn thấy. (2) **G** nháp của Buyer A **W** Buyer B hoặc Guest mở sàn **T** không thấy nháp đó. (3) **G** nháp **W** Buyer xóa **T** nháp biến mất hoàn toàn |
| BR-33 | Tạo nhanh yêu cầu từ một sản phẩm qua nút "Yêu cầu báo giá theo mẫu này" | Buyer | Should | QĐ §3 [Đề xuất] | **G** Buyer đang xem sản phẩm X thuộc danh mục Y **W** bấm nút **T** form yêu cầu mở với sản phẩm mẫu = X, danh mục = Y điền sẵn; Guest bấm nút thì được dẫn tới đăng nhập |
| BR-34 | Buyer đăng yêu cầu lên sàn (Draft → Sent) | Buyer | Must | ĐB-3.B3, ĐB-4.2a; QĐ §4 [Chốt] | (1) **G** nháp đạt điều kiện BRULE-19 **W** bấm Đăng **T** yêu cầu chuyển Sent và xuất hiện trên sàn trong ≤ 1 phút. (2) **G** hạn nhận báo giá ở quá khứ, hoặc hạn giao trước hạn nhận báo giá **W** bấm Đăng **T** bị từ chối, yêu cầu vẫn là Draft, chỉ rõ trường lỗi |
| BR-35 | Hệ thống gửi yêu cầu tới các hộ phù hợp: Artisan đã duyệt có danh mục hoặc công đoạn chuyên môn trùng với yêu cầu được thông báo và thấy yêu cầu được đánh dấu "Phù hợp với xưởng của bạn", xếp ưu tiên | Artisan | Must | ĐB-3.B3; QĐ §4 [Đề xuất] | (1) **G** yêu cầu danh mục "Quạt quà tặng in logo"; hộ A có danh mục đó, hộ B không **W** yêu cầu được đăng **T** A nhận 1 thông báo trong ≤ 1 phút, B không nhận. (2) **G** hộ A mở sàn **W** xem danh sách **T** yêu cầu phù hợp có nhãn và nằm trước các yêu cầu không phù hợp. (3) **G** hộ B **W** mở sàn **T** vẫn thấy và vẫn gửi báo giá được cho yêu cầu đó |
| BR-36 | Sàn yêu cầu công khai: danh sách và trang chi tiết yêu cầu, chỉ hiển thị phần mô tả công khai và **số lượng** báo giá; Guest chỉ xem danh sách rút gọn (BRULE-57) | Guest, Buyer, Artisan, Admin | Must | QĐ §2, §4 [Chốt] | (1) **G** yêu cầu có 3 báo giá đang hiệu lực **W** một Buyer khác đã đăng nhập mở trang chi tiết **T** thấy tiêu đề, danh mục, số lượng, mô tả, hạn giao, hạn nhận báo giá, trạng thái và "3 báo giá"; không thấy giá, tên hộ đã báo giá, tệp đính kèm, ngân sách. (2) **G** sàn có yêu cầu ở nhiều trạng thái **W** lọc "Đang nhận báo giá" **T** chỉ còn yêu cầu Sent / Bidding chưa quá hạn. (3) **G** yêu cầu Draft hoặc bị Admin hủy **W** mở sàn **T** không xuất hiện. (4) **G** người dùng chưa đăng nhập **W** mở sàn **T** thấy danh sách với tiêu đề, danh mục, số lượng, hạn nhận báo giá, trạng thái; bấm xem chi tiết thì được dẫn tới đăng nhập |
| BR-37 | Artisan gửi một báo giá kín cho yêu cầu: đơn giá, số lượng nhận (được nhận một phần), ngày hoàn thành, ghi chú, ảnh mẫu (tối đa 5) | Artisan | Must | ĐB-3.A3, ĐB-4.2a; QĐ §4 [Chốt] | (1) **G** yêu cầu 5.000 chiếc đang nhận báo giá **W** Artisan đã duyệt gửi báo giá đơn giá 12.000 đ, nhận 3.000 chiếc **T** báo giá được ghi nhận là phiên bản 1, số báo giá trên sàn tăng 1, Buyer nhận thông báo. (2) **G** Artisan đã có báo giá đang hiệu lực cho yêu cầu này **W** gửi báo giá thứ hai **T** bị từ chối, được hướng dẫn sửa báo giá hiện có. (3) **G** số lượng nhận > số lượng yêu cầu hoặc đơn giá ≤ 0 **W** gửi **T** bị từ chối. (4) **G** yêu cầu đã quá hạn nhận báo giá hoặc đã chốt **W** gửi **T** bị từ chối với lý do tương ứng |
| BR-38 | Artisan sửa (tạo phiên bản mới) hoặc rút báo giá trước khi Buyer chốt; hệ thống lưu lịch sử mọi phiên bản | Artisan | Must | QĐ §4 [Chốt] | (1) **G** báo giá phiên bản 1 **W** Artisan đổi đơn giá và lưu **T** phiên bản 2 trở thành phiên bản hiệu lực, phiên bản 1 còn nguyên trong lịch sử, Buyer nhận thông báo. (2) **G** báo giá đang hiệu lực **W** Artisan rút **T** báo giá thành Withdrawn, số báo giá trên sàn giảm 1. (3) **G** yêu cầu đã chốt **W** Artisan sửa hoặc rút **T** bị từ chối với thông báo "Yêu cầu đã chốt" |
| BR-39 | Buyer xem và so sánh mọi báo giá của yêu cầu mình: hộ, đơn giá, số lượng nhận, thành tiền, ngày hoàn thành, số phiên bản, link showroom; xem được lịch sử phiên bản | Buyer | Must | ĐB-4.2a; QĐ §4 | (1) **G** yêu cầu có 4 báo giá đang hiệu lực **W** Buyer chủ yêu cầu mở trang quản lý **T** thấy bảng 4 dòng với đủ 7 cột nêu trên và sắp xếp được theo đơn giá, ngày hoàn thành. (2) **G** Buyer khác, Guest hoặc Artisan không phải chủ báo giá **W** cố mở nội dung báo giá **T** bị từ chối. (3) **G** báo giá có ngày hoàn thành sau hạn giao **W** hiển thị **T** có nhãn cảnh báo "Trễ hạn giao" |
| BR-40 | Buyer sửa yêu cầu khi chưa có báo giá; hủy yêu cầu trước khi chốt | Buyer | Must | QĐ §4 (ngoại lệ Cancelled) | (1) **G** yêu cầu Sent, 0 báo giá **W** Buyer sửa số lượng **T** thay đổi được lưu và hiển thị trên sàn. (2) **G** yêu cầu Bidding **W** Buyer sửa nội dung **T** bị từ chối, được gợi ý hủy và đăng lại. (3) **G** yêu cầu Sent hoặc Bidding **W** Buyer hủy **T** trạng thái thành Cancelled, mọi Artisan đã báo giá nhận thông báo, không gửi được báo giá mới. (4) **G** yêu cầu đã Accepted **W** Buyer hủy **T** bị từ chối |
| BR-41 | Hệ thống tự chuyển yêu cầu sang Expired khi: (a) đến hạn nhận báo giá mà không có báo giá hiệu lực; (b) Buyer không chốt trong 7 ngày sau hạn nhận báo giá | Hệ thống | Must | QĐ §4 (ngoại lệ Expired) | (1) **G** yêu cầu Sent / Bidding không có báo giá hiệu lực **W** qua hạn nhận báo giá tối đa 15 phút **T** trạng thái là Expired, Buyer nhận thông báo. (2) **G** yêu cầu Bidding có báo giá, đã qua hạn 7 ngày mà chưa chốt **W** tới lần kiểm tra kế tiếp **T** trạng thái là Expired, Buyer và các Artisan đã báo giá nhận thông báo. (3) **G** yêu cầu Expired **W** Buyer chốt hoặc Artisan gửi báo giá **T** bị từ chối |
| BR-42 | Trang "Yêu cầu của tôi" (Buyer) và "Báo giá của tôi" (Artisan), lọc theo trạng thái | Buyer, Artisan | Must | ĐB-3.A3, ĐB-3.B3 | (1) **G** Buyer có 3 yêu cầu ở 3 trạng thái khác nhau **W** mở "Yêu cầu của tôi" **T** thấy đủ 3 yêu cầu với trạng thái và số báo giá, lọc được theo trạng thái. (2) **G** Artisan đã báo giá cho 2 yêu cầu **W** mở "Báo giá của tôi" **T** thấy 2 dòng với trạng thái báo giá (Submitted / Withdrawn / Accepted / Rejected / Void) và trạng thái yêu cầu |
| BR-43 | Admin ẩn / hủy yêu cầu vi phạm trên sàn, bắt buộc ghi lý do | Admin | Should | QĐ §4 [Chốt] (ngoại lệ) | (1) **G** yêu cầu Sent hoặc Bidding **W** Admin hủy với lý do ≥ 10 ký tự **T** yêu cầu thành Cancelled, biến mất khỏi sàn, Buyer và các Artisan đã báo giá nhận thông báo kèm lý do, audit log có 1 bản ghi. (2) **G** lý do trống **W** Admin hủy **T** thao tác không được thực hiện. (3) **G** yêu cầu đã Accepted trở đi **W** Admin hủy **T** bị từ chối (AS-11) |
| BR-44 | Lưu nháp yêu cầu báo giá trên thiết bị khi mất mạng | Buyer | **Đã hủy (v1.3)** | QĐ §0 (IndexedDB – Could) | **G** Buyer đang soạn yêu cầu và mất mạng **W** mở lại form khi có mạng **T** nội dung chữ đã nhập còn nguyên |

### 8.7. Bàn bạc — phụ trách: Bùi Công Huy

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-45 | Mỗi báo giá có một kênh trao đổi riêng giữa Buyer chủ yêu cầu và Artisan chủ báo giá, dạng tin nhắn không realtime (chữ ≤ 2.000 ký tự, tối đa 3 ảnh mỗi tin) | Buyer, Artisan | Must | QĐ §4 [Chốt] | (1) **G** báo giá đang hiệu lực **W** Buyer gửi một tin nhắn **T** Artisan thấy tin đó khi mở kênh và nhận 1 thông báo; tin hiển thị theo thứ tự thời gian kèm người gửi, thời điểm. (2) **G** Artisan C cũng báo giá cho yêu cầu đó **W** C mở sàn và trang báo giá của mình **T** không thấy kênh của Artisan khác. (3) **G** báo giá ở trạng thái Rejected, Withdrawn hoặc Void **W** một bên gửi tin **T** bị từ chối, kênh chỉ còn đọc (BRULE-26) |
| BR-46 | Chỉ báo số tin chưa đọc theo từng kênh | Buyer, Artisan | **Đã hủy (v1.3)** | QĐ §10 | **G** có 2 tin mới chưa mở **W** người nhận mở danh sách báo giá **T** kênh đó hiện số 2; sau khi mở kênh, số về 0 |

### 8.8. Chốt – Sản xuất – Giao nhận – Điều phối — phụ trách: Bùi Công Huy

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-47 | Buyer chốt một hoặc nhiều báo giá sao cho tổng số lượng nhận ≥ số lượng yêu cầu; đơn lớn được chia cho nhiều hộ | Buyer | Must | ĐB-2, ĐB-4.2a; QĐ §4 [Đề xuất] | (1) **G** yêu cầu 5.000 chiếc; báo giá A nhận 3.000, B nhận 2.000, C nhận 1.000 **W** Buyer chọn A + B và bấm Chốt **T** yêu cầu thành Accepted; A, B thành Accepted; C thành Rejected; sinh 2 phần việc (3.000 và 2.000); cả ba hộ nhận thông báo kết quả. (2) **G** cùng dữ liệu **W** Buyer chỉ chọn A (3.000 < 5.000) **T** không chốt được, thông báo còn thiếu 2.000 chiếc. (3) **G** báo giá đã Withdrawn **W** Buyer chọn **T** không chọn được |
| BR-48 | Khóa bản ghi và xử lý thao tác đồng thời khi chốt: chỉ một thao tác thành công; phiên bản được chốt là phiên bản Buyer nhìn thấy lúc bấm chọn | Buyer, Artisan | Must | ĐB-4.2b; QĐ §4 [Chốt] | (1) **G** Buyer đang xem báo giá A phiên bản 1; Artisan A lưu phiên bản 2 trước khi Buyer bấm **W** Buyer bấm Chốt **T** thao tác chốt thất bại toàn bộ, không báo giá nào đổi trạng thái, Buyer được báo "Báo giá đã thay đổi" và thấy phiên bản 2. (2) **G** Buyer chốt và Artisan A sửa giá gửi cùng lúc **W** hệ thống xử lý **T** đúng 1 trong 2 thao tác thành công; nếu chốt thành công thì phiên bản được chốt là phiên bản Buyer đã thấy và yêu cầu sửa bị từ chối. (3) **G** Buyer bấm Chốt 2 lần liên tiếp hoặc từ 2 thiết bị **W** hệ thống xử lý **T** chỉ sinh 1 bộ phần việc, lần sau nhận thông báo "Yêu cầu đã chốt". (4) **G** yêu cầu vừa chốt **W** Artisan D gửi báo giá mới **T** bị từ chối. (5) **G** 20 lần lặp kịch bản (2) **W** kiểm tra dữ liệu **T** 0 lần có trạng thái không nhất quán |
| BR-49 | Mỗi báo giá được chọn sinh một phần việc; Artisan được chọn cập nhật tiến độ phần việc của mình (ghi chú, phần trăm hoàn thành) | Artisan, Buyer | Must | ĐB-4.2a; QĐ §4 | (1) **G** phần việc ở trạng thái Awarded **W** Artisan bấm "Bắt đầu sản xuất" **T** phần việc thành In Production; nếu là phần việc đầu tiên của yêu cầu thì yêu cầu thành In Production; Buyer nhận thông báo. (2) **G** phần việc In Production **W** Artisan cập nhật tiến độ 60% kèm ghi chú **T** Buyer thấy 60% và ghi chú trên trang yêu cầu. (3) **G** Artisan không được chọn **W** cố cập nhật phần việc **T** bị từ chối |
| BR-50 | Artisan gắn lô sản xuất (có QR) của mình vào phần việc để Buyer truy xuất nguồn gốc | Artisan, Buyer | Must | QĐ §4 (bước 6); ĐB-4.1b | (1) **G** phần việc In Production; Artisan có lô L **W** gắn L vào phần việc **T** Buyer thấy lô L kèm link trang QR trên trang yêu cầu. (2) **G** lô của hộ khác **W** gắn **T** bị từ chối. (3) **G** phần việc chưa gắn lô nào **W** Artisan báo bàn giao **T** bị từ chối, yêu cầu gắn ít nhất 1 lô |
| BR-51 | Artisan báo đã bàn giao phần việc; Buyer xác nhận đã nhận từng phần việc; khi mọi phần việc đã nhận thì cả yêu cầu thành Delivered | Artisan, Buyer | Must | ĐB-4.2a; QĐ §4 (bước 7) | (1) **G** phần việc In Production đã gắn lô **W** Artisan báo bàn giao **T** phần việc thành Handed Over, Buyer nhận thông báo. (2) **G** yêu cầu có 2 phần việc, phần 1 Handed Over **W** Buyer xác nhận đã nhận phần 1 **T** phần 1 thành Delivered, yêu cầu vẫn In Production. (3) **G** phần 2 Handed Over **W** Buyer xác nhận phần 2 **T** yêu cầu thành Delivered, mọi bản ghi của yêu cầu thành chỉ đọc. (4) **G** phần việc chưa Handed Over **W** Buyer xác nhận **T** bị từ chối |
| BR-52 | Trang yêu cầu hiển thị lịch sử chuyển trạng thái (từ → đến, ai, lúc nào, lý do) cho Buyer chủ, Artisan liên quan, Admin | Buyer, Artisan, Admin | Should | ĐB-4.2a | **G** yêu cầu đã đi qua Draft → Sent → Bidding → Accepted **W** Buyer mở lịch sử **T** thấy đủ 3 lần chuyển theo thứ tự, mỗi dòng có tác nhân và thời điểm |
| BR-53 | Bảng điều phối đơn cho BQL: Admin theo dõi (chỉ đọc) mọi yêu cầu, số báo giá, và sau khi chốt là cách chia đơn cho các hộ cùng tiến độ từng phần việc | Admin | Must | ĐB-2 ("giúp BQL phân bổ đơn hàng lớn"); QĐ §2 | (1) **G** yêu cầu đã chốt chia cho 2 hộ **W** Admin mở bảng điều phối **T** thấy yêu cầu, 2 hộ, số lượng từng hộ, trạng thái và tiến độ từng phần việc. (2) **G** yêu cầu đang Bidding **W** Admin mở **T** chỉ thấy số lượng báo giá, không thấy giá hay tên hộ. (3) **G** bảng điều phối **W** rà soát giao diện và thử gọi trực tiếp **T** không có thao tác nào cho phép Admin chọn, đổi hay phân bổ hộ |

### 8.9. Bản đồ làng nghề — phụ trách: Nguyễn Đình Thắng

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-54 | Bản đồ tương tác (kéo, phóng to / thu nhỏ) hiển thị pin tại tọa độ của từng xưởng đã duyệt | Guest, Buyer | Must | ĐB-3.B2, ĐB-4.3a, ĐB-4.3b; QĐ §7 | (1) **G** 30 xưởng đã duyệt có tọa độ **W** mở trang Bản đồ **T** bản đồ căn giữa làng Chàng Sơn và có đủ 30 pin đúng vị trí. (2) **G** xưởng chưa duyệt, bị khóa hoặc chưa có tọa độ **W** mở bản đồ **T** không có pin của xưởng đó. (3) **G** điện thoại bề rộng 360 px **W** dùng bản đồ **T** kéo, phóng to bằng cử chỉ chạm được |
| BR-55 | Bấm vào pin mở popup thông tin vắn tắt: ảnh đại diện, tên hộ, giờ mở cửa hôm nay, trạng thái mở cửa, cờ trải nghiệm, số điện thoại, link showroom | Guest, Buyer | Must | ĐB-4.3b; QĐ §7 | (1) **G** bản đồ đang mở **W** bấm một pin **T** popup hiện đủ 7 thông tin trên. (2) **G** popup đang mở **W** bấm link showroom **T** mở đúng showroom của hộ đó |
| BR-56 | Trạng thái "Đang mở cửa" tính theo giờ hiện tại; bộ lọc: đang mở cửa · có trải nghiệm · danh mục | Guest, Buyer | Must | ĐB-3.B2; QĐ §7 | (1) **G** xưởng khai Thứ Hai 08:00–17:00 **W** xem lúc 10:00 Thứ Hai (giờ Việt Nam) **T** hiện "Đang mở cửa"; xem lúc 18:00 thì hiện "Đã đóng cửa". (2) **G** 30 pin, 12 xưởng đang mở **W** bật lọc "Đang mở cửa" **T** còn đúng 12 pin. (3) **G** bật thêm lọc "Có trải nghiệm" **W** áp dụng **T** chỉ còn xưởng thỏa cả hai điều kiện |

### 8.10. Tin tức cộng đồng — phụ trách: Nguyễn Đình Thắng

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-57 | Admin thêm, sửa, xóa tin; mỗi tin thuộc một loại: Giá nguyên vật liệu · Lịch cúp điện · Chính sách hỗ trợ · Sự kiện | Admin | Must | ĐB-3.C2; QĐ §8 | (1) **G** Admin **W** đăng tin loại "Lịch cúp điện" có tiêu đề và nội dung **T** tin xuất hiện trên trang tin tức trong ≤ 1 phút, có nhãn loại và ngày đăng. (2) **G** Admin xóa tin **W** Guest mở danh sách và URL cũ của tin **T** tin không còn trong danh sách, URL báo không tìm thấy. (3) **G** Buyer hoặc Artisan **W** cố tạo / sửa tin **T** bị từ chối |
| BR-58 | Trang tin tức: danh sách (mới nhất trước), lọc theo loại, trang chi tiết | Guest, Buyer, Artisan | Must | ĐB-3.C2; QĐ §8 | **G** có 12 tin thuộc 4 loại **W** Guest lọc "Giá nguyên vật liệu" **T** chỉ còn tin loại đó, xếp mới nhất trước; bấm một tin thì mở trang chi tiết đầy đủ nội dung và ảnh |
| BR-59 | Admin ghim tin; tin ghim nằm trên đầu danh sách (tối đa 3 tin ghim) | Admin | Should | QĐ §8 | **G** có 1 tin cũ được ghim **W** mở trang tin tức **T** tin ghim nằm trên mọi tin không ghim và có nhãn "Ghim"; ghim tin thứ 4 thì bị từ chối |
| BR-60 | Tin có chế độ hiển thị: Công khai hoặc Chỉ Artisan | Admin, Artisan | **Đã hủy (v1.3)** | QĐ §8 [Đề xuất] | **G** tin đặt "Chỉ Artisan" **W** Guest, Buyer, Artisan chờ duyệt mở trang tin tức và URL của tin **T** không thấy tin; Artisan đã duyệt và Admin thì thấy |

### 8.11. Thông báo — phụ trách: Nguyễn Đình Thắng

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-61 | Thông báo trong ứng dụng (in-app) cho các sự kiện ở BRULE-56; có biểu tượng đếm số thông báo chưa đọc; bấm vào thông báo mở đúng trang liên quan | Buyer, Artisan, Admin | Must | ĐB-3.B3 ("hệ thống gửi yêu cầu đến các hộ"); QĐ §10 | (1) **G** từng sự kiện trong bảng BRULE-56 xảy ra **W** người nhận tải lại hoặc chuyển trang **T** thấy thông báo tương ứng trong ≤ 60 giây, số chưa đọc tăng đúng 1. (2) **G** thông báo "Báo giá được chọn" **W** Artisan bấm **T** mở đúng trang phần việc. (3) **G** người không liên quan tới sự kiện **W** kiểm tra **T** không nhận thông báo |
| BR-62 | Đánh dấu đã đọc từng thông báo / tất cả | Buyer, Artisan, Admin | Should | QĐ §10 | **G** có 5 thông báo chưa đọc **W** bấm "Đánh dấu tất cả đã đọc" **T** số chưa đọc về 0 |
| BR-63 | Gửi email cho các sự kiện quan trọng (báo giá được chọn, tài khoản được duyệt) | Buyer, Artisan | **Đã hủy (v1.3)** | QĐ §10, §14 | **G** tính năng email bật **W** tài khoản Artisan được duyệt **T** email được gửi tới địa chỉ đăng ký trong ≤ 5 phút |

### 8.12. Hình ảnh & giao diện — phụ trách: Phạm Vinh Trí

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-64 | Tải nhiều ảnh trong một lần: định dạng JPG / PNG / WebP, tối đa 10 MB mỗi ảnh và 10 ảnh mỗi lần; xem trước, xóa, sắp thứ tự trước khi lưu | Artisan, Buyer, Admin | Must | ĐB-4.4b; QĐ §9 | (1) **G** chọn 10 ảnh hợp lệ **W** tải lên **T** cả 10 ảnh được lưu, có chỉ báo tiến trình, xong trong ≤ 30 giây. (2) **G** một ảnh 12 MB hoặc tệp `.gif` lẫn trong 5 ảnh **W** tải lên **T** tệp sai bị từ chối kèm lý do, 4 ảnh hợp lệ vẫn được nhận. (3) **G** chọn 11 ảnh **W** tải lên **T** bị từ chối với thông báo tối đa 10 ảnh mỗi lần |
| BR-65 | Hệ thống tự tạo 3 kích thước cho mỗi ảnh (thumbnail ~300 px, medium ~800 px, large ~1.600 px) ở định dạng WebP; trang danh sách chỉ tải thumbnail và tải dần khi cuộn (lazy-load) | Hệ thống | Must | ĐB-4.4b; QĐ §9 | (1) **G** tải lên 1 ảnh JPG 8 MB, 4.000 px **W** xử lý xong **T** tồn tại 3 phiên bản WebP với cạnh dài lần lượt ~300, ~800, ~1.600 px. (2) **G** danh sách 24 sản phẩm **W** tải trang **T** mọi ảnh trên danh sách là bản thumbnail, trung bình ≤ 40 KB; ảnh ngoài màn hình chỉ tải khi cuộn tới. (3) **G** trang chi tiết **W** mở ảnh lớn **T** dùng bản medium / large, không dùng ảnh gốc |
| BR-66 | Giao diện đẹp, thống nhất, lấy hình ảnh làm trung tâm (image-centric) | Tất cả | Must | ĐB-4.4a | (1) **G** trang danh sách sản phẩm, danh bạ hộ **W** xem **T** nội dung trình bày dạng lưới thẻ, ảnh chiếm ≥ 60% diện tích mỗi thẻ. (2) **G** showroom và trang QR **W** mở **T** có ảnh bìa lớn ở đầu trang; mọi mốc nhật ký hiển thị ảnh minh chứng. (3) **G** toàn bộ trang **W** rà soát theo design system của nhóm **T** dùng chung một bộ màu, kiểu chữ, kiểu thẻ, kiểu nút; ảnh giữ đúng tỉ lệ, không méo |

### 8.13. Quản trị & khác — phụ trách: Nguyễn Đình Thắng

| ID | Yêu cầu | Vai trò | MoSCoW | Nguồn | Tiêu chí chấp nhận |
|---|---|---|---|---|---|
| BR-67 | Ghi nhật ký kiểm toán (audit log) cho mọi thao tác của Admin: duyệt / từ chối hồ sơ, khóa / mở khóa, ẩn / hủy yêu cầu, xem chi tiết báo giá và kênh bàn bạc, thêm / sửa / xóa tin | Hệ thống | Must | QĐ §2 [Chốt] công bằng | (1) **G** Admin thực hiện lần lượt 6 nhóm thao tác trên **W** mở audit log **T** có đủ bản ghi tương ứng, mỗi bản ghi gồm: ai, thời điểm, loại thao tác, đối tượng, lý do (nếu có). (2) **G** Admin mở chi tiết báo giá của một yêu cầu đã đóng **W** kiểm tra log **T** có 1 bản ghi "xem báo giá" |
| BR-68 | Admin xem audit log, lọc theo thời gian và loại thao tác; không ai sửa hay xóa được log | Admin | Should | QĐ §2 [Chốt] | (1) **G** log có ≥ 20 bản ghi **W** lọc loại "Hủy yêu cầu" trong 7 ngày gần nhất **T** chỉ còn bản ghi thỏa điều kiện, xếp mới nhất trước. (2) **G** bất kỳ vai trò nào **W** tìm cách sửa / xóa bản ghi log **T** không có chức năng đó và mọi cố gắng truy cập trực tiếp đều bị từ chối |
| BR-69 | Bảng thống kê cho Admin: số hộ theo trạng thái, số sản phẩm, số lô, số yêu cầu theo trạng thái | Admin | **Đã hủy (v1.3)** | QĐ §14 | **G** dữ liệu demo **W** Admin mở trang thống kê **T** các con số khớp với số đếm trực tiếp trong dữ liệu |
| BR-70 | Giao diện tiếng Anh (chuyển đổi ngôn ngữ) | Tất cả | **Đã hủy (v1.3)** | QĐ §11, §14 | **G** người dùng chọn English **W** xem trang chủ, sản phẩm, trang QR **T** nhãn giao diện hiển thị bằng tiếng Anh; nội dung do người dùng nhập giữ nguyên |

---

## 9. Luật nghiệp vụ (Business Rules)

### 9.1. Tài khoản & duyệt Artisan

| ID | Luật | BR liên quan |
|---|---|---|
| BRULE-01 | Hệ thống có 4 vai trò: Guest, Buyer, Artisan, Admin. Một tài khoản có đúng một vai trò và không tự đổi được vai trò | BR-04 |
| BRULE-02 | Email là duy nhất trong toàn hệ thống. Mật khẩu ≥ 8 ký tự, có cả chữ và số | BR-02, BR-08 |
| BRULE-03 | Hồ sơ Artisan có 3 trạng thái: Chờ duyệt → Đã duyệt hoặc Từ chối; Từ chối → Chờ duyệt (khi nộp lại). Chỉ Admin thực hiện duyệt / từ chối | BR-09, BR-11 |
| BRULE-04 | Mọi thao tác từ chối hồ sơ, khóa tài khoản, hủy / ẩn yêu cầu bắt buộc có lý do ≥ 10 ký tự | BR-06, BR-09, BR-43 |
| BRULE-05 | Chỉ Artisan ở trạng thái Đã duyệt và không bị khóa mới được: công khai showroom, sản phẩm, lô; xuất hiện trên bản đồ; gửi báo giá | BR-10 |
| BRULE-06 | Số CCCD gồm 12 chữ số, duy nhất trong các hồ sơ Artisan đang Chờ duyệt / Đã duyệt. Chỉ Admin xem được CCCD; trên danh sách chỉ hiện 4 số cuối | BR-08, BR-12 |
| BRULE-07 | Khi tài khoản Artisan bị khóa: không đăng nhập được; showroom, sản phẩm, pin bị ẩn khỏi các trang công khai; các báo giá đang hiệu lực tự chuyển Withdrawn; trang QR của các lô vẫn xem được, kèm nhãn "Hộ đang tạm ngừng hoạt động" | BR-06 |

### 9.2. Showroom, sản phẩm, bán lẻ

| ID | Luật | BR liên quan |
|---|---|---|
| BRULE-08 | Mỗi Artisan có đúng một showroom. Đường dẫn showroom sinh từ tên hộ, duy nhất, và không thay đổi kể từ lần công khai đầu tiên | BR-14 |
| BRULE-09 | Showroom chỉ được công khai khi có tối thiểu: tên hộ, ảnh bìa, câu chuyện làm nghề, địa chỉ và tọa độ xưởng | BR-13, BR-16 |
| BRULE-10 | **Không bán lẻ**: hệ thống không có giỏ hàng, đặt mua lẻ, thanh toán. Giá trên sản phẩm là "giá tham khảo" (VND). Mọi giao dịch mua đều đi qua luồng yêu cầu báo giá | BR-21 |
| BRULE-11 | Sản phẩm thuộc đúng một hộ và một danh mục; cần ≥ 1 ảnh để Công khai; sản phẩm đã có lô thì không xóa được, chỉ Ẩn | BR-19 |
| BRULE-12 | Giờ mở cửa: mỗi ngày trong tuần có một khung giờ (giờ mở < giờ đóng) hoặc "Nghỉ". Xưởng "Đang mở cửa" khi giờ hiện tại theo giờ Việt Nam nằm trong khung giờ của ngày hiện tại | BR-16, BR-56 |

### 9.3. Lô & QR

| ID | Luật | BR liên quan |
|---|---|---|
| BRULE-13 | Một sản phẩm có nhiều lô; một lô thuộc đúng một sản phẩm; số lượng lô là số nguyên ≥ 1; mã lô do hệ thống cấp, duy nhất | BR-24 |
| BRULE-14 | Mỗi lô có đúng một QR, sinh ngay khi tạo lô. URL công khai của lô cố định suốt vòng đời lô. Mọi sản phẩm cùng lô dùng chung QR của lô | BR-27 |
| BRULE-15 | Mỗi mốc nhật ký gồm: công đoạn, ngày (không ở tương lai), mô tả, 1–10 ảnh minh chứng. Dòng thời gian sắp theo ngày tăng dần, mốc đầu tiên ở trên cùng | BR-25, BR-28 |
| BRULE-16 | Lô có 2 trạng thái: Đang sản xuất → Hoàn thành (cần ≥ 1 mốc). Sau khi Hoàn thành: không sửa, không xóa mốc | BR-29 |
| BRULE-17 | Lô chỉ xóa được khi chưa có mốc nào và chưa gắn vào phần việc nào | BR-24 |
| BRULE-18 | Trang QR của lô luôn truy cập được qua URL, kể cả khi sản phẩm bị Ẩn (ví dụ lô làm riêng cho đơn đặt hàng) | BR-28, BR-50 |

### 9.4. Yêu cầu, báo giá, bàn bạc, phần việc

| ID | Luật | BR liên quan |
|---|---|---|
| BRULE-19 | Điều kiện đăng yêu cầu: tiêu đề 10–150 ký tự; có danh mục; số lượng nguyên ≥ 1; mô tả ≥ 30 ký tự; hạn nhận báo giá cách thời điểm đăng từ 1 đến 30 ngày; hạn giao hàng sau hạn nhận báo giá ít nhất 1 ngày; ngân sách (nếu nhập) > 0; tối đa 5 tệp đính kèm | BR-32, BR-34 |
| BRULE-20 | Mỗi Artisan có tối đa một báo giá cho mỗi yêu cầu. Báo giá đã rút được gửi lại (thành phiên bản mới của chính báo giá đó) khi yêu cầu còn nhận báo giá mới | BR-37, BR-38 |
| BRULE-21 | Điều kiện báo giá: đơn giá > 0 (VND / chiếc); 1 ≤ số lượng nhận ≤ số lượng yêu cầu; ngày hoàn thành không ở quá khứ; ghi chú ≤ 1.000 ký tự; tối đa 5 ảnh mẫu. Ngày hoàn thành sau hạn giao hàng thì cảnh báo, không chặn | BR-37, BR-39 |
| BRULE-22 | Mỗi lần sửa báo giá tạo một phiên bản mới (số phiên bản tăng 1). Phiên bản cũ bất biến và được lưu lại. Chỉ phiên bản mới nhất có hiệu lực | BR-38 |
| BRULE-23 | Báo giá mới chỉ được nhận khi yêu cầu ở Sent / Bidding và chưa quá hạn nhận báo giá. Sau hạn: không nhận báo giá mới; báo giá đang có vẫn được sửa hoặc rút cho tới khi Buyer chốt | BR-37, BR-38 |
| BRULE-24 | Nội dung yêu cầu: sửa tự do ở Draft; sửa được ở Sent (chưa có báo giá); bị khóa từ khi có báo giá đầu tiên (Bidding) trở đi | BR-40 |
| BRULE-25 | Hết hạn (Expired): (a) đến hạn nhận báo giá mà số báo giá hiệu lực = 0; (b) có báo giá nhưng Buyer không chốt trong **N = 7 ngày** sau hạn nhận báo giá. Hệ thống kiểm tra định kỳ, trễ tối đa 15 phút | BR-41 |
| BRULE-26 | Kênh bàn bạc: mỗi báo giá một kênh; chỉ Buyer chủ yêu cầu và Artisan chủ báo giá được gửi tin. Kênh mở khi báo giá ở Submitted, hoặc Accepted cho tới khi phần việc Delivered. Kênh chỉ đọc khi báo giá Withdrawn / Rejected / Void hoặc phần việc đã Delivered | BR-45 |
| BRULE-27 | Điều kiện chốt: chọn ≥ 1 báo giá đang Submitted; tổng số lượng nhận của các báo giá được chọn ≥ số lượng yêu cầu. Số lượng giao cho mỗi hộ = số lượng nhận trong phiên bản báo giá được chốt | BR-47 |
| BRULE-28 | Mỗi báo giá Accepted sinh đúng một phần việc. Phần việc đi qua: Awarded → In Production → Handed Over → Delivered | BR-49, BR-51 |
| BRULE-29 | Lô gắn vào phần việc phải thuộc chính hộ thực hiện. Một phần việc gắn được nhiều lô. Phải có ≥ 1 lô trước khi báo bàn giao | BR-50 |
| BRULE-30 | Trạng thái yêu cầu được tổng hợp từ phần việc: thành In Production khi phần việc đầu tiên In Production; thành Delivered khi 100% phần việc Delivered | BR-49, BR-51 |
| BRULE-31 | Thanh toán, hợp đồng, vận chuyển diễn ra ngoài hệ thống. Hệ thống chỉ ghi nhận trạng thái và thông tin trao đổi | – |
| BRULE-32 | Từ trạng thái Accepted trở đi không có thao tác hủy trong hệ thống (bản 1.0). Tranh chấp xử lý ngoài hệ thống; Admin có quyền xem toàn bộ để hỗ trợ | BR-40, BR-43 |

### 9.5. State machine báo giá (Quotation State Machine)

Luồng gồm 3 đối tượng có trạng thái: **Yêu cầu** (Quote Request), **Báo giá** (Bid) và **Phần việc** (Allotment). Sáu trạng thái chính của Yêu cầu giữ nguyên theo đề bài §4.2; Cancelled và Expired là hai trạng thái ngoại lệ.

**(a) Trạng thái của Yêu cầu**

```mermaid
stateDiagram-v2
    state "Draft (Nháp)" as Draft
    state "Sent (Đã đăng lên sàn)" as Sent
    state "Bidding (Đang nhận báo giá)" as Bidding
    state "Accepted (Buyer đã chốt)" as Accepted
    state "In Production (Đang sản xuất)" as InProduction
    state "Delivered (Đã giao)" as Delivered
    state "Cancelled (Đã hủy)" as Cancelled
    state "Expired (Hết hạn)" as Expired

    [*] --> Draft: ST-01 Buyer tạo nháp
    Draft --> Sent: ST-02 Buyer đăng lên sàn
    Sent --> Bidding: ST-03 Có báo giá đầu tiên
    Sent --> Cancelled: ST-04 Buyer hủy / ST-06 Admin hủy
    Bidding --> Cancelled: ST-05 Buyer hủy / ST-06 Admin hủy
    Sent --> Expired: ST-07 Hết hạn, không có báo giá
    Bidding --> Expired: ST-07 hoặc ST-08 Quá 7 ngày không chốt
    Bidding --> Accepted: ST-09 Buyer chốt
    Accepted --> InProduction: ST-10 Phần việc đầu tiên bắt đầu
    InProduction --> Delivered: ST-11 Mọi phần việc đã nhận
    Delivered --> [*]
    Cancelled --> [*]
    Expired --> [*]
```

**(b) Trạng thái của Báo giá**

```mermaid
stateDiagram-v2
    state "Submitted (Đang hiệu lực)" as Submitted
    state "Withdrawn (Đã rút)" as Withdrawn
    state "Accepted (Được chọn)" as BidAccepted
    state "Rejected (Không được chọn)" as Rejected
    state "Void (Vô hiệu)" as Void

    [*] --> Submitted: ST-12 Artisan gửi báo giá
    Submitted --> Submitted: ST-13 Sửa, tạo phiên bản mới
    Submitted --> Withdrawn: ST-14 Artisan rút
    Withdrawn --> Submitted: ST-15 Gửi lại
    Submitted --> BidAccepted: ST-16 Được Buyer chọn
    Submitted --> Rejected: ST-17 Không được chọn khi chốt
    Submitted --> Void: ST-18 Yêu cầu bị hủy hoặc hết hạn
    BidAccepted --> [*]
    Rejected --> [*]
    Void --> [*]
    Withdrawn --> [*]
```

**(c) Trạng thái của Phần việc**

```mermaid
stateDiagram-v2
    state "Awarded (Đã giao việc)" as Awarded
    state "In Production (Đang sản xuất)" as AllotProd
    state "Handed Over (Hộ báo đã bàn giao)" as HandedOver
    state "Delivered (Buyer đã nhận)" as AllotDelivered

    [*] --> Awarded: ST-19 Sinh ra khi chốt
    Awarded --> AllotProd: ST-20 Artisan bắt đầu sản xuất
    AllotProd --> HandedOver: ST-21 Artisan báo bàn giao
    HandedOver --> AllotDelivered: ST-22 Buyer xác nhận đã nhận
    AllotDelivered --> [*]
```

**(d) Bảng chuyển trạng thái**

Mọi chuyển trạng thái không có trong bảng đều bị từ chối (BRULE-36).

| ID | Đối tượng | From | To | Actor | Điều kiện | Side-effect | Quy tắc khóa bản ghi |
|---|---|---|---|---|---|---|---|
| ST-01 | Yêu cầu | – | Draft | Buyer | Đã đăng nhập | Tạo nháp, chỉ chủ nhìn thấy | Chỉ chủ sở hữu sửa / xóa |
| ST-02 | Yêu cầu | Draft | Sent | Buyer chủ yêu cầu | Đạt BRULE-19 | Hiện trên sàn; thông báo tới hộ phù hợp (BR-35); ghi lịch sử | Từ đây không xóa được, chỉ hủy; nội dung còn sửa được khi chưa có báo giá |
| ST-03 | Yêu cầu | Sent | Bidding | Hệ thống (kích hoạt bởi ST-12 đầu tiên) | Yêu cầu chưa quá hạn | Thông báo Buyer; số báo giá = 1 | **Khóa nội dung yêu cầu** (BRULE-24). Hai báo giá đầu tiên đến cùng lúc: cả hai được nhận, chuyển trạng thái chỉ xảy ra một lần |
| ST-04 | Yêu cầu | Sent | Cancelled | Buyer chủ yêu cầu | – | Gỡ khỏi danh sách đang mở; ghi lịch sử | Trạng thái kết thúc; toàn bộ chỉ đọc |
| ST-05 | Yêu cầu | Bidding | Cancelled | Buyer chủ yêu cầu | Chưa chốt | Mọi báo giá Submitted → Void (ST-18); thông báo các Artisan đã báo giá; kênh bàn bạc chỉ đọc | Nguyên tử cùng ST-18. Nếu xảy ra đồng thời với ST-12 / ST-13: chỉ một thao tác thành công |
| ST-06 | Yêu cầu | Sent, Bidding | Cancelled | Admin | Lý do ≥ 10 ký tự | Như ST-05; thêm: ẩn khỏi sàn, thông báo Buyer kèm lý do, ghi audit log | Như ST-05. Không áp dụng từ Accepted trở đi |
| ST-07 | Yêu cầu | Sent, Bidding | Expired | Hệ thống | Đã qua hạn nhận báo giá và số báo giá Submitted = 0 | Thông báo Buyer; ghi lịch sử | Trạng thái kết thúc; chỉ đọc. Kiểm tra lại điều kiện ngay tại thời điểm chuyển |
| ST-08 | Yêu cầu | Bidding | Expired | Hệ thống | Đã qua hạn nhận báo giá 7 ngày, chưa chốt | Báo giá Submitted → Void; thông báo Buyer và các Artisan đã báo giá | Nếu đồng thời với ST-09: chỉ một thao tác thành công |
| ST-09 | Yêu cầu | Bidding | Accepted | Buyer chủ yêu cầu | Đạt BRULE-27; mọi báo giá được chọn đang Submitted và đúng phiên bản Buyer đã thấy (BRULE-34) | ST-16 cho báo giá được chọn; ST-17 cho báo giá Submitted còn lại; ST-19 tạo phần việc; thông báo mọi Artisan đã báo giá; mở thông tin liên hệ Buyer cho hộ được chọn | **Nguyên tử, tất cả hoặc không** (BRULE-33). Sau đó: sàn đóng với yêu cầu này, không nhận báo giá mới, báo giá được chọn bất biến |
| ST-10 | Yêu cầu | Accepted | In Production | Hệ thống (kích hoạt bởi ST-20 đầu tiên) | Có ≥ 1 phần việc In Production | Thông báo Buyer; ghi lịch sử | Chỉ chuyển một lần dù nhiều hộ bắt đầu cùng lúc |
| ST-11 | Yêu cầu | In Production | Delivered | Hệ thống (kích hoạt bởi ST-22 cuối cùng) | 100% phần việc Delivered | Thông báo Buyer và các Artisan; ghi lịch sử | Trạng thái kết thúc; toàn bộ yêu cầu, báo giá, phần việc, kênh bàn bạc chỉ đọc |
| ST-12 | Báo giá | – | Submitted | Artisan đã duyệt | Yêu cầu Sent / Bidding, chưa quá hạn; Artisan chưa có báo giá cho yêu cầu này; đạt BRULE-21 | Phiên bản 1; số báo giá +1; thông báo Buyer; mở kênh bàn bạc; có thể kích hoạt ST-03 | Một Artisan gửi trùng (bấm 2 lần): chỉ tạo 1 báo giá |
| ST-13 | Báo giá | Submitted | Submitted (phiên bản mới) | Artisan chủ báo giá | Yêu cầu đang Bidding; đạt BRULE-21 | Phiên bản +1; thông báo Buyer | Phiên bản cũ bất biến. Nếu đồng thời với ST-09: chỉ một thao tác thành công |
| ST-14 | Báo giá | Submitted | Withdrawn | Artisan chủ báo giá | Yêu cầu đang Bidding | Số báo giá −1; thông báo Buyer; kênh chỉ đọc | Nếu đồng thời với ST-09: chỉ một thao tác thành công |
| ST-15 | Báo giá | Withdrawn | Submitted | Artisan chủ báo giá | Yêu cầu Bidding và chưa quá hạn nhận báo giá | Phiên bản +1; số báo giá +1; thông báo Buyer; mở lại kênh | Như ST-12 |
| ST-16 | Báo giá | Submitted | Accepted | Hệ thống (trong ST-09) | Được Buyer chọn, đúng phiên bản | Thông báo Artisan "được chọn" | **Khóa vĩnh viễn**: không sửa, không rút |
| ST-17 | Báo giá | Submitted | Rejected | Hệ thống (trong ST-09) | Không được chọn | Thông báo Artisan "không được chọn"; kênh chỉ đọc | Khóa vĩnh viễn |
| ST-18 | Báo giá | Submitted | Void | Hệ thống (trong ST-05, ST-06, ST-08) | Yêu cầu bị hủy hoặc hết hạn | Thông báo Artisan; kênh chỉ đọc | Khóa vĩnh viễn |
| ST-19 | Phần việc | – | Awarded | Hệ thống (trong ST-09) | Mỗi báo giá Accepted đúng 1 phần việc | Ghi số lượng, đơn giá, ngày hoàn thành theo phiên bản được chốt | Số lượng, đơn giá của phần việc bất biến |
| ST-20 | Phần việc | Awarded | In Production | Artisan được chọn | – | Thông báo Buyer; có thể kích hoạt ST-10 | Chỉ hộ thực hiện được thao tác |
| ST-21 | Phần việc | In Production | Handed Over | Artisan được chọn | Đã gắn ≥ 1 lô (BRULE-29) | Thông báo Buyer | Từ đây không sửa tiến độ, không gỡ lô đã gắn |
| ST-22 | Phần việc | Handed Over | Delivered | Buyer chủ yêu cầu | – | Thông báo Artisan; có thể kích hoạt ST-11 | Phần việc chỉ đọc. Buyer bấm trùng: chỉ ghi nhận 1 lần |

**(e) Trạng thái khóa theo từng giai đoạn của Yêu cầu** (BRULE-37)

| Trạng thái yêu cầu | Nội dung yêu cầu | Nhận báo giá mới | Sửa / rút báo giá | Kênh bàn bạc | Phần việc |
|---|---|---|---|---|---|
| Draft | Chủ sửa, xóa | Không | – | – | – |
| Sent | Chủ sửa, hủy | Có | – | – | – |
| Bidding, trước hạn | **Khóa**; chỉ hủy | Có | Có | Mở | – |
| Bidding, sau hạn | Khóa; chỉ hủy | **Không** | Có | Mở | – |
| Accepted | Khóa | Không | **Khóa** | Mở với hộ được chọn; chỉ đọc với hộ còn lại | Hộ được chọn bắt đầu |
| In Production | Khóa | Không | Khóa | Như trên | Cập nhật tiến độ, gắn lô, bàn giao, xác nhận |
| Delivered | Chỉ đọc | Không | Chỉ đọc | Chỉ đọc | Chỉ đọc |
| Cancelled, Expired | Chỉ đọc | Không | Chỉ đọc | Chỉ đọc | – |

### 9.6. Khóa bản ghi & xử lý đồng thời

| ID | Luật | BR liên quan |
|---|---|---|
| BRULE-33 | **Tính nguyên tử khi chốt**: việc đổi trạng thái yêu cầu, đánh dấu báo giá được chọn / không được chọn và tạo phần việc xảy ra như một thao tác duy nhất: hoặc tất cả thành công, hoặc không có gì thay đổi | BR-48 |
| BRULE-34 | **Chốt theo phiên bản đã thấy**: thao tác chốt mang theo số phiên bản của từng báo giá mà Buyer đang xem. Nếu bất kỳ báo giá được chọn nào đã có phiên bản mới hơn hoặc không còn Submitted, toàn bộ thao tác chốt thất bại và Buyer được xem dữ liệu mới nhất | BR-48 |
| BRULE-35 | **Một người thắng**: khi hai thao tác xung đột trên cùng một yêu cầu xảy ra đồng thời (chốt ↔ sửa giá, chốt ↔ rút, chốt ↔ gửi báo giá mới, chốt ↔ hủy, chốt ↔ hết hạn, chốt ↔ chốt), đúng một thao tác thành công; thao tác còn lại nhận thông báo nêu rõ lý do và trạng thái hiện tại | BR-48 |
| BRULE-36 | Mỗi chuyển trạng thái chỉ hợp lệ từ đúng trạng thái nguồn trong bảng 9.5(d). Thao tác lặp lại (bấm hai lần, gửi lại) không tạo ra hiệu ứng lần thứ hai | BR-48 |
| BRULE-37 | Quyền sửa từng loại bản ghi phụ thuộc trạng thái yêu cầu theo bảng 9.5(e). Bản ghi đã khóa không sửa được bằng bất kỳ cách nào, kể cả với Admin | BR-48 |
| BRULE-38 | Mọi chuyển trạng thái của yêu cầu, báo giá, phần việc đều được ghi lịch sử: từ → đến, tác nhân, thời điểm, lý do (nếu có). Lịch sử không sửa, không xóa được | BR-52 |

### 9.7. Nguyên tắc công bằng (Admin không nhận đơn)

| ID | Luật | BR liên quan |
|---|---|---|
| BRULE-39 | Tài khoản Admin **không thể** gửi, sửa hay rút báo giá, và không sở hữu showroom, sản phẩm, lô | BR-04, BR-12 |
| BRULE-40 | Admin **không** chốt, không chọn hộ, không phân bổ số lượng, không thay đổi kết quả chốt thay Buyer. Quyền chọn hộ thuộc về Buyer duy nhất | BR-47, BR-53 |
| BRULE-41 | Một người (xác định theo số CCCD) không được giữ đồng thời tài khoản Admin và tài khoản Artisan. Hệ thống đối chiếu CCCD khi đăng ký Artisan | BR-12 |
| BRULE-42 | Trong lúc yêu cầu còn nhận báo giá (Sent, Bidding), Admin chỉ thấy **số lượng** báo giá. Sau khi yêu cầu đã đóng (Accepted trở đi, Cancelled, Expired), Admin được xem toàn bộ báo giá và kênh bàn bạc ở chế độ chỉ đọc để xử lý tranh chấp | BR-53, BR-67 |
| BRULE-43 | Mọi thao tác của Admin trên yêu cầu báo giá (hủy / ẩn, xem chi tiết báo giá, xem kênh bàn bạc) đều được ghi audit log. Audit log không sửa, không xóa được, kể cả bởi Admin | BR-67, BR-68 |
| BRULE-44 | Hệ thống không thiên vị hộ nào: việc ưu tiên hiển thị yêu cầu cho Artisan chỉ dựa trên tiêu chí khách quan (trùng danh mục / công đoạn chuyên môn), áp dụng như nhau cho mọi hộ. Danh sách báo giá Buyer nhìn thấy mặc định xếp theo thời điểm gửi; Buyer tự chọn cách sắp xếp khác | BR-35, BR-39 |
| BRULE-45 | Can thiệp duy nhất của Admin vào sàn là ẩn / hủy yêu cầu vi phạm khi yêu cầu ở Sent hoặc Bidding, bắt buộc có lý do | BR-43 |

### 9.8. Quy tắc hiển thị công khai / kín trên sàn yêu cầu

**BRULE-46 – Ma trận hiển thị.** ✔ thấy · ✖ không thấy · # chỉ thấy số lượng.

| Thông tin | Guest / Buyer khác | Artisan chờ duyệt | Artisan đã duyệt (chưa báo giá) | Artisan chủ báo giá | Buyer chủ yêu cầu | Admin, khi Sent / Bidding | Admin, sau khi đóng |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| Tiêu đề, danh mục, số lượng, hạn nhận báo giá, trạng thái | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Mô tả chi tiết, hạn giao | ✔ ⁽¹⁾ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Số lượng báo giá | # | # | # | # | ✔ | # | ✔ |
| Tên hiển thị của Buyer | ✖ | ✖ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Tệp đính kèm, ngân sách dự kiến | ✖ | ✖ | ✔ | ✔ | ✔ | ✔ | ✔ |
| Email, số điện thoại của Buyer | ✖ | ✖ | ✖ | Chỉ khi báo giá được chọn | ✔ | ✖ | ✔ |
| Danh tính các hộ đã báo giá | ✖ | ✖ | ✖ | Chỉ biết của mình | ✔ | ✖ | ✔ |
| Nội dung báo giá (giá, số lượng nhận, thời gian, ghi chú, ảnh mẫu) | ✖ | ✖ | ✖ | Chỉ của mình | ✔ mọi báo giá | ✖ | ✔ chỉ đọc |
| Lịch sử phiên bản báo giá | ✖ | ✖ | ✖ | Chỉ của mình | ✔ | ✖ | ✔ chỉ đọc |
| Kênh bàn bạc | ✖ | ✖ | ✖ | Chỉ kênh của mình | ✔ mọi kênh của yêu cầu | ✖ | ✔ chỉ đọc |
| Kết quả chốt (hộ nào được chọn, số lượng) | ✖ | ✖ | ✖ | Chỉ kết quả của mình | ✔ | – | ✔ |
| Phần việc, tiến độ, lô gắn kèm | ✖ | ✖ | ✖ | Chỉ phần việc của mình | ✔ | – | ✔ |

⁽¹⁾ Chỉ Buyer đã đăng nhập. Guest (chưa đăng nhập) không thấy, xem BRULE-57.

| ID | Luật | BR liên quan |
|---|---|---|
| BRULE-47 | Số lượng báo giá công khai = số báo giá đang Submitted (không tính báo giá đã rút). Sau khi yêu cầu đóng, con số giữ nguyên tại thời điểm đóng | BR-36 |
| BRULE-48 | Một Artisan không bao giờ xem được báo giá, danh tính hay kênh bàn bạc của Artisan khác, kể cả sau khi yêu cầu đã đóng. Trang công khai sau khi chốt chỉ ghi trạng thái và "đã chia cho n hộ", không nêu tên hộ | BR-36, BR-39, BR-45 |
| BRULE-49 | Thông tin liên hệ của Buyer (email, số điện thoại) chỉ được mở cho Artisan có báo giá được chọn, sau khi chốt | BR-47 |
| BRULE-50 | Tệp đính kèm và ngân sách dự kiến của yêu cầu chỉ hiển thị cho Buyer chủ yêu cầu, Artisan đã duyệt và Admin | BR-36 |
| BRULE-51 | Yêu cầu Draft chỉ chủ sở hữu thấy. Yêu cầu bị Admin hủy do vi phạm không còn hiển thị trên sàn; Buyer chủ yêu cầu và các Artisan đã báo giá vẫn thấy trong trang cá nhân kèm lý do | BR-32, BR-43 |
| BRULE-52 | Dữ liệu kín (nội dung báo giá, kênh bàn bạc, CCCD, liên hệ của Buyer) không được xuất hiện trong bất kỳ phản hồi nào gửi tới người không có quyền, kể cả qua cơ chế lưu đệm trang công khai, thông báo hay tìm kiếm | NFR-08 |
| BRULE-57 | Guest (chưa đăng nhập) chỉ xem được danh sách sàn ở dạng rút gọn: tiêu đề, danh mục, số lượng, hạn nhận báo giá, trạng thái. Mô tả chi tiết và hạn giao phải đăng nhập mới xem được. Danh tính Buyer không bao giờ hiển thị công khai (OI-02) | BR-36 |

### 9.9. Bản đồ, tin tức, ảnh, thông báo

| ID | Luật | BR liên quan |
|---|---|---|
| BRULE-53 | Pin chỉ hiển thị cho xưởng Đã duyệt, không bị khóa, có tọa độ. Tọa độ xưởng phải nằm trong bán kính 5 km tính từ tâm làng Chàng Sơn; ngoài vùng này thì không lưu được | BR-16, BR-54 |
| BRULE-54 | Tin tức thuộc đúng một trong 4 loại: Giá nguyên vật liệu, Lịch cúp điện, Chính sách hỗ trợ, Sự kiện. Tối đa 3 tin ghim cùng lúc. Mọi tin đã đăng đều công khai (v1.3) | BR-57, BR-59 |
| BRULE-55 | Ảnh tải lên: JPG / PNG / WebP; ≤ 10 MB mỗi ảnh; ≤ 10 ảnh mỗi lần. Tệp không hợp lệ bị từ chối riêng lẻ kèm lý do, không làm hỏng các tệp hợp lệ trong cùng lần tải | BR-64 |

**BRULE-56 – Bảng sự kiện phát thông báo trong ứng dụng**

| # | Sự kiện | Người nhận |
|---|---|---|
| N01 | Có yêu cầu mới phù hợp danh mục / công đoạn chuyên môn | Artisan đã duyệt phù hợp |
| N02 | Có báo giá mới, báo giá được cập nhật, báo giá bị rút | Buyer chủ yêu cầu |
| N03 | Có tin nhắn mới trong kênh bàn bạc | Bên còn lại của kênh |
| N04 | Báo giá được chọn / không được chọn | Artisan chủ báo giá |
| N05 | Yêu cầu bị hủy hoặc hết hạn | Buyer chủ yêu cầu; các Artisan đã báo giá |
| N06 | Phần việc đổi trạng thái (bắt đầu sản xuất, đã bàn giao, đã nhận) | Bên còn lại của phần việc |
| N07 | Yêu cầu đổi trạng thái (In Production, Delivered) | Buyer chủ yêu cầu; các Artisan được chọn |
| N08 | Hồ sơ Artisan được duyệt / bị từ chối | Artisan nộp hồ sơ |
| N09 | Có hồ sơ Artisan mới chờ duyệt | Admin |

---

## 10. Mô hình dữ liệu khái niệm

Mô hình ở mức nghiệp vụ; kiểu dữ liệu, khóa, chỉ mục thuộc về SRS / Design.

```mermaid
erDiagram
    TAI_KHOAN ||--o| HO_SO_XET_DUYET : "nộp"
    TAI_KHOAN ||--o| SHOWROOM : "sở hữu"
    SHOWROOM ||--o{ CHUNG_NHAN : "có"
    SHOWROOM ||--o{ GIO_MO_CUA : "khai"
    SHOWROOM }o--o{ DANH_MUC : "chuyên về"
    SHOWROOM }o--o{ CONG_DOAN : "chuyên công đoạn"
    SHOWROOM ||--o{ SAN_PHAM : "trưng bày"
    DANH_MUC ||--o{ SAN_PHAM : "phân loại"
    SAN_PHAM ||--o{ LO_SAN_XUAT : "có"
    LO_SAN_XUAT ||--o{ MOC_NHAT_KY : "gồm"
    CONG_DOAN o|--o{ MOC_NHAT_KY : "gợi ý tên"
    TAI_KHOAN ||--o{ YEU_CAU_BAO_GIA : "Buyer đăng"
    DANH_MUC ||--o{ YEU_CAU_BAO_GIA : "thuộc"
    SAN_PHAM o|--o{ YEU_CAU_BAO_GIA : "là mẫu tham chiếu"
    YEU_CAU_BAO_GIA ||--o{ BAO_GIA : "nhận"
    SHOWROOM ||--o{ BAO_GIA : "gửi"
    BAO_GIA ||--|{ PHIEN_BAN_BAO_GIA : "có"
    BAO_GIA ||--o{ TIN_NHAN : "kênh bàn bạc"
    BAO_GIA ||--o| PHAN_VIEC : "sinh ra khi được chọn"
    PHAN_VIEC ||--o{ CAP_NHAT_TIEN_DO : "có"
    PHAN_VIEC }o--o{ LO_SAN_XUAT : "gắn lô"
    YEU_CAU_BAO_GIA ||--o{ LICH_SU_TRANG_THAI : "ghi lại"
    TAI_KHOAN ||--o{ THONG_BAO : "nhận"
    TAI_KHOAN ||--o{ TIN_TUC : "Admin đăng"
    TAI_KHOAN ||--o{ NHAT_KY_KIEM_TOAN : "Admin thực hiện"
```

| Thực thể | Tên tiếng Anh | Thuộc tính nghiệp vụ | Ghi chú quan hệ |
|---|---|---|---|
| TAI_KHOAN | Account | Email, tên hiển thị, số điện thoại, vai trò (Buyer / Artisan / Admin), trạng thái (Hoạt động / Bị khóa), lý do khóa, số CCCD (với Admin, để đối chiếu công bằng) | Guest không có tài khoản |
| HO_SO_XET_DUYET | Artisan Application | Tên chủ hộ, số CCCD, địa chỉ xưởng, ảnh xưởng, giấy chứng nhận, trạng thái (Chờ duyệt / Đã duyệt / Từ chối), lý do từ chối, người duyệt, thời điểm duyệt, lịch sử các lần nộp | 1 tài khoản Artisan – 1 hồ sơ |
| SHOWROOM | Showroom / Workshop | Tên hộ, đường dẫn cố định, ảnh bìa, câu chuyện làm nghề, lịch sử gia đình, nghệ nhân, thư viện ảnh xưởng, địa chỉ, tọa độ (vĩ độ, kinh độ), cờ nhận khách tham quan / trải nghiệm, điện thoại và thông tin liên hệ, sản phẩm nổi bật, thứ tự bộ sưu tập, trạng thái công khai | 1 Artisan – 1 showroom |
| CHUNG_NHAN | Certificate | Tên chứng nhận, đơn vị cấp, năm cấp, ảnh chứng nhận | Thuộc 1 showroom |
| GIO_MO_CUA | Opening Hours | Ngày trong tuần, giờ mở, giờ đóng, cờ nghỉ | 7 dòng cho mỗi showroom |
| DANH_MUC | Category | Tên danh mục, mô tả, thứ tự hiển thị, trạng thái | 6 danh mục khởi tạo |
| CONG_DOAN | Craft Stage | Tên công đoạn, thứ tự mẫu | 9 công đoạn mẫu; dùng cho "công đoạn chuyên môn" và gợi ý nhật ký |
| SAN_PHAM | Product | Tên, mô tả, chất liệu, kích thước, giá tham khảo, ảnh, trạng thái (Nháp / Công khai / Ẩn) | Thuộc 1 showroom, 1 danh mục |
| LO_SAN_XUAT | Batch | Mã lô, số lượng, ngày bắt đầu, ngày hoàn thành, trạng thái (Đang sản xuất / Hoàn thành), đường dẫn công khai và mã QR | Thuộc đúng 1 sản phẩm |
| MOC_NHAT_KY | Log Milestone | Tên công đoạn, ngày thực hiện, mô tả, ảnh minh chứng | Thuộc 1 lô |
| *(Đã hủy v1.3)* GHI_CHU_DINH_CHINH | Correction Note | Nội dung đính chính, thời điểm, mốc liên quan (nếu có) | Chỉ thêm sau khi lô Hoàn thành |
| YEU_CAU_BAO_GIA | Quote Request | Tiêu đề, số lượng, mô tả tùy chỉnh, tệp đính kèm, ngân sách dự kiến, hạn giao hàng, hạn nhận báo giá, trạng thái (8 trạng thái), thời điểm đăng, thời điểm chốt, lý do hủy | Của 1 Buyer; thuộc 1 danh mục; có thể tham chiếu 1 sản phẩm mẫu |
| BAO_GIA | Bid / Quotation | Trạng thái (Submitted / Withdrawn / Accepted / Rejected / Void), số phiên bản hiệu lực, thời điểm gửi lần đầu | 1 hộ – 1 báo giá cho mỗi yêu cầu |
| PHIEN_BAN_BAO_GIA | Bid Version | Số phiên bản, đơn giá, số lượng nhận, ngày hoàn thành, ghi chú, ảnh mẫu, thời điểm tạo | Bất biến sau khi tạo |
| TIN_NHAN | Message | Người gửi, nội dung, ảnh đính kèm, thời điểm *(trạng thái đã đọc: đã hủy v1.3 cùng BR-46)* | Thuộc kênh của 1 báo giá |
| PHAN_VIEC | Allotment | Số lượng, đơn giá và ngày hoàn thành theo phiên bản được chốt, trạng thái (Awarded / In Production / Handed Over / Delivered), phần trăm hoàn thành, thời điểm bàn giao, thời điểm Buyer xác nhận | 1 báo giá Accepted – 1 phần việc |
| CAP_NHAT_TIEN_DO | Progress Update | Phần trăm hoàn thành, ghi chú, thời điểm | Thuộc 1 phần việc |
| LICH_SU_TRANG_THAI | Status History | Đối tượng (yêu cầu / báo giá / phần việc), từ trạng thái, đến trạng thái, tác nhân, thời điểm, lý do | Chỉ thêm, không sửa |
| TIN_TUC | News | Tiêu đề, loại tin, nội dung, ảnh, cờ ghim, ngày đăng | Do Admin đăng |
| THONG_BAO | Notification | Người nhận, loại sự kiện, nội dung tóm tắt, đối tượng liên quan, thời điểm, trạng thái đã đọc | – |
| NHAT_KY_KIEM_TOAN | Audit Log | Admin thực hiện, thời điểm, loại thao tác, đối tượng, lý do | Chỉ thêm, không sửa |
| HINH_ANH (dùng chung) | Image | Ảnh gốc, 3 phiên bản kích thước (thumbnail, medium, large), mô tả thay thế, thứ tự | Gắn với showroom, sản phẩm, mốc nhật ký, hồ sơ xét duyệt, phiên bản báo giá, tin nhắn, tin tức |

---

## 11. Yêu cầu phi chức năng (mức nghiệp vụ)

| ID | Nhóm | Yêu cầu | Chỉ tiêu đo |
|---|---|---|---|
| NFR-01 | Hiệu năng trang | Trang danh sách (sản phẩm, danh bạ hộ, sàn) và trang QR tải nhanh trên di động | Nội dung chính hiển thị trong ≤ 3 giây trên mạng 4G, với dữ liệu 500 sản phẩm, 50 hộ |
| NFR-02 | Hiệu năng ảnh | Trang danh sách chỉ dùng ảnh thumbnail và tải dần | Thumbnail trung bình ≤ 40 KB; tổng dung lượng ảnh của màn hình đầu tiên ≤ 1 MB; ảnh ngoài màn hình chưa được tải |
| NFR-03 | Hiệu năng ảnh | Xử lý ảnh tải lên không làm người dùng chờ lâu | 10 ảnh × 10 MB xử lý xong trong ≤ 30 giây, có chỉ báo tiến trình; ảnh gốc không bao giờ được dùng để hiển thị danh sách |
| NFR-04 | Responsive | Mọi trang dùng được trên điện thoại, máy tính bảng, máy tính | Không cuộn ngang ở bề rộng 360 px – 1.920 px; vùng chạm ≥ 44 px; trang QR, showroom, bản đồ, sàn, form báo giá thao tác được hoàn toàn bằng một tay trên điện thoại |
| NFR-05 | Tương thích | Hỗ trợ trình duyệt phổ biến | Chrome, Edge, Firefox (2 phiên bản mới nhất); Safari trên iOS và Chrome trên Android |
| NFR-06 | Bảo mật – xác thực | Bảo vệ tài khoản | Mật khẩu không được lưu ở dạng đọc được; khóa tạm 15 phút sau 5 lần đăng nhập sai; phiên đăng nhập tự hết hạn sau 7 ngày không hoạt động |
| NFR-07 | Bảo mật – phân quyền | Quyền được kiểm tra ở phía máy chủ cho mọi chức năng | 100% ô trong ma trận 5.3 có ca kiểm thử; 0 trường hợp vượt quyền bằng truy cập trực tiếp |
| NFR-08 | Bảo mật – dữ liệu kín | Báo giá, kênh bàn bạc, CCCD, liên hệ của Buyer không lộ ra ngoài phạm vi ở BRULE-46 | 0 lần lộ trong bộ kiểm thử phân quyền; trang công khai được lưu đệm không chứa dữ liệu kín |
| NFR-09 | Bảo mật – tải tệp | Chỉ nhận tệp đúng loại, đúng kích thước; hạn chế lạm dụng | Tệp sai loại / quá cỡ bị từ chối 100% |
| NFR-10 | Toàn vẹn dữ liệu | Luồng báo giá luôn nhất quán khi có thao tác đồng thời | 0 trường hợp hai thao tác xung đột cùng thành công qua ≥ 20 lần lặp cho mỗi cặp ở BRULE-35 |
| NFR-11 | Khả dụng | Hệ thống sẵn sàng cho buổi demo | Khởi động toàn bộ bằng 1 lệnh; chạy liên tục ≥ 2 giờ không cần khởi động lại; khôi phục dữ liệu demo về trạng thái ban đầu trong ≤ 5 phút |
| NFR-12 | Khả dụng | Lỗi thân thiện, không mất dữ liệu đang nhập | Mọi lỗi nghiệp vụ hiển thị thông báo tiếng Việt nêu nguyên nhân và cách xử lý; form giữ nguyên dữ liệu đã nhập khi lỗi |
| NFR-13 | Ngôn ngữ | Giao diện tiếng Việt | 100% nhãn, thông báo, email (nếu có) bằng tiếng Việt; tiền tệ VND; ngày giờ theo giờ Việt Nam, định dạng dd/mm/yyyy |
| NFR-14 | Trợ năng | Mức cơ bản | Ảnh nội dung có mô tả thay thế; độ tương phản chữ ≥ 4,5:1 |
| NFR-15 | Kiểm toán | Audit log và lịch sử trạng thái bền vững | Không có chức năng sửa / xóa; lưu suốt vòng đời hệ thống |
| NFR-16 | Khả năng kiểm thử | Luồng báo giá có kiểm thử tự động | 100% dòng ST-01 … ST-22 có ít nhất 1 ca kiểm thử thành công và 1 ca bị từ chối |
| NFR-17 | Quy mô | Đáp ứng quy mô demo | 50 hộ, 500 sản phẩm, 20 yêu cầu, 20 người dùng đồng thời mà vẫn đạt NFR-01 |
| NFR-18 | Nhận diện thương hiệu | Giao diện đẹp, hiện đại, có bản sắc riêng của vCraft – làng quạt Chàng Sơn, nhất quán trên mọi trang | 100% màn hình dùng chung logo, bảng màu, kiểu chữ và bộ thành phần giao diện; có yếu tố hình ảnh đặc trưng nghề quạt (v1.3) |
| NFR-19 | Trải nghiệm không tải lại trang | Thao tác và chuyển trang không tải lại toàn trang; giao diện trao đổi dữ liệu với máy chủ qua API; mỗi màn hình có URL riêng, dễ đọc | 0 lần tải lại toàn trang khi điều hướng nội bộ và gửi form; 100% màn hình mở đúng khi dán URL vào tab mới (v1.3) |
| NFR-20 | Hỗ trợ nhập liệu | Kiểm tra hợp lệ ngay khi nhập; tự động điền, gợi ý, tự chuyển đổi định dạng ở các form chính | 100% form kiểm tra hợp lệ ở cả giao diện và máy chủ, báo lỗi tại trường; form tạo lô / mốc, hồ sơ xưởng, yêu cầu báo giá có ít nhất một trợ giúp nhập liệu (v1.3) |

---

## 12. Giả định, Ràng buộc, Phụ thuộc

### 12.1. Giả định (Assumptions)

| ID | Giả định | Ảnh hưởng nếu sai |
|---|---|---|
| AS-01 | Nhóm không khảo sát thực địa; BQL, hộ làm nghề, khách mua sỉ là persona giả định; dữ liệu demo là dữ liệu mẫu | Problem statement cần điều chỉnh |
| AS-02 | "Tourist" trong đề bài = Guest (không cần tài khoản); "Buyer" = khách mua sỉ có tài khoản | Đổi ma trận 5.3 |
| AS-03 | "Cấp tài khoản" trong đề bài = Artisan tự đăng ký rồi Admin duyệt (BR-08, BR-09), hoặc Admin tạo tài khoản trực tiếp (BR-71, Should) | Đã xử lý ở v1.1 (OI-04) |
| AS-04 | "Giá bán" trong đề bài được thể hiện bằng "giá tham khảo" (VND), vì nhóm chốt không bán lẻ | Đã chốt ở v1.2 (OI-03): không bán lẻ |
| AS-05 | Giảng viên đã điều chỉnh đề §2: BQL **không** phân bổ đơn. Buyer tự chốt một hoặc nhiều hộ (BR-47); BQL chỉ theo dõi qua bảng điều phối chỉ đọc (BR-53) | Đã chốt ở v1.1 (OI-01) |
| AS-06 | Yêu cầu chuyển Sent → Bidding khi có báo giá đầu tiên; nếu sau đó mọi báo giá bị rút thì vẫn ở Bidding | Đổi ST-03 |
| AS-07 | N = 7 ngày: Buyer không chốt trong 7 ngày sau hạn nhận báo giá thì yêu cầu Expired | Đổi BRULE-25 (OI-05) |
| AS-08 | Sau hạn nhận báo giá: không nhận báo giá mới; báo giá hiện có vẫn sửa / rút được tới khi chốt, để hai bên bàn bạc tiếp | Đổi BRULE-23 |
| AS-09 | Số lượng giao cho mỗi hộ = số lượng nhận trong báo giá được chốt; muốn đổi thì bàn bạc để hộ cập nhật báo giá trước khi chốt. Không cho chốt khi tổng chưa đủ số lượng yêu cầu | Xem OI-06 |
| AS-10 | Phần việc có bước "Handed Over" do Artisan báo trước khi Buyer xác nhận "Delivered"; Buyer xác nhận thủ công (không tự động xác nhận) | Đổi ST-21, ST-22 |
| AS-11 | Từ Accepted trở đi không hủy trong hệ thống; hộ không thực hiện được hoặc tranh chấp thì xử lý ngoài hệ thống | Xem OI-07 |
| AS-12 | Không xác minh email khi đăng ký (email là Could) | Thêm bước xác minh |
| AS-13 | Chính sách mật khẩu: ≥ 8 ký tự, có chữ và số; khóa tạm 15 phút sau 5 lần sai | Đổi BR-03 |
| AS-14 | Múi giờ Asia/Ho_Chi_Minh; tiền tệ VND; đơn vị tính của báo giá là "chiếc" | Đổi BRULE-12, BRULE-21 |
| AS-15 | Guest xem được phần mô tả của yêu cầu trên sàn; tệp đính kèm và ngân sách chỉ dành cho Artisan đã duyệt (tránh lộ logo, tài liệu của Buyer) | Đổi BRULE-50 |
| AS-16 | Tên hiển thị của Buyer chỉ hiện với Artisan đã duyệt; email, điện thoại chỉ mở cho hộ được chọn sau khi chốt | Đổi BRULE-49 |
| AS-17 | Khi Artisan bị khóa: ẩn showroom / sản phẩm / pin, báo giá đang hiệu lực tự rút; phần việc đang thực hiện giữ nguyên và xử lý ngoài hệ thống | Đổi BRULE-07 |
| AS-18 | Lô làm theo đơn đặt riêng thuộc một sản phẩm có thể ở trạng thái Ẩn; trang QR của lô vẫn xem được | Đổi BRULE-18 |
| AS-19 | Các ngưỡng nội dung (10–150 ký tự tiêu đề, ≥ 30 ký tự mô tả, 2.000 ký tự tin nhắn, 5 tệp đính kèm, 5 ảnh mẫu, 6 sản phẩm nổi bật, 3 tin ghim, 24 sản phẩm mỗi trang) do nhóm tự chọn | Chỉnh số trong BR / BRULE |
| AS-20 | Thông báo trong ứng dụng không realtime: hiện khi người dùng tải / chuyển trang, trễ tối đa 60 giây | Đổi BR-61 |
| AS-21 | Hệ thống được triển khai bằng Docker Compose lên một VPS có địa chỉ công khai; dự phòng bằng Cloudflare Tunnel từ laptop. Quét thử QR bằng điện thoại thật trước 10/12/2026 | Xem OI-09, RISK-08 |
| AS-22 | Dữ liệu demo gồm ≥ 30 hộ, ≥ 300 sản phẩm, ≥ 20 yêu cầu ở đủ các trạng thái; ảnh do nhóm tự chụp hoặc lấy từ nguồn được phép dùng | KPI BO-01 không đo được |
| AS-23 | Số CCCD trong demo là số giả 12 chữ số; hệ thống không xác thực CCCD với cơ quan nhà nước, Admin đối chiếu thủ công | Xem OI-08 |
| AS-24 | Xưởng "trong làng" được kiểm tra sơ bộ bằng tọa độ trong bán kính 5 km quanh tâm làng; quyết định cuối cùng thuộc Admin khi duyệt | Đổi BRULE-53 |
| AS-25 | Một hộ = một xưởng = một tài khoản = một showroom | Đổi mô hình dữ liệu |
| AS-26 | Tệp đính kèm của yêu cầu là ảnh (JPG / PNG / WebP) hoặc PDF, ≤ 10 MB mỗi tệp | Đổi BR-32 |
| AS-27 | Có thể seed nhiều hơn một tài khoản Admin nhưng tất cả cùng một vai trò, cùng quyền; không có giao diện tạo Admin | Đổi BR-04 |

### 12.2. Ràng buộc (Constraints)

| ID | Loại | Ràng buộc | Nguồn |
|---|---|---|---|
| CON-01 | Thời gian | Sản phẩm hoàn thiện trước **14/12/2026**; sau đó demo trực tiếp ở buổi vấn đáp | QĐ §0 |
| CON-02 | Nhân lực | Nhóm 3 lập trình viên full-stack làm **song song**, chia module theo chiều dọc (dữ liệu → xử lý → giao diện); mỗi người phụ trách thêm một mảng dùng chung | QĐ §0; ĐB §1 |
| CON-03 | Kế hoạch | Tuần 1 (15–21/11): BRD → SRS → hợp đồng giao tiếp giữa các module và lược đồ dữ liệu, dựng khung. Tuần 2–3 (22/11–07/12): phát triển song song. Tuần 4 (08–14/12): tích hợp, kiểm thử, seed dữ liệu, sửa lỗi | QĐ §0 |
| CON-04 | Công nghệ – Frontend | React 18 + Vite + TypeScript, React Router, Tailwind CSS, Leaflet (react-leaflet) + OpenStreetMap, thư viện `qrcode` | QĐ §0 |
| CON-05 | Công nghệ – Backend | Node.js 20 LTS + Express + TypeScript, Prisma ORM, Zod, JWT + bcrypt, Multer + Sharp (đổi ảnh sang WebP) | QĐ §0 |
| CON-06 | Công nghệ – CSDL | PostgreSQL 16; khóa bản ghi luồng báo giá bằng transaction, `SELECT … FOR UPDATE` và cột `version` (optimistic locking) | QĐ §0 |
| CON-07 | Công nghệ – Cache | Redis: lưu đệm trang công khai (showroom, trang QR, sàn yêu cầu) và giới hạn tần suất đăng nhập / tải tệp | QĐ §0 |
| CON-08 | Công nghệ – Offline | *(Đã hủy v1.3)* Không dùng IndexedDB vì BR-31, BR-44 đã hủy | QĐ §0 |
| CON-09 | Hạ tầng | Docker Compose (postgres, redis, backend, frontend); ảnh lưu trên ổ đĩa máy chủ; GitHub flow: mỗi tính năng một nhánh, hợp nhất qua PR có review | QĐ §0 |
| CON-10 | Kiểm thử | Vitest / Jest + Supertest cho kiểm thử API | QĐ §0 |
| CON-11 | Ngân sách | Không có ngân sách: chỉ dùng dịch vụ miễn phí, không cần khóa API trả phí | QĐ §0 |
| CON-12 | Hình thức đánh giá | Demo trực tiếp, không slide, không tài liệu; mọi BR Must phải trình diễn được bằng thao tác thật | ĐB §1 |
| CON-13 | Ngôn ngữ | Giao diện tiếng Việt là bắt buộc | QĐ §11 |
| CON-14 | Phạm vi | Một làng, một nghề (làng quạt Chàng Sơn); không thiết kế đa làng nghề | QĐ §1 |

### 12.3. Phụ thuộc (Dependencies)

| ID | Phụ thuộc | Bên cung cấp → bên cần | Hạn cần có |
|---|---|---|---|
| DEP-01 | Dữ liệu nền bản đồ OpenStreetMap và kết nối Internet khi demo | Bên ngoài → Bản đồ (Thắng), chọn tọa độ (Trí) | Liên tục |
| DEP-02 | Hợp đồng giao tiếp giữa các module và lược đồ dữ liệu được chốt | Cả nhóm (Thắng chủ trì) → cả 3 người | 21/11/2026 |
| DEP-03 | Khung dự án, đăng nhập và phân quyền dùng chung | Thắng → Trí, Huy | Đầu tuần 2 (22–24/11) |
| DEP-04 | Dịch vụ tải và tối ưu ảnh dùng chung, design system giao diện | Trí → Thắng (hồ sơ xét duyệt, tin tức), Huy (ảnh mẫu, tin nhắn, đính kèm) | Giữa tuần 2 (26/11) |
| DEP-05 | Dịch vụ thông báo dùng chung (từ v1.2 module Thông báo thuộc Thắng) | Thắng → Trí, Huy (sự kiện N01 … N07) | Đầu tuần 2 (23/11) |
| DEP-06 | Lô và trang QR | Trí → Huy (gắn lô vào phần việc, BR-50) | Cuối tuần 2 (29/11) |
| DEP-07 | Dữ liệu tọa độ, giờ mở cửa, cờ nhận khách của showroom | Trí → Thắng (Bản đồ, BR-54 … BR-56) | Cuối tuần 2 (29/11) |
| DEP-08 | Danh mục và công đoạn chuyên môn của hộ | Trí → Huy (ghép hộ phù hợp, BR-35) | Cuối tuần 2 (29/11) |
| DEP-09 | Dữ liệu yêu cầu, phần việc cho bảng điều phối và audit log | Huy ↔ Thắng (BR-53, BR-67) | Tuần 3 |
| DEP-10 | Bộ dữ liệu demo và ảnh quạt Chàng Sơn được phép sử dụng | Cả nhóm | 10/12/2026 |
| DEP-11 | Điện thoại có camera và địa chỉ hệ thống truy cập được từ điện thoại để quét QR | Cả nhóm | Buổi demo |

---

## 13. Rủi ro

Thang đo: Khả năng và Ảnh hưởng ở 3 mức Thấp / Trung bình / Cao.

| ID | Rủi ro | Khả năng | Ảnh hưởng | Biện pháp giảm thiểu | Phụ trách |
|---|---|---|---|---|---|
| RISK-01 | **Trễ tiến độ**: 48 BR Must (v1.3) trong 4 tuần với 3 người | Cao | Cao | Làm theo thứ tự ưu tiên: luồng chính của từng module trước, Should / Could chỉ làm khi Must đã đạt. Rà soát tiến độ 2 lần mỗi tuần. Thứ tự cắt giảm khi trễ: Could → Should → rút gọn BR-53 về mức tối thiểu | Thắng |
| RISK-02 | **Tích hợp khi 3 người làm song song**: sai lệch giao tiếp giữa module, dồn lỗi vào tuần 4 | Cao | Cao | Chốt hợp đồng giao tiếp và lược đồ dữ liệu trong tuần 1 (DEP-02); mỗi người cung cấp dữ liệu giả theo hợp đồng cho người khác dùng trước; hợp nhất nhánh hằng ngày, không để nhánh sống quá 3 ngày; chạy thử luồng liên module từ cuối tuần 2, không đợi tuần 4 | Thắng |
| RISK-03 | **Xung đột khi sửa chung lược đồ dữ liệu và mã dùng chung** | Trung bình | Cao | Một người giữ quyền sửa lược đồ (Thắng); thay đổi lược đồ đi qua PR riêng, thông báo cả nhóm; mỗi module có vùng mã riêng | Thắng |
| RISK-04 | **Lỗi đồng thời trong luồng chốt báo giá** (hai thao tác cùng thành công, dữ liệu lệch) | Trung bình | Cao | Viết kiểm thử đồng thời tự động cho mọi cặp ở BRULE-35 ngay từ tuần 2; mọi chuyển trạng thái đi qua một điểm xử lý duy nhất theo bảng 9.5(d); NFR-10, NFR-16 | Huy |
| RISK-05 | **Lộ dữ liệu kín** (giá báo giá, CCCD) qua trang công khai, lưu đệm hoặc lỗi phân quyền | Trung bình | Cao | Kiểm thử phân quyền theo ma trận 5.3 và BRULE-46; không lưu đệm bất kỳ nội dung nào phụ thuộc người xem; rà soát chéo trước khi hợp nhất | Huy, Thắng |
| RISK-06 | **Ảnh làm chậm trang** khi có hàng trăm sản phẩm | Trung bình | Cao | Dịch vụ ảnh dùng chung làm sớm (DEP-04); đo NFR-01, NFR-02 với 500 sản phẩm từ tuần 3; bắt buộc thumbnail + tải dần ở mọi danh sách | Trí |
| RISK-07 | **Module dùng chung giao trễ** (đăng nhập, ảnh, thông báo) làm kẹt người khác | Trung bình | Cao | Giao bản tối thiểu dùng được trước hạn ở DEP-03 … DEP-05; người cần dùng tạm dữ liệu giả theo hợp đồng | Thắng, Trí, Huy |
| RISK-08 | **Môi trường demo**: không có mạng, không tải được bản đồ, điện thoại không mở được URL của QR | Trung bình | Cao | Diễn tập demo trên đúng thiết bị trước 12/12; chuẩn bị phát Wi-Fi từ điện thoại; địa chỉ hệ thống cấu hình được để QR trỏ đúng; có sẵn ảnh chụp màn hình bản đồ làm phương án dự phòng | Thắng |
| RISK-09 | **Phạm vi phình ra** (thêm chat realtime, thanh toán, đánh giá…) | Trung bình | Trung bình | Mọi yêu cầu mới phải có ID trong BRD và được cả nhóm đồng ý; mặc định xếp vào mục 6.3 Future | Cả nhóm |
| RISK-10 | **Hiểu khác đề bài** ở các điểm mâu thuẫn (BQL phân bổ đơn, gửi tới hộ phù hợp, giá bán) | Trung bình | Cao | Xác nhận OI-01 … OI-04 với giảng viên trong tuần 1; thiết kế để đổi được với chi phí thấp (bảng điều phối đã có sẵn dữ liệu phân bổ) | Cả nhóm |
| RISK-11 | **Thành viên vắng** (ốm, lịch thi môn khác) | Trung bình | Cao | Tài liệu SRS và hợp đồng giao tiếp đủ rõ để người khác tiếp quản; review chéo để ít nhất 2 người hiểu mỗi module; ưu tiên Must | Cả nhóm |
| RISK-12 | **Dữ liệu demo nghèo nàn** làm giao diện image-centric kém thuyết phục | Trung bình | Trung bình | Chuẩn bị bộ ảnh và kịch bản seed từ tuần 3 (DEP-10); mỗi hộ mẫu có ≥ 1 lô đủ 9 mốc kèm ảnh | Trí |
| RISK-13 | **Dữ liệu cá nhân** (CCCD) bị lộ hoặc dùng dữ liệu thật trong demo | Thấp | Cao | Chỉ dùng CCCD giả (AS-23); chỉ Admin xem; che số trên danh sách (BRULE-06) | Thắng |
| RISK-14 | **Tác vụ định kỳ hết hạn** (Expired) không chạy hoặc chạy sai lúc demo | Thấp | Trung bình | Kiểm tra hạn cả khi có thao tác trên yêu cầu, không chỉ dựa vào lịch định kỳ; có ca kiểm thử với mốc thời gian giả lập | Huy |

---

## 14. Ma trận truy vết

> **v1.3:** BR có MoSCoW "Đã hủy" ở mục 8 không còn hiệu lực, kể cả khi vẫn nằm trong một dải ID (vd. "BR-57 … BR-60") ở các bảng dưới.

### 14.1. Đề bài → BO → BR → Module / người phụ trách

| Mục đề bài | Nội dung | BO | BR mức Must | BR liên quan khác | Module / người phụ trách |
|---|---|---|---|---|---|
| ĐB-2 | "Triển lãm số": mỗi hộ một không gian riêng | BO-01 | BR-13, BR-14, BR-15 | BR-17 | Showroom / Trí |
| ĐB-2 | Minh bạch quy trình sản xuất | BO-02 | BR-24, BR-25, BR-27, BR-28 | BR-29 | Lô & QR / Trí |
| ĐB-2 | Giúp BQL phân bổ đơn hàng lớn cho nhiều hộ *(giảng viên đã điều chỉnh: Buyer chốt, BQL chỉ theo dõi; xem AS-05)* | BO-03 | BR-47, BR-49, BR-53 | BR-52 | State machine, Điều phối / Huy (phối hợp Thắng) |
| ĐB-3.A1 | Artisan quản lý hồ sơ xưởng: lịch sử gia đình, ảnh xưởng, chứng nhận | BO-01 | BR-13, BR-14, BR-16 | BR-17 | Showroom / Trí |
| ĐB-3.A2 | Đăng sản phẩm có giá bán và nhật ký sản xuất | BO-01, BO-02 | BR-19, BR-21, BR-24, BR-25, BR-26 | BR-29 | Sản phẩm, Lô & nhật ký / Trí |
| ĐB-3.A3 | Nhận và phản hồi / chào giá yêu cầu báo giá | BO-03 | BR-35, BR-37, BR-38, BR-42, BR-45 | – | Sàn yêu cầu, Báo giá kín, Bàn bạc / Huy |
| ĐB-3.B1 | Xem danh mục sản phẩm theo Hộ hoặc theo Phân loại | BO-01 | BR-01, BR-15, BR-18, BR-20, BR-21 | BR-22 | Sản phẩm, Showroom / Trí |
| ĐB-3.B2 | Bản đồ làng nghề, biết xưởng nào đang mở cửa đón khách | BO-05 | BR-16, BR-54, BR-55, BR-56 | – | Bản đồ / Thắng (dữ liệu vị trí: Trí) |
| ĐB-3.B3 | Tạo yêu cầu báo giá; hệ thống gửi tới các hộ phù hợp để chào giá | BO-03 | BR-02, BR-32, BR-34, BR-35, BR-36, BR-39, BR-40, BR-61 | BR-33 | Sàn yêu cầu / Huy; Thông báo / Thắng |
| ĐB-3.C1 | Kiểm duyệt và cấp tài khoản cho hộ; tránh hàng nhái | BO-04 | BR-08, BR-09, BR-10, BR-12, BR-06 | BR-11, BR-71 | Tài khoản, Duyệt Artisan / Thắng |
| ĐB-3.C2 | Quản lý tin tức cộng đồng | BO-06 | BR-57, BR-58 | BR-59 | Tin tức / Thắng |
| ĐB-4.1a | Lưu vòng đời của lô: mảng mốc thời gian và ảnh chứng minh | BO-02 | BR-24, BR-25, BR-26 | BR-29 | Lô & nhật ký / Trí |
| ĐB-4.1b | Tự sinh QR cho mỗi lô; quét ra landing page kể toàn bộ quy trình; cùng lô cùng QR | BO-02 | BR-27, BR-28 | BR-30, BR-50 | Trang QR / Trí |
| ĐB-4.2a | State machine: Draft → Sent → Bidding → Accepted → In Production → Delivered | BO-03 | BR-34, BR-37, BR-41, BR-43, BR-47, BR-49, BR-50, BR-51 | BR-52 | State machine / Huy |
| ĐB-4.2b | Logic khóa bản ghi và cập nhật trạng thái | BO-03 | BR-48, BR-38, BR-40 | – | Khóa bản ghi, kiểm thử luồng / Huy |
| ĐB-4.3a | Tích hợp API bản đồ | BO-05 | BR-54 | – | Bản đồ / Thắng |
| ĐB-4.3b | Pin theo tọa độ, bấm pin xem popup thông tin hộ | BO-05 | BR-16, BR-54, BR-55 | – | Bản đồ / Thắng |
| ĐB-4.4a | Giao diện đẹp, tập trung hình ảnh | BO-07 | BR-66 | NFR-04, NFR-14 | Design system / Trí |
| ĐB-4.4b | Upload nhiều ảnh, tối ưu kích thước ảnh ở backend | BO-07 | BR-64, BR-65 | NFR-01, NFR-02, NFR-03 | Upload & tối ưu ảnh / Trí |

### 14.2. Quyết định [Chốt] của nhóm → BR / BRULE → Module / người phụ trách

| Mục quyết định | Nội dung | BO | BR / BRULE | Module / người phụ trách |
|---|---|---|---|---|
| QĐ §1 | Làng quạt Chàng Sơn: danh mục, công đoạn mẫu, công đoạn chuyên môn | BO-01, BO-02 | BR-13, BR-18, BR-26 | Showroom, Sản phẩm, Lô / Trí |
| QĐ §2 | Vai trò, tài khoản, duyệt Artisan, khóa tài khoản | BO-04 | BR-01 … BR-12; BRULE-01 … BRULE-07 | Tài khoản & phân quyền / Thắng |
| QĐ §2 | Nguyên tắc công bằng: Admin không nhận đơn; audit log | BO-03, BO-04 | BR-12, BR-53, BR-67, BR-68; BRULE-39 … BRULE-45 | Tài khoản, Audit log / Thắng; State machine / Huy |
| QĐ §3 | Không bán lẻ; giá tham khảo | BO-01 | BR-21, BR-33; BRULE-10 | Sản phẩm / Trí |
| QĐ §4 | Sàn công khai, báo giá kín, bàn bạc, chốt nhiều hộ, khóa bản ghi, Cancelled, Expired | BO-03 | BR-32 … BR-53; BRULE-19 … BRULE-38, BRULE-46 … BRULE-52; ST-01 … ST-22 | Sàn, Báo giá, Bàn bạc, State machine / Huy |
| QĐ §5 | Mỗi hộ một showroom, URL cố định | BO-01 | BR-13 … BR-17, BR-30; BRULE-08, BRULE-09 | Showroom / Trí |
| QĐ §6 | Mỗi lô một QR; trang QR hai phần; khóa nhật ký | BO-02 | BR-24 … BR-30; BRULE-13 … BRULE-18 | Lô & nhật ký, Trang QR / Trí |
| QĐ §7 | Tọa độ, giờ mở cửa, bộ lọc, popup | BO-05 | BR-16, BR-54 … BR-56; BRULE-12, BRULE-53 | Bản đồ / Thắng |
| QĐ §8 | Tin tức: loại tin, ghim *(chế độ hiển thị: đã hủy v1.3)* | BO-06 | BR-57 … BR-59; BRULE-54 | Tin tức / Thắng |
| QĐ §9 | Quy cách ảnh, 3 kích thước, WebP | BO-07 | BR-64, BR-65; BRULE-55 | Upload & tối ưu ảnh / Trí |
| QĐ §10 | Thông báo trong ứng dụng; email là Could | BO-03 | BR-61, BR-62; BRULE-56 | Thông báo / Thắng |
| QĐ §11 | Tiếng Việt, responsive | BO-07 | NFR-04, NFR-13, NFR-18 | Design system / Trí; cả nhóm |
| QĐ §12 | Quy mô và hiệu năng mức demo | BO-07 | NFR-01, NFR-17 | Cả nhóm |

### 14.3. Phân bổ BR theo người phụ trách

| Người phụ trách | Module | BR | Must | Should | Could | Đã hủy |
|---|---|---|:-:|:-:|:-:|:-:|
| Nguyễn Đình Thắng | Tài khoản & phân quyền, Duyệt Artisan, Bản đồ, Tin tức, Quản trị & audit log, Thông báo | BR-01 … BR-12, BR-54 … BR-63, BR-67 … BR-71 | 15 | 7 | 0 | 5 |
| Phạm Vinh Trí | Showroom, Sản phẩm, Lô & nhật ký, Trang QR, Ảnh & giao diện | BR-13 … BR-31, BR-64 … BR-66 | 16 | 4 | 0 | 2 |
| Bùi Công Huy | Sàn yêu cầu, Báo giá kín, Bàn bạc, State machine, Điều phối | BR-32 … BR-53 | 17 | 3 | 0 | 2 |

### 14.4. Tiêu chí chấm điểm → BR / NFR / CON (thêm ở v1.3)

| # | Tiêu chí (hệ số) | Đáp ứng trong BRD |
|:-:|---|---|
| 1 | Chức năng và features đã cài đặt (0,35) | 48 BR Must; 14 BR Should làm khi Must đã xong |
| 2 | Thiết kế: logic, dễ sử dụng (0,1) | Quy trình To-Be §7; BR-01 (2); BR-61; NFR-12 |
| 3 | Giao diện: responsive, đẹp, hiện đại, bản sắc (0,2) | BR-64 … BR-66; NFR-04, NFR-14, NFR-18 |
| 4 | Hiệu năng: AJAX, không tải lại, API, JSON (0,1) | NFR-01, NFR-02, NFR-19 |
| 5 | Phong cách lập trình (0,05) | CON-04, CON-05; chi tiết ở bước Design |
| 6 | Xử lý nhập liệu (0,05) | NFR-12, NFR-20 |
| 7 | An ninh: xác thực, phiên, phân quyền, mã hóa (0,05) | BR-02 … BR-04; NFR-06, NFR-07, NFR-08 |
| 8 | Viết lại / định tuyến URL (0,05) | BR-14 (URL cố định của showroom); NFR-19 |
| 9 | CSDL hướng đối tượng, độc lập CSDL (0,05) | CON-05 (ORM), CON-06; chi tiết ở bước Design |

---

## 15. Glossary Việt – Anh

### 15.1. Thuật ngữ nghiệp vụ hệ thống

| Tiếng Việt | Tiếng Anh | Giải thích |
|---|---|---|
| Ban quản lý làng nghề (BQL) | Craft Village Management Board | Chủ tịch xã / Hội làng nghề; người dùng vai trò Admin |
| Triển lãm số | Digital Exhibition | Không gian trưng bày trực tuyến của cả làng |
| Hộ gia đình / Nghệ nhân | Artisan (Household) | Đơn vị sản xuất trong làng; một hộ một tài khoản |
| Khách mua sỉ | Buyer (Wholesale) | Người đăng yêu cầu báo giá số lượng lớn |
| Khách vãng lai / Du khách | Guest / Tourist | Người xem không đăng nhập |
| Hồ sơ xưởng | Workshop Profile | Thông tin giới thiệu hộ: lịch sử, ảnh xưởng, chứng nhận |
| Showroom | Showroom | Trang riêng của một hộ, có URL cố định |
| Danh bạ hộ | Artisan Directory | Trang liệt kê các showroom |
| Giá tham khảo | Reference Price | Giá hiển thị để tham khảo, không phải giá bán lẻ |
| Sản phẩm (mẫu) | Product (Model) | Một mẫu quạt được trưng bày |
| Lô sản phẩm | Batch | Một đợt sản xuất của một sản phẩm, có số lượng và QR riêng |
| Nhật ký sản xuất | Production Log | Chuỗi mốc ghi lại quá trình làm ra một lô |
| Mốc nhật ký | Log Milestone | Một công đoạn đã thực hiện: công đoạn, ngày, mô tả, ảnh |
| Công đoạn | Craft Stage | Một bước trong quy trình làm quạt |
| Công đoạn chuyên môn | Stage Specialty | Công đoạn mà hộ chuyên làm |
| *(Đã hủy v1.3)* Ghi chú đính chính | Correction Note | Ghi chú bổ sung sau khi nhật ký đã khóa; bỏ khỏi BR-29 ở v1.3 |
| Truy xuất nguồn gốc | Traceability | Khả năng lần lại quy trình và nơi làm ra sản phẩm |
| Trang QR / trang lô | QR Landing Page | Trang công khai kể câu chuyện của một lô |
| Yêu cầu báo giá | Quote Request (RFQ) | Đề nghị đặt hàng sỉ do Buyer đăng |
| Sàn yêu cầu | Request Board | Trang công khai liệt kê các yêu cầu báo giá |
| Báo giá / chào giá | Bid / Quotation | Đề nghị của một hộ: đơn giá, số lượng nhận, thời gian |
| Báo giá kín | Sealed Bid | Báo giá chỉ Buyer chủ yêu cầu xem được |
| Phiên bản báo giá | Bid Version | Một lần ghi nhận nội dung báo giá; sửa là tạo phiên bản mới |
| Bàn bạc | Negotiation | Trao đổi riêng giữa Buyer và một hộ quanh một báo giá |
| Chốt | Accept / Award | Buyer chọn báo giá để thực hiện |
| Phần việc | Allotment | Phần đơn hàng giao cho một hộ sau khi chốt |
| Điều phối đơn | Order Coordination | Theo dõi việc chia đơn lớn cho nhiều hộ và tiến độ |
| Bàn giao | Handover | Hộ báo đã giao phần việc cho Buyer |
| Máy trạng thái | State Machine | Tập trạng thái và các chuyển đổi hợp lệ |
| Khóa bản ghi | Record Locking | Ngăn sửa đổi dữ liệu khi đã sang trạng thái nhất định hoặc khi có thao tác đồng thời |
| Thao tác nguyên tử | Atomic Operation | Nhóm thay đổi hoặc thành công tất cả, hoặc không thay đổi gì |
| Nguyên tắc công bằng | Fairness Principle | Admin không nhận đơn, không chọn hộ thay Buyer |
| Nhật ký kiểm toán | Audit Log | Bản ghi không sửa được về thao tác của Admin |
| Ghim (bản đồ) | Pin / Marker | Điểm đánh dấu vị trí xưởng trên bản đồ |
| Ghim (tin tức) | Pinned Post | Tin được đặt cố định trên đầu danh sách |
| Kiểm duyệt | Moderation / Approval | Admin xét duyệt hồ sơ hoặc nội dung |
| Thông báo trong ứng dụng | In-app Notification | Thông báo hiển thị bên trong trang web |
| Tập trung hình ảnh | Image-centric | Giao diện lấy ảnh làm nội dung chính |
| Ảnh thu nhỏ | Thumbnail | Phiên bản ảnh nhỏ dùng cho danh sách |
| Tải dần | Lazy-load | Chỉ tải ảnh khi sắp hiển thị trên màn hình |

### 15.2. Thuật ngữ nghề quạt

| Tiếng Việt | Tiếng Anh | Giải thích |
|---|---|---|
| Quạt giấy | Paper fan | Quạt xếp có mặt quạt bằng giấy |
| Quạt vải / quạt lụa | Fabric / silk fan | Quạt xếp có mặt quạt bằng vải hoặc lụa |
| Quạt nan tre | Bamboo-slat fan | Quạt làm chủ yếu từ nan tre |
| Quạt trang trí treo tường | Decorative wall fan | Quạt khổ lớn dùng để trang trí |
| Quạt biểu diễn (quạt múa) | Performance / dance fan | Quạt dùng trong múa, sân khấu |
| Quạt quà tặng in logo | Custom-printed gift fan | Quạt in logo, nội dung theo đơn đặt |
| Tre / nứa | Bamboo / neohouzeaua bamboo | Nguyên liệu làm nan quạt |
| Nan quạt | Fan rib / slat | Thanh tre mỏng tạo khung quạt |
| Nan cái | Guard stick | Hai nan ngoài cùng, dày hơn, bảo vệ quạt |
| Chẻ nan | Splitting | Chẻ ống tre thành thanh |
| Vót nan | Whittling | Vót thanh tre cho mỏng, đều, nhẵn |
| Phơi / sấy nan | Drying | Làm khô nan để chống mốc, cong vênh |
| Khoan lỗ, xâu chốt | Drilling and riveting | Khoan đầu nan và xâu chốt để nan xoay được |
| Chốt quạt (nhài quạt) | Rivet / pivot | Chốt giữ các nan ở đầu quạt |
| Ghép khung | Frame assembly | Ráp các nan thành khung quạt |
| Bồi giấy / bồi vải | Mounting (pasting) | Dán giấy hoặc vải lên khung nan |
| Giấy dó | Dó paper | Giấy thủ công truyền thống dùng làm mặt quạt |
| Vẽ / in hoa văn | Painting / printing | Trang trí mặt quạt |
| Ép quạt | Pressing / pleating | Ép để tạo nếp gấp cho quạt |
| Gắn tua | Tassel fitting | Gắn tua trang trí ở đuôi quạt |
| Hoàn thiện | Finishing | Ép, sơn, gắn tua |
| Kiểm phẩm | Quality inspection | Kiểm tra chất lượng trước khi xuất |
| Thành phẩm | Finished product | Sản phẩm hoàn chỉnh |

---

## 16. Open Issues

Bốn mục đầu là **điểm mâu thuẫn giữa đề bài và file quyết định**. Theo quy ước, BRD xử lý theo đề bài và nêu rõ cách xử lý để nhóm xác nhận.

**v1.2:** mọi Open Issue đã đóng, xem cột "Quyết định".

| ID | Loại | Vấn đề | BRD hiện xử lý | Cần ai quyết | Hạn | Quyết định |
|---|---|---|---|---|---|---|
| OI-01 | Mâu thuẫn | Đề §2 viết "hệ thống giúp **BQL phân bổ** các đơn hàng lớn cho nhiều hộ", trong khi QĐ §2 [Chốt] "Admin không chọn hay phân bổ đơn thay Buyer" | Theo đề §4.2 (trạng thái "Buyer Accepted"), quyền chốt thuộc Buyer; để đáp ứng đề §2, bổ sung **BR-53 Bảng điều phối đơn cho BQL** (Must, chỉ đọc) và cơ chế chia đơn cho nhiều hộ (BR-47). Nếu giảng viên yêu cầu BQL trực tiếp phân bổ thì phải sửa BRULE-40 và thêm chức năng phân bổ | Nhóm hỏi giảng viên | 18/11/2026 | ✅ **Không theo đề §2**: giảng viên đã điều chỉnh, Admin không nhận và không phân bổ đơn. Giữ BRULE-40, BR-47, BR-53 (chỉ đọc). Cập nhật AS-05 |
| OI-02 | Mâu thuẫn | Đề §3 viết hệ thống "gửi yêu cầu đến **các hộ phù hợp**", trong khi QĐ §4 [Chốt] đăng lên sàn công khai, **mọi** Artisan đã duyệt (và cả Guest) đều thấy | Giữ cả hai: BR-35 (Must) chủ động thông báo và ưu tiên hiển thị cho hộ phù hợp; BR-36 cho phép mọi hộ xem và báo giá. Cần xác nhận việc Guest xem được sàn có chấp nhận được không | Nhóm | 18/11/2026 | ✅ Guest chỉ xem danh sách rút gọn; phải đăng nhập mới xem chi tiết; không hiển thị danh tính Buyer. Thêm BRULE-57, chỉnh BRULE-46 |
| OI-03 | Mâu thuẫn | Đề §3 nói sản phẩm có "**giá bán**"; QĐ §3 [Chốt] không bán lẻ | Hiển thị "giá tham khảo" (BR-19, BR-21); không có chức năng mua. Đề §2 cũng nêu "thay vì chỉ bán lẻ" nên cần xác nhận bỏ hẳn bán lẻ có bị trừ điểm không | Nhóm hỏi giảng viên | 18/11/2026 | ✅ **Chốt không bán lẻ** (v1.2). Chỉ hiển thị giá tham khảo. Nút "Đặt nhanh" chỉ thêm nếu giảng viên yêu cầu |
| OI-04 | Mâu thuẫn nhẹ | Đề §3 viết Admin "kiểm duyệt và **cấp** tài khoản"; QĐ §2 để Artisan tự đăng ký rồi Admin duyệt | Coi việc duyệt là hành vi cấp quyền (BR-08, BR-09). Chưa có chức năng Admin tạo hộ tài khoản | Nhóm | 18/11/2026 | ✅ Thêm BR-71 (Should): Admin tạo tài khoản hộ trực tiếp. Cập nhật AS-03 |
| OI-05 | Thiếu thông tin | QĐ §4 để ngỏ "N ngày" Buyer không chốt thì Expired | Giả định N = 7 ngày (AS-07, BRULE-25) | Nhóm (Huy) | 21/11/2026 | ✅ N = 7 ngày |
| OI-06 | Nghiệp vụ | Khi tổng số lượng các báo giá không đủ số lượng yêu cầu thì Buyer không chốt được và yêu cầu sẽ Expired. Ngược lại, tổng có thể vượt số lượng yêu cầu vì số lượng giao = số lượng trong báo giá | Giữ đúng QĐ §4 (tổng ≥ số lượng yêu cầu); chốt thiếu và điều chỉnh số lượng từng hộ khi chốt để ở Future (U7) | Nhóm (Huy) | 21/11/2026 | ✅ Giữ như BRD |
| OI-07 | Nghiệp vụ | Sau khi chốt, nếu hộ không làm được hoặc Buyer đổi ý thì chưa có đường xử lý trong hệ thống | Ngoài phạm vi bản 1.0 (X8, BRULE-32); Admin chỉ xem để hỗ trợ | Nhóm | 21/11/2026 | ✅ Ngoài phạm vi bản 1.0 (U8). Câu trả lời khi vấn đáp: BQL hỗ trợ ngoài hệ thống, bản sau có chức năng hủy và phân bổ lại phần việc |
| OI-08 | Dữ liệu cá nhân | Lưu số CCCD đầy đủ là dữ liệu nhạy cảm | Demo dùng CCCD giả; chỉ Admin xem; che số trên danh sách (AS-23, BRULE-06). Cần xác nhận có cần lưu đủ 12 số hay không | Nhóm (Thắng) | 21/11/2026 | ✅ Lưu đủ 12 số (cần cho kiểm tra BR-12), chỉ Admin xem, các chỗ khác che số; dữ liệu demo dùng số giả |
| OI-09 | Môi trường | Quét QR bằng điện thoại ở buổi vấn đáp cần địa chỉ hệ thống truy cập được từ điện thoại; chưa chốt phương án (triển khai công khai hay mạng nội bộ) | Giả định có (AS-21); theo dõi ở RISK-08 | Nhóm (Thắng) | 05/12/2026 | ✅ Triển khai lên VPS bằng Docker Compose, dự phòng Cloudflare Tunnel; quét thử QR bằng điện thoại thật trước 10/12 (Thắng). Cập nhật AS-21 |
| OI-10 | Phân công | Một số BR nằm giữa hai module: BR-16 (vị trí xưởng: Trí nhập, Thắng hiển thị), BR-53 (điều phối: dữ liệu của Huy, khu vực Admin của Thắng), thông báo N08 / N09 (sự kiện của Thắng, dịch vụ của Huy) | Gán người chịu trách nhiệm chính như mục 8 và 14.3; người còn lại phối hợp theo DEP-05, DEP-07, DEP-09 | Nhóm | 21/11/2026 | ✅ Giữ người chịu trách nhiệm chính như mục 8 và 14.3 |
| OI-11 | Ưu tiên | 52 BR Must là khối lượng lớn cho 4 tuần | Đã nêu thứ tự cắt giảm ở RISK-01; đề nghị nhóm rà lại các Must không đến trực tiếp từ đề bài (BR-30, BR-42, BR-53, BR-68) | Nhóm | 18/11/2026 | ✅ BR-30, BR-68 → Should (việc ghi log ở BR-67 vẫn Must); BR-42 giữ Must; BR-53 giữ Must ở mức bảng chỉ đọc tối thiểu. Còn 50 Must (v1.3: còn 48 Must, xem §8) |
