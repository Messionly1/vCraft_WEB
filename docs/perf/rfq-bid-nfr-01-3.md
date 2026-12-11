# NFR-01.3 — Đo API RFQ/BID cục bộ, 10/12/2026

## Điều kiện đo

| Mục | Thiết lập |
|---|---|
| Mã nguồn | `ede4c883` (`origin/main` lúc bắt đầu đo), script trên nhánh `perf/rfq-bid-nfr-01-3` |
| Máy | Windows, Intel Core i5-12450H, 8 nhân / 12 luồng, Node 20.20.2 |
| API | `tsx src/server.ts`, chế độ development, HTTP `127.0.0.1:3100` |
| Dữ liệu | PostgreSQL 16, database riêng `vcraft_perf_rfq_bid` trong container test; Redis 7, DB 1; migrate và `seed --perf` (57 hộ, bộ RFQ/BID demo). Không đụng database development, production hoặc demo |
| Công cụ | `tools/perf/rfq-bid.mjs`, Node `fetch` và `performance.now()`; đo từ trước gửi request đến khi đọc xong JSON. Không xử lý ảnh |
| Tải | Mỗi dòng đọc/ghi: 20 request gửi đồng thời, một lượt sau một lần làm nóng. p50/p95 theo nearest rank, `max` là lớn nhất. Lỗi là HTTP khác mã thành công mong đợi |
| Chốt | Một yêu cầu Sent có 20 báo giá Submitted từ 20 hộ khác nhau; chốt cả 20, sinh 20 phần việc. Một lượt, nên p50/p95 chỉ là chính thời gian lượt đó, chưa có ý nghĩa thống kê |

Chạy API và script với `DATABASE_URL` trỏ đúng database riêng; đặt `REDIS_URL=redis://127.0.0.1:16380/1`, `PORT=3100`, `PERF_API=http://127.0.0.1:3100/api/v1` và `PERF_DEMO_PASSWORD` của seed. Script **ghi dữ liệu** và chỉ dùng một lần trên database mới seed.

## Kết quả

| Thao tác | Số lượt | p50 | p95 | Max | Lỗi | Ngưỡng | Kết quả |
|---|---:|---:|---:|---:|---:|---:|---|
| GET `/quote-requests` Guest | 20 | 26 ms | 27 ms | 27 ms | 0/20 | 500 ms | PASS |
| GET `/quote-requests` Artisan | 20 | 109 ms | 122 ms | 122 ms | 0/20 | 500 ms | PASS |
| GET `/quote-requests/{id}` Buyer | 20 | 59 ms | 61 ms | 62 ms | 0/20 | 500 ms | PASS |
| GET `/quote-requests/{id}/bids` Buyer | 20 | 62 ms | 65 ms | 66 ms | 0/20 | 500 ms | PASS |
| GET `/me/quote-requests` Buyer | 20 | 61 ms | 67 ms | 68 ms | 0/20 | 500 ms | PASS |
| GET `/me/bids` Artisan | 20 | 51 ms | 54 ms | 56 ms | 0/20 | 500 ms | PASS |
| POST `/quote-requests` tạo nháp, cùng Buyer | 20 | 155 ms | 181 ms | 184 ms | 0/20 | 1.000 ms | PASS |
| POST `/quote-requests/{id}/bids`, 20 hộ cùng một yêu cầu | 20 | 746 ms | **1.239 ms** | 1.270 ms | 0/20 | 1.000 ms | **FAIL** |
| POST `/quote-requests/{id}/accept`, chọn 20 báo giá | 1 | 628 ms | 628 ms | 628 ms | 0/1 | 2.000 ms | PASS |

## Đo đối chiếu tranh chấp khóa

Chạy `tools/perf/rfq-bid-compare.mjs` trên **cùng database perf** và cùng API. Công cụ tạo RFQ riêng qua API, đăng hợp lệ, làm nóng đường gửi báo giá, sau đó gửi 20 request song song. Nhóm A: 20 Artisan gửi vào **một** RFQ. Nhóm B: cùng 20 Artisan, mỗi người gửi vào **một RFQ riêng**. Sau đó chuẩn bị ba RFQ độc lập, mỗi RFQ có đúng 20 báo giá Submitted, chốt cả 20 và kiểm tra mỗi lần sinh 20 phần việc. Mọi dữ liệu ghi chỉ nằm trong database perf. API chạy cùng cấu hình như trên.

