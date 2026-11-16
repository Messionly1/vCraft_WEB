# Rà soát BRD v1.2 và SRS v1.1 (16/11/2026)

> Phạm vi: `02-BRD.md` v1.2, `03-SRS.md` v1.1, đối chiếu với `00-de-bai.md` và `01-quyet-dinh-nghiep-vu.md`.
> Cách làm: script kiểm tra ID, số đếm và truy vết trên toàn văn bản, sau đó đọc kỹ các phần rủi ro cao (state machine, khóa bản ghi, ma trận hiển thị, NFR, Open Issues).

## Kết luận

**Chốt được.** Không có lỗi nào chặn việc chốt, cũng không có chỗ nào mâu thuẫn với đề bài hay với điều chỉnh GV-01. Trước khi đóng băng hợp đồng (21/11), nhóm nên sửa 3 điểm hình thức ở mục B. Rủi ro lớn nhất là khối lượng việc (mục C). Rủi ro này xử lý ở bước Tasks, không cần sửa BRD hay SRS.

## A. Những gì đã đạt (kiểm tra tự động)

| Hạng mục | Kết quả |
|---|---|
| Số lượng BR | 71 BR, gồm 50 Must, 14 Should, 7 Could. Khớp bảng tổng hợp §8 và bảng phân bổ §14.3 (Thắng 16/7/4, Trí 16/4/2, Huy 18/3/1) |
| Số lượng FR | 124 FR, gồm 100 Must, 17 Should, 7 Could. Có 121 ERR, 35 UC, 46 SCR, 18 NTF. Khớp bảng §11.3. Số FR Must theo người là 30/35/35, khớp |
| Truy vết BR → FR | 71/71 BR được SRS tham chiếu. Mọi BR Must đều có ít nhất 1 FR Must. Không FR Must nào chỉ dựa trên BR Should/Could |
| State machine | ST-01 … ST-22 đều có mặt trong SRS §5. Đủ 6 trạng thái theo đề §4.2, cộng Cancelled và Expired |
| ID treo | Không có. Hai ID không có định nghĩa là FR-RFQ-27 và ERR-AUTH-90; cả hai chỉ được nhắc có chủ đích trong Open Issues (dự phòng và ID cũ) |
| Open Issues | 11 OI của BRD và 13 OI-SRS đều đã đóng và có quyết định |
| Tách bước | SRS không chứa API, tên bảng hay thư viện. Công nghệ chỉ xuất hiện ở các mục CON của BRD, đúng quy ước |

**Độ phủ đề bài:** đề bài gồm 3 vai trò, các mục 4.1 (lô, mốc, QR), 4.2 (state machine, khóa bản ghi), 4.3 (pin, popup, đang mở cửa), 4.4 (image-centric, resize) và điều chỉnh GV-01. Mọi mục đều có BR Must và FR Must tương ứng. Phần chất lượng đặc tả cũng tốt: AC viết theo G-W-T và đo được, ma trận hiển thị 14 nhóm dữ liệu × 8 lớp người xem đầy đủ, các cặp thao tác xung đột được liệt kê để kiểm thử.

## B. Nên sửa trước 21/11 (hình thức, không đổi nghiệp vụ)

| # | Vấn đề | Đề xuất |
|---|---|---|
| B1 | BRD v1.2 và cả SRS v1.0 lẫn v1.1 ghi ngày **17/11/2026**, tức là ngày ở tương lai (hôm nay là 16/11) | Sửa thành ngày phát hành thật |
| B2 | Cả hai tài liệu ghi "Approved" nhưng không có bằng chứng phê duyệt (ai duyệt, ngày nào) | Thêm bảng ký duyệt gồm 3 dòng: Thắng, Trí, Huy và ngày duyệt |
| B3 | BRD OI-11 vẫn ghi "52 BR Must" (nay là 50). Tiêu đề cột của bảng OI ghi "Quyết định (v1.1)" nhưng OI-03 được đóng ở v1.2 | Sửa lời. Không cần tăng version |

