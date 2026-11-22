# Đo hiệu năng – TASK-MEDIA-06 (lần 1, 21/11/2026; đo lại trang 22/11/2026)

Đo NFR-01.1, NFR-01.2, NFR-02.3 … 02.5, NFR-03.1, NFR-03.2 trên dữ liệu seed (TASK-SHOW-04, TASK-PROD-04: 52 showroom, 500 sản phẩm, 60 lô).

## 1. Cách đo

| Mục | Thiết lập |
|---|---|
| Mã nguồn | 22/11: `feat/show-TASK-SHOW-03` (#30) sau khi gộp `main` (637e552), tức `main` + SCR-02 / SCR-03. Lần 21/11: gộp tạm #35 + #33 |
| Web | Bản build production (`vite build` + `vite preview`), không dùng dev server |
| API, DB | `tsx src/server.ts` + PostgreSQL 16, Redis 7 từ `docker-compose.yml`, cùng máy |
| Mạng giả lập | Throttle trực tiếp qua CDP (`Network.emulateNetworkConditions`), 2 mức (biến `PERF_NETWORK`): **`devtools-slow4g`** = preset "Slow 4G" của Chrome DevTools, cũng là mức Lighthouse dùng ở chế độ devtools: RTT 562,5 ms, tải xuống 1,44 Mbps, tải lên 675 Kbps. **`lighthouse-sim`** = RTT 150 ms, 1,6 Mbps, 750 Kbps: thông số mặc định của Lighthouse cho chế độ *simulated*; áp trực tiếp qua CDP thì lạc quan hơn DevTools, chỉ dùng để so với lần 21/11. CPU chậm 4×; tắt cache |
| Màn hình | 360 × 740 px |
| Số lần | 3 lần mỗi trang, lấy giá trị giữa (NFR-01.1) |
| Script | `tools/perf/page-load.mjs`, chạy bằng `tools/perf/run.mjs` (Playwright không có trong `package.json`, cài tạm) |
| Lô đo NFR-01.2 | `CS-N8NJE-7VC8D`: lô duy nhất có 9 mốc × 2 ảnh trong seed #35 (design §10.1). Mã lô sinh ngẫu nhiên: seed lại thì tìm lô 9 mốc rồi đặt `PERF_TRACE_CODE` |

Lệnh chạy (web build production ở :4173, API ở :3000, seed đã nạp):

```bash
npm run build -w apps/web && npx -w apps/web vite preview --port 4173 &
npm i --no-save playwright-core@1.49.1 && npx playwright-core@1.49.1 install chromium
PERF_NETWORK=devtools-slow4g node tools/perf/run.mjs > slow4g.json
PERF_NETWORK=lighthouse-sim node tools/perf/run.mjs > sim.json
# Tìm lô 9 mốc sau khi seed lại:
# select b.code from "Batch" b join "BatchMilestone" m on m."batchId" = b.id group by b.code having count(*) = 9;
```

"Nội dung chính" = phần tử chỉ hiện khi đã có dữ liệu thật: thẻ hộ đầu tiên (SCR-02), thẻ sản phẩm đầu tiên (SCR-04), tiêu đề "Nhật ký sản xuất" (SCR-06, đã có tóm tắt hộ + thông tin lô + mốc đầu), tên hộ (SCR-03). Thời gian tính từ lúc bắt đầu điều hướng.

## 2. Kết quả trang (đo lại 22/11)

Giá trị giữa của 3 lần. NFR-01.1 / 01.2 xét cột "Nội dung chính"; NFR-02.5 xét "Ảnh đầu tiên" (ảnh bìa).

**Mức `devtools-slow4g` (preset Slow 4G của DevTools): không đạt**

| Trang | Nội dung chính | Ảnh đầu tiên | LCP | Ảnh màn đầu | Chỉ tiêu | Kết quả |
|---|---|
| NFR-02.4: 100 % ảnh danh sách là thumbnail | Đạt (SCR-02, SCR-04 chỉ tải `thumb.webp`) |
| NFR-02.4: tổng ảnh màn đầu ≤ 1 MB | Đạt (lớn nhất 136 KB, SCR-03 ở Slow 4G) |
| NFR-02.4: ảnh ngoài màn hình chưa tải | Đạt sau §4 (chỉ tải trước trong lề 200 px dưới màn hình) |
| NFR-02.5: thumbnail đầu ≤ 1,5 s sau khi khung trang hiện | Đạt ở cả 2 mức (Slow 4G: SCR-02 0,38 s, SCR-04 0,72 s sau thẻ đầu) |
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
| (22/11) Chunk của trang công khai chỉ tải sau khi bundle chính chạy xong, thêm 1 vòng khoảng 0,6 s trước khi gọi API | SCR-02 … 06 import thẳng vào bundle chính (+7 KB gzip). **PR #47** | Slow 4G, nội dung chính: SCR-02 4,13 → 3,5–3,6 s; SCR-04 4,40 → 3,7–3,8 s; SCR-06 3,91 → 3,6 s; SCR-03 4,13 → 3,6–3,7 s |
| (22/11, đã bỏ) Tự host font, có / không preload | Chậm hơn: 8 tệp font cùng origin chiếm hết 6 kết nối HTTP/1.1 của `vite preview`, API phải xếp hàng; preload tranh băng thông với JS. Đo lại trên nginx HTTP/2 | – |

## 5. Còn lại

- SCR-10 (sàn yêu cầu), NFR-01.3 phần RFQ / BID (chốt 20 báo giá ≤ 2 s) và thao tác ghi: đo khi API của Huy merge.
- NFR-01.2 phần "quét QR trên 2 điện thoại thật": làm khi có bản demo trên VPS.
- **Ở mức Slow 4G của DevTools, cả 4 trang chưa đạt (cần nhóm chốt).** Đề xuất theo thứ tự hiệu quả, dựa trên §2b:
  1. ~~Bỏ tải lười trang công khai~~: đã làm ở #47, còn khoảng 3,6 s.
  2. Cho dữ liệu tải song song với JS: script inline nhỏ trong `index.html` gọi sẵn API của trang theo `location.pathname`, `useLoad` dùng lại promise đó. Theo waterfall có thể còn khoảng 2,5 s. Sửa `index.html` + `shared/api` (khung của Thắng): **cần nhóm chốt**.
  3. Font: chỉ thử lại tự host khi chạy sau nginx HTTP/2 (xem §4).
  4. SCR-03: dùng bản medium cho ảnh bìa ở màn hình nhỏ.