NFR-01.3 yêu cầu **“Đo bằng bộ kiểm thử API gửi 20 yêu cầu song song trên dữ liệu demo; không cần công cụ kiểm thử tải riêng”** (`docs/03-SRS.md`, NFR-01.3). Điều kiện này không nói 20 request phải cùng một RFQ hoặc phải vào các RFQ độc lập. Hai nhóm dưới đây là hai cách diễn giải cần báo cáo riêng. RFQ đo đối chiếu và RFQ chốt là **fixture tạo thêm trên database perf đã seed dữ liệu demo**, không phải bản ghi thuộc 26 RFQ demo ban đầu; vì thế kết quả này chưa thay cho đo nghiệm thu trên môi trường cuối.

| Thao tác | Số lượt | p50 | p95 | Max | Lỗi | Ngưỡng | Kết quả |
|---|---:|---:|---:|---:|---:|---:|---|
| Gửi báo giá, 20 hộ cùng RFQ, không bật log chờ khóa | 20 | 746 ms | **1.239 ms** | 1.270 ms | 0/20 | 1.000 ms | **FAIL** |
| Gửi báo giá, 20 hộ cùng RFQ, bật `log_lock_waits` | 20 | 1.673 ms | **2.737 ms** | 2.848 ms | 0/20 | 1.000 ms | **FAIL** |
| Gửi báo giá, 20 hộ vào 20 RFQ khác nhau | 20 | 433 ms | 481 ms | 481 ms | 0/20 | 1.000 ms | PASS |
| Chốt 20 báo giá trên ba fixture độc lập | 3 | 691 ms | 696 ms | 696 ms | 0/3 | 2.000 ms | PASS |

Để quan sát chờ khóa, lượt 2.737 ms được đo trên database perf với `log_lock_waits=on` và `deadlock_timeout=10ms` cho role `vcraft`. Cửa sổ đo nhóm A (`13:29:56.699–13:29:59.678 UTC`) ghi **180 lượt chờ rồi nhận khóa trên 17 backend PID**, trong đó 161 lượt là `AccessExclusiveLock` trên tuple của bảng `QuoteRequest` (OID 18701). Mỗi sự kiện chờ tối đa 238 ms; cộng theo PID, p50 là 1.534 ms và p95 là 2.264 ms. Cửa sổ nhóm B (`13:29:59.678–13:30:00.213 UTC`) không có sự kiện chờ khóa nào vượt 10 ms. Các tổng theo PID là chỉ báo, **không phải thời gian chờ chính xác của từng HTTP request** vì log không có request ID. Log được lấy từ `docker logs` theo đúng hai cửa sổ thời gian.

`submitBid` đi qua `withRequestAndUserLock`, hàm này khóa dòng `QuoteRequest` bằng `FOR UPDATE`; khi 20 request cùng RFQ, chúng phải tuần tự qua dòng này. Cả lượt không bật log (p95 1.239 ms) và lượt bật `log_lock_waits` (p95 2.737 ms) đều vượt ngưỡng 1.000 ms, nên cả hai là **FAIL**. Log cho thấy có tranh chấp trên một RFQ; tuy nhiên, hai lượt chạy theo thứ tự A rồi B, không đảo thứ tự, và số liệu không tách chính xác thời gian SQL, network, xử lý transaction hay chi phí logging. Chưa đủ bằng chứng để quy toàn bộ chênh lệch giữa hai p95 cho logging hoặc định lượng riêng tác động đó.

**Kết luận tối ưu:** Chưa có cơ sở để thay locking, transaction hoặc tối ưu application code ngay: tải 20 RFQ độc lập và ba lần chốt 20 báo giá đều dưới ngưỡng; khóa cùng RFQ bảo vệ bất biến FR-RFQ-14. Tuy vậy, **không được ghi NFR-01.3 là PASS toàn phần** vì hai lượt 20 báo giá vào cùng RFQ đều vượt ngưỡng ghi. SRS quy định 20 request song song trên dữ liệu demo nhưng không nói các request phải nhắm cùng một RFQ. Cần thống nhất điều kiện nghiệm thu này với nhóm. Nếu phải đạt ngưỡng cả với 20 ghi cùng RFQ, bước tiếp là gắn thời gian chờ khóa với từng request và lập profile transaction, rồi cân nhắc giảm thời gian giữ khóa; mọi thay đổi sau đó phải giữ 220/220 ca đồng thời.

Đây là **kết quả cục bộ**, không phải kết quả nghiệm thu trên VPS. Trên môi trường triển khai cuối cần đo lại các thao tác đọc, ghi cùng RFQ, ghi khác RFQ và chốt 20 báo giá bằng cùng quy mô dữ liệu, ghi p50/p95/max/tỷ lệ lỗi, cấu hình máy và commit triển khai.