## C. Rủi ro: chuyển sang bước Tasks / Design xử lý

| # | Rủi ro | Đề xuất |
|---|---|---|
| C1 | **Khối lượng.** Mỗi người có 30–35 FR Must, trong khoảng 12 ngày làm việc (22/11–7/12), tức khoảng 3 FR/ngày chưa tính kiểm thử | Ở `06-tasks.md`, đánh dấu một "lõi demo" (kịch bản 5.000 quạt từ Draft đến Delivered, QR, bản đồ, duyệt hộ) để làm trước. Nếu đến 30/11 vẫn chậm thì hạ một số Must xuống Should (ứng viên ở OI-SRS-12), có ghi changelog |
| C2 | **Gánh nặng kiểm thử do NFR đặt ra.** P01–P36 × 5 lớp người dùng (NFR-07.1); 112 ô ma trận (NFR-08.1); ST, L, A, mỗi dòng cần 1 ca thành công và 1 ca bị từ chối (NFR-16.1); mỗi cặp xung đột lặp ≥ 20 lần (NFR-10.1). Ngoài ra BO-08 cam kết 100% BR Must đạt AC | Viết bộ kiểm thử theo dạng bảng dữ liệu (table-driven), sinh ca tự động từ ma trận. Ưu tiên NFR-08.1 và NFR-10.1 vì đây là điểm sẽ bị hỏi khi vấn đáp |
| C3 | NFR-01.3 đòi kiểm thử tải với 20 người dùng đồng thời, và NFR-15.6 đòi kiểm thử với 10.000 bản ghi. Công cụ tải (k6, autocannon…) không có trong tech stack | Ghi ADR vào `04-design.md` nếu dùng công cụ, hoặc đo bằng script Vitest/Supertest chạy song song |
| C4 | NFR-06.4 yêu cầu đăng xuất hủy phiên ngay và khóa tài khoản thì phiên mất hiệu lực trong ≤ 1 phút. Nếu chỉ dùng JWT thuần thì không đạt | Kiểm tra `04-design.md` đã có danh sách thu hồi (denylist) trên Redis hoặc phiên lưu phía máy chủ chưa |
| C5 | NFR-05 cam kết hỗ trợ Safari iOS | Cần mượn 1 iPhone để thử, cùng lúc với đợt quét QR thử trước 10/12 (OI-09) |
| C6 | **Đường cụt đã chấp nhận** (OI-07, AS-17, AS-SRS-11). Nếu hộ bỏ việc, hoặc Artisan/Buyer bị khóa trong lúc sản xuất, thì phần việc kẹt ở In Production hoặc Handed Over, và yêu cầu không bao giờ tới Delivered. Admin không can thiệp được (BRULE-37) | Không sửa spec. Chuẩn bị câu trả lời khi vấn đáp; dữ liệu seed demo tránh rơi vào tình huống này |

## D. Việc tiếp theo

1. Sửa B1–B3 (khoảng 15 phút) rồi commit.
2. Chuyển C3 và C4 cho bước Design, trước khi đóng băng `openapi.yaml` và `schema.prisma` vào 21/11.
3. Chuyển C1 và C2 vào `06-tasks.md`.

---

## E. Phạm vi có quá lớn cho 3 sinh viên không?

**Có. Phạm vi lớn hơn sức làm khoảng 30–40%.** Phần lớn chức năng thì đề bài đều đòi; chỗ dư nằm ở **độ sâu** của từng chức năng chứ không ở danh sách chức năng.

### E1. Số liệu

| Chỉ số | vCraft | Đồ án web điển hình của 3 SV / 1 kỳ |
|---|---|---|
| FR Must | 100 | 30–50 |
| Màn hình | 46 | 15–25 |
| Mã lỗi nghiệp vụ | 121 | 20–40 |
| Thời gian code song song | khoảng 12 ngày làm việc (22/11–7/12), trùng lịch các môn khác | – |

Ước tính sức làm: khoảng 1,5–2 FR Must mỗi người mỗi ngày, đã gồm UI, API, test và tích hợp. Như vậy 3 người làm được khoảng **55–70 FR Must**, so với 100 FR Must đang có.

