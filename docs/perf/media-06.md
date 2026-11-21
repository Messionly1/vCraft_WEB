# Đo hiệu năng – TASK-MEDIA-06 (lần 1, 21/11/2026)

Đo NFR-01.1, NFR-01.2, NFR-02.3 … 02.5, NFR-03.1, NFR-03.2 trên dữ liệu seed (TASK-SHOW-04, TASK-PROD-04: 52 showroom, 500 sản phẩm, 60 lô).

## 1. Cách đo

| Mục | Thiết lập |
|---|---|
| Mã nguồn | Gộp tạm các nhánh chưa merge: `feat/show-TASK-SHOW-04` (#35, gồm #16, #18, #21, #22, #26, #30) + `feat/prod-TASK-PROD-03-web` (#33, gồm #27, #28) |
| Web | Bản build production (`vite build` + `vite preview`), không dùng dev server |
| API, DB | `tsx src/server.ts` + PostgreSQL 16, Redis 7 từ `docker-compose.yml`, cùng máy |
| Mạng giả lập | "Slow 4G" của Lighthouse: RTT 150 ms, tải xuống 1,6 Mbps, tải lên 750 Kbps; CPU chậm 4×; tắt cache |
| Màn hình | 360 × 740 px |
| Số lần | 3 lần mỗi trang, lấy giá trị giữa (NFR-01.1) |
| Script | `tools/perf/page-load.mjs` (Playwright) |

"Nội dung chính" = phần tử chỉ hiện khi đã có dữ liệu thật: thẻ hộ đầu tiên (SCR-02), thẻ sản phẩm đầu tiên (SCR-04), tiêu đề "Nhật ký sản xuất" (SCR-06, đã có tóm tắt hộ + thông tin lô + mốc đầu), tên hộ (SCR-03). Thời gian tính từ lúc bắt đầu điều hướng.

## 2. Kết quả trang (sau tối ưu ở §4)

| Trang | Nội dung chính | Ảnh đầu tiên | LCP | Ảnh màn đầu | Chỉ tiêu | Kết quả |
|---|---|---|---|---|---|---|
| SCR-02 danh bạ hộ | 1,80 s | 2,15 s | 2,16 s | 4 thumb, 23 KB | NFR-01.1 ≤ 3 s | Đạt |
| SCR-04 sản phẩm | 2,38 s | 2,47 s | 2,68 s | 4 thumb, 17 KB | NFR-01.1 ≤ 3 s | Đạt |
| SCR-06 trang QR | 1,80 s | 2,59 s | 2,75 s | 1 large + 1 thumb, 57 KB | NFR-01.2 ≤ 3 s; ảnh bìa ≤ 3 s | Đạt |
| SCR-03 showroom | 2,24 s | 2,93 s | 2,96 s | 1 large + 3 medium + 1 thumb, 123 KB | NFR-02.5 ảnh bìa ≤ 3 s | Đạt (sát) |
| SCR-10 sàn yêu cầu | – | – | – | – | NFR-01.1 | **Chưa đo**: trang của Huy chưa có |

| Chỉ tiêu | Kết quả |
|---|---|
| NFR-02.4: 100 % ảnh danh sách là thumbnail | Đạt (SCR-02, SCR-04 chỉ tải `thumb.webp`) |
| NFR-02.4: tổng ảnh màn đầu ≤ 1 MB | Đạt (lớn nhất 123 KB) |
| NFR-02.4: ảnh ngoài màn hình chưa tải | Đạt sau §4 (chỉ tải trước trong lề 200 px dưới màn hình) |
| NFR-02.5: thumbnail đầu ≤ 1,5 s sau khi khung trang hiện | Đạt (SCR-02: 0,35 s; SCR-04: 0,1 s sau thẻ đầu) |
| NFR-03.2: 0 yêu cầu ảnh gốc | Đạt (0 trên cả 4 trang) |

## 3. Ảnh và xử lý ảnh

| Chỉ tiêu | Đo | Kết quả |
|---|---|---|
| NFR-02.3 thumb trung bình ≤ 40 KB, không ảnh nào > 80 KB | 5,2 KB trung bình, lớn nhất 6,3 KB (40 ảnh seed) | Đạt |
| NFR-02.3 medium ≤ 150 KB | 21,8 KB trung bình | Đạt |
| NFR-02.3 large ≤ 400 KB | 51,3 KB trung bình | Đạt |
| NFR-03.1 1 ảnh 10 MB ≤ 5 s | 0,41 s | Đạt |
| NFR-03.1 10 ảnh × 10 MB ≤ 30 s | 1,88 s | Đạt |

- Ảnh seed là ảnh tổng hợp, nén tốt hơn ảnh chụp. **Đo lại NFR-02.3 khi thay bằng bộ ảnh chụp thật.**
- NFR-03.1 đo bằng cách gọi thẳng `uploadFiles` (pool 3 tệp, Sharp sinh 3 phiên bản) với JPEG 4000 × 3000, 9,4 MB, trên máy 20 nhân. VPS demo ít nhân hơn nhiều: **đo lại trên VPS** (TASK-SYS-05). Chưa đo qua HTTP vì API đăng nhập (#10) chưa merge.

## 3b. Thời gian phản hồi API đọc (NFR-01.3, phần của Trí)

20 yêu cầu song song mỗi thao tác, dữ liệu seed, API chạy cùng máy (gộp tạm AUTH #10 để đăng nhập). Script: `tools/perf/api-reads.mjs`. Chỉ tiêu: 95 % ≤ 500 ms.

| Thao tác | p50 | p95 | Kết quả |
|---|---|---|---|
| `listShowrooms` | 34 ms | 42 ms | Đạt |
| `getShowroom` | 25 ms | 41 ms | Đạt |
| `listProducts` / tìm kiếm | 7 / 12 ms | 9 / 14 ms | Đạt |
| `getProduct` | 6 ms | 6 ms | Đạt |
| `getBatchTrace` | 6 ms | 9 ms | Đạt |
| `getMyShowroom` | 35 ms | 48 ms | Đạt |
| `listMyProducts` / `listMyBatches` / `getMyBatch` | 31 / 28 / 32 ms | 35 / 49 / 38 ms | Đạt |

Chưa đo thao tác ghi (cần dữ liệu riêng để không làm bẩn seed) và các thao tác RFQ / BID (của Huy).

## 4. Đã tối ưu

| Vấn đề (lần đo đầu) | Sửa | Trước → sau |
|---|---|---|
| `loading="lazy"` của Chrome trên mạng chậm vẫn tải ảnh cách màn hình tới ~2.500 px: trang QR tải thêm 5 ảnh ngoài màn hình (vi phạm NFR-02.4), tranh băng thông với ảnh bìa | `ImageFrame` chỉ gắn `<img>` công khai khi khung ảnh cách màn hình ≤ 200 px (IntersectionObserver); ảnh `priority` và ảnh kín giữ nguyên. Commit trên #27 | LCP SCR-06: 3,29 s → 2,75 s; SCR-04 gắn 4 ảnh thay vì 24 |
| SCR-03 tải chunk bản đồ Leaflet (~50 KB gzip) và ô bản đồ ngay từ đầu dù bản đồ nằm dưới màn hình | Chỉ render `ShowroomMap` khi khối bản đồ cách màn hình ≤ 400 px. Commit trên #30 | LCP SCR-03: 3,23 s → 2,90 s |

## 5. Còn lại

- SCR-10 (sàn yêu cầu), NFR-01.3 phần RFQ / BID (chốt 20 báo giá ≤ 2 s) và thao tác ghi: đo khi API của Huy merge.
- NFR-01.2 phần "quét QR trên 2 điện thoại thật": làm khi có bản demo trên VPS.
- SCR-03 còn sát ngưỡng (2,9 s). Nếu tăng nội dung màn đầu, cân nhắc: tự host font (hiện tải ~10 tệp woff2 từ Google Fonts cùng lúc với ảnh bìa), hoặc dùng bản medium cho ảnh bìa ở màn hình nhỏ.