Ràng buộc quan trọng hơn cả là **buổi vấn đáp**: ai cũng phải giải thích được phần code của mình. Kể cả khi có AI sinh code, việc hiểu, tích hợp và sửa lỗi vẫn là điểm nghẽn.

### E2. Phần cốt lõi theo đề bài (giữ Must)

- **Hộ và sản phẩm:** showroom, sản phẩm kèm giá tham khảo, xem sản phẩm theo hộ hoặc theo phân loại.
- **Lô và QR:** lô kèm các mốc có ảnh, sinh QR, trang QR công khai.
- **Bản đồ:** hiện pin và popup, tính trạng thái đang mở cửa, bộ lọc.
- **Ảnh:** upload nhiều ảnh, resize thành 3 cỡ WebP.
- **Admin:** duyệt hoặc từ chối hộ, tin tức CRUD.
- **Luồng báo giá:** state machine Draft → Sent → Bidding → Accepted → In Production → Delivered. Báo giá kín. Chốt có khóa bản ghi gồm transaction và version (đây là "điểm ăn tiền" khi vấn đáp). Chia đơn cho nhiều hộ.

### E3. Phần làm vượt đề bài (ứng viên hạ xuống Should hoặc đơn giản hóa)

| Nhóm | Hiện tại | Đề xuất | Ước tiết kiệm |
|---|---|---|---|
| Khóa tài khoản | Khóa và mở khóa có hiệu ứng dây chuyền: ẩn showroom trong ≤ 1 phút, tự rút báo giá, hủy phiên (FR-ADM-09, FR-ADM-10, FR-BID-12) | Should. Nếu làm thì chỉ chặn đăng nhập | 3 FR |
| Bàn bạc | Kênh tin nhắn riêng cho từng báo giá, đếm số chưa đọc, đánh dấu đã đọc (FR-BID-09 … FR-BID-11) | Giữ 1 luồng bình luận đơn giản, bỏ chưa đọc | 1–2 FR |
| Báo giá | Gửi lại báo giá đã rút, xem lịch sử phiên bản (FR-BID-04, FR-BID-05) | Should. Vẫn **giữ cột version** vì cần cho khóa bản ghi | 2 FR |
| Phần việc | 4 trạng thái, có thêm Handed Over; cập nhật tiến độ; gắn và gỡ lô (FR-RFQ-16 … FR-RFQ-18) | Rút còn In Production → Delivered. Gắn lô giữ ở mức tối thiểu | 1–2 FR |
| Admin trên sàn | Hủy yêu cầu vi phạm, bảng điều phối, xem yêu cầu đã đóng (FR-RFQ-10, FR-RFQ-23, FR-RFQ-24) | Gộp thành 1 trang chỉ đọc | 2 FR |
| Hết hạn | Bộ kiểm tra định kỳ ≤ 15 phút (FR-RFQ-11) | Tính hạn khi có người truy cập (lazy), không cần chạy nền | độ phức tạp |
| Bảo mật nâng cao | Chống dò mật khẩu, giới hạn tần suất upload, tệp PDF kín (FR-AUTH-03, FR-MEDIA-06, FR-MEDIA-07) | Should | 3 FR |
| Thông báo | 18 loại | Còn khoảng 8 loại gắn với luồng báo giá và duyệt hộ | độ phức tạp |
| Ma trận hiển thị | 8 lớp người xem × 14 nhóm dữ liệu, mỗi ô có ca kiểm thử (NFR-08.1) | Giữ nguyên tắc "không trả dữ liệu ngoài quyền". Chỉ test các ô quan trọng: giá, danh tính hộ, CCCD | nhiều ngày test |
| NFR đo đạc | Kiểm thử tải 20 người dùng, 10.000 audit log, phủ toàn bộ ST, L, A, P | Chỉ giữ NFR-10 (xung đột) và NFR-01/02 (tốc độ trang, ảnh) | nhiều ngày test |
| Hạ tầng | Redis cho cache và rate-limit | Có thể bỏ Redis, cache trong bộ nhớ là đủ cho demo (cần ghi ADR) | 0,5–1 ngày |

Áp dụng hết bảng trên sẽ hạ được khoảng **20–25 FR Must**, còn khoảng 75–80. Mức này vẫn nặng nhưng khả thi nếu tuần 4 được dành trọn cho tích hợp.

Ngoài việc hạ Must, nên **nới AC**: với FR Must, chỉ bắt buộc luồng chính và 1–2 lỗi quan trọng nhất. Các mã lỗi còn lại hiện thông điệp chung.

### E4. Khuyến nghị

1. Phát hành **SRS v1.2** (và BRD v1.3 nếu hạ BR) chỉ để đổi MoSCoW. Giữ nguyên mọi ID, ghi changelog. Việc này phải xong **trước 21/11**, vì sau đó `openapi.yaml` và `schema.prisma` bị đóng băng. Schema vẫn nên giữ các cột cần cho bản đầy đủ (version, trạng thái), để làm thêm sau mà không cần mở PR sửa hợp đồng.
2. Ở `06-tasks.md`, sắp thứ tự sao cho **kịch bản demo "5.000 quạt in logo" chạy được từ đầu đến cuối vào khoảng 1/12**. Các việc Should chỉ làm sau mốc đó.

---

## F. Đã áp dụng (16/11/2026): SRS v1.2, BRD v1.3 (cả hai ở trạng thái Draft, chờ nhóm duyệt)

Bản trước khi sửa được sao lưu ngoài repo vì `docs/` chưa được commit.

**Kết quả:**
- **BRD:** 48 BR Must, 14 Should, 0 Could, 9 đã hủy.
- **SRS:** 89 FR Must (Thắng 26, Trí 33, Huy 30), 23 Should, 0 Could, 12 đã hủy; 44 SCR hiệu lực.
- **Kiểm tra lại:** ID nhất quán; mọi BR Must đều có FR Must; không FR hiệu lực nào dẫn tới BR đã hủy.

**Thay đổi so với đề xuất ở mục E:**
- **Giữ Must:** phần việc vẫn giữ trạng thái Handed Over, vì bỏ đi sẽ phải sửa state machine (ST-21) và schema, tốn hơn phần tiết kiệm được. Kênh bàn bạc và bảng điều phối (FR-RFQ-23) cũng giữ Must vì là quyết định [Chốt].
- **Should thay vì cắt:** FR-BID-12 (tự rút báo giá khi khóa hộ) chuyển sang Should cùng chức năng khóa, không cắt riêng.

**Downstream:** ✅ đã đồng bộ cùng ngày (04-design v1.1, openapi v1.1.0: 102 operation, schema: 26 model). Bảng dưới là danh sách việc đã làm; hợp đồng vẫn cần 2 người còn lại duyệt qua PR:

| File | Việc cần làm |
|---|---|
| `apps/api/prisma/schema.prisma` | Bỏ `model BatchCorrection` và quan hệ `corrections`; bỏ `enum NewsVisibility` / cột `News.visibility` (và index liên quan) |
| `docs/contracts/openapi.yaml` | Bỏ `/auth/password-reset/*`, `/admin/stats`, các endpoint quản lý danh mục của Admin, `/me/batches/{batchId}/corrections`; bỏ `ARTISAN_ONLY` trong mô tả tin tức / media; bỏ ERR-MEDIA-04 khỏi `uploadMedia`; bỏ `unreadMessageCount` (FR-BID-11); sửa `x-fr` tương ứng |
| `docs/04-design.md` | Bảng FR → operation (§ khoảng dòng 820–960), L4 `addBatchCorrection`, rate-limit tải tệp và đặt lại mật khẩu, cache 2 biến thể tin tức, OI-DES-05 (email), seed "lô Hoàn thành có đính chính". Thêm phần thiết kế cho NFR-18 … NFR-20 (design token, xử lý form, định tuyến) và tiêu chí 5, 9 (kiến trúc phân lớp, ORM) |
