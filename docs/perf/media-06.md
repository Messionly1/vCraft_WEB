# Đo hiệu năng – TASK-MEDIA-06 (lần 1, 21/11/2026; đo lại trang 22/11/2026)

Đo NFR-01.1, NFR-01.2, NFR-02.3 … 02.5, NFR-03.1, NFR-03.2 trên dữ liệu seed (TASK-SHOW-04, TASK-PROD-04: 52 showroom, 500 sản phẩm, 60 lô).

## 1. Cách đo

| Mục | Thiết lập |
|---|---|
| Mã nguồn | 22/11: `feat/show-TASK-SHOW-03` (#30) sau khi gộp `main` (637e552), tức `main` + SCR-02 / SCR-03. Lần 21/11: gộp tạm #35 + #33 |
| Web | Bản build production (`vite build` + `vite preview`), không dùng dev server |
| API, DB | `tsx src/server.ts` + PostgreSQL 16, Redis 7 từ `docker-compose.yml`, cùng máy |
| Mạng giả lập | **4G = Lighthouse mobile: RTT 150 ms, tải xuống 1,6 Mbps (1,6 × 1.024 Kbps), tải lên 750 Kbps.** Nhóm chốt 22/11: tài liệu chỉ ghi "4G", lấy thông số Lighthouse mobile làm chuẩn. Throttle trực tiếp qua CDP, mức mặc định `4g-lighthouse` của script. Mức tham khảo `devtools-slow4g` (preset "Slow 4G" của DevTools, tức "Fast 3G" cũ: RTT 562,5 ms) chỉ ghi ở §2c. CPU chậm 4×; tắt cache |
| Màn hình | 360 × 740 px |
| Số lần | 3 lần mỗi trang, lấy giá trị giữa (NFR-01.1) |
| Script | `tools/perf/page-load.mjs`, chạy bằng `tools/perf/run.mjs` (Playwright không có trong `package.json`, cài tạm) |
| Lô đo NFR-01.2 | `CS-N8NJE-7VC8D`: lô duy nhất có 9 mốc × 2 ảnh trong seed #35 (design §10.1). Mã lô sinh ngẫu nhiên: seed lại thì tìm lô 9 mốc rồi đặt `PERF_TRACE_CODE` |

Lệnh chạy (web build production ở :4173, API ở :3000, seed đã nạp):

```bash
npm run build -w apps/web && npx -w apps/web vite preview --port 4173 &
npm i --no-save playwright-core@1.49.1 && npx playwright-core@1.49.1 install chromium
node tools/perf/run.mjs > 4g.json                                  # mức chuẩn
PERF_NETWORK=devtools-slow4g node tools/perf/run.mjs > slow4g.json  # tham khảo
# Tìm lô 9 mốc sau khi seed lại:
# select b.code from "Batch" b join "BatchMilestone" m on m."batchId" = b.id group by b.code having count(*) = 9;
```

"Nội dung chính" = phần tử chỉ hiện khi đã có dữ liệu thật: thẻ hộ đầu tiên (SCR-02), thẻ sản phẩm đầu tiên (SCR-04), tiêu đề "Nhật ký sản xuất" (SCR-06, đã có tóm tắt hộ + thông tin lô + mốc đầu), tên hộ (SCR-03). Thời gian tính từ lúc bắt đầu điều hướng.

## 2. Kết quả trang (mức 4G chuẩn, đo lại 22/11)

Mã nguồn `main` + #30 (637e552). 2 lượt × 3 lần, mỗi ô ghi giá trị giữa của lượt 1 / lượt 2. NFR-01.1 / 01.2 xét cột "Nội dung chính"; NFR-02.5 xét "Ảnh đầu tiên" (ảnh bìa).

| Trang | Nội dung chính | Ảnh đầu tiên | LCP | Ảnh màn đầu | Chỉ tiêu | Kết quả |
|---|---|---|---|---|---|---|
| SCR-02 danh bạ hộ | 2,12 / 2,27 s | 2,34 / 2,32 s | 2,31 / 2,32 s | 4 thumb, 23 KB | NFR-01.1 ≤ 3 s | Đạt |
| SCR-04 sản phẩm | 2,79 / 2,60 s | 3,15 / 2,86 s | 3,33 / 3,08 s | 4 thumb, 17 KB | NFR-01.1 ≤ 3 s | Đạt (sát) |
| SCR-06 trang QR | 2,05 / 1,89 s | 2,72 / 2,68 s | 2,93 / 2,89 s | 1 large + 1 thumb, 57 KB | NFR-01.2 ≤ 3 s; ảnh bìa ≤ 3 s | Đạt |
| SCR-03 showroom | 2,42 / 2,35 s | 3,07 / 3,01 s | 3,10 / 3,04 s | 1 large + 3 medium + 1 thumb, 124 KB | NFR-02.5 ảnh bìa ≤ 3 s | **Vượt nhẹ**; sửa ở #50 (§4) |

So với lần 21/11 (nội dung chính 1,80 / 2,38 / 1,80 / 2,24 s), lần này chậm hơn khoảng 0,1–0,4 s. Lý do: băng thông đúng hằng số Lighthouse, mã nguồn mới hơn (logo SVG trên thanh điều hướng, `AuthProvider`), và máy đo có tải nền. Trên máy này, số đo dao động khoảng ± 0,3 s giữa các lượt.

SCR-10 (sàn yêu cầu): **chưa đo**, trang của Huy chưa có.

| Chỉ tiêu | Kết quả |
|---|---|
| NFR-02.4: 100 % ảnh danh sách là thumbnail | Đạt (SCR-02, SCR-04 chỉ tải `thumb.webp`) |
| NFR-02.4: tổng ảnh màn đầu ≤ 1 MB | Đạt (lớn nhất 124 KB, SCR-03; sau #50 là 71 KB) |
| NFR-02.4: ảnh ngoài màn hình chưa tải | Đạt sau §4 (chỉ tải trước trong lề 200 px dưới màn hình) |
| NFR-02.5: thumbnail đầu ≤ 1,5 s sau khi khung trang hiện | Đạt (SCR-02: 0,2 s; SCR-04: 0,3 s sau thẻ đầu) |
| NFR-03.2: 0 yêu cầu ảnh gốc | Đạt (0 trên cả 4 trang) |

### 2b. Waterfall SCR-02 ở mức Slow 4G (tham khảo, để thấy chuỗi tải nối tiếp)

| Bắt đầu → xong | Tài nguyên |
|---|---|
| 0 → 0,88 s | HTML |
| 0,89 → 2,03 s | CSS Google Fonts, 6 chunk JS (lớn nhất `react-dom` 42 KB) |
| 2,07 → 2,68 s | Chunk trang `ShowroomDirectoryPage` (tải lười, chỉ bắt đầu khi bundle chính chạy xong) |
| 2,71 → 4,27 s | 9 tệp font woff2, tổng khoảng 170 KB, tải cùng lúc với API |
| 2,81 → 4,00 s | `/showrooms`, `/categories`, `/process-stages` |
| 4,23 → 4,99 s | 4 thumbnail |

Chuỗi nối tiếp HTML → bundle → chunk trang → API → ảnh có 5 bước. Ở RTT 562,5 ms mỗi bước tốn ít nhất 0,6 s; ở 4G (150 ms) khoảng 0,15–0,3 s. Font chiếm băng thông đúng lúc gọi API.

### 2c. Tham khảo: mức `devtools-slow4g` (không phải chuẩn)

| Trang | Nội dung chính | Ảnh đầu tiên | LCP |
|---|---|---|---|
| SCR-02 | 4,13 s | 4,51 s | 4,52 s |
| SCR-04 | 4,40 s | 5,12 s | 5,34 s |
| SCR-06 | 3,91 s | 4,79 s | 5,01 s |
| SCR-03 | 4,13 s | 5,44 s | 5,46 s |

Ghi lại để biết khoảng dư khi mạng thật chậm hơn 4G.

### 2d. Đo lại 24/11 với seed xưởng thật (#81)

Mã nguồn `main` cc77b13: gồm seed ảnh thật (#81) và sàn yêu cầu của Huy. Cách đo giống §1 (4G Lighthouse, CPU 4×, 360 × 740, bản build production). Đo 2 lượt × 3 lần, mỗi ô ghi giá trị giữa lượt 1 / lượt 2. Chạy `page-load.mjs` qua trình duyệt Chromium có sẵn thay cho `run.mjs`, dùng cùng thông số mạng. Dữ liệu: `PERF_TRACE_CODE=CS-ETCJM-DZMT5` (lô K2 9 mốc × 2 ảnh), `PERF_SHOWROOM_SLUG=quat-chang-son-co-tuan`.

| Trang | Nội dung chính | Ảnh đầu tiên | LCP | Ảnh màn đầu | Chỉ tiêu | Kết quả |
|---|---|---|---|---|---|---|
| SCR-02 danh bạ hộ | 1,67 / 1,85 s | 2,32 / 2,34 s | 2,58 / 2,56 s | 2 thumb, 25 KB | NFR-01.1 ≤ 3 s | Đạt |
| SCR-04 sản phẩm | 2,19 / 2,41 s | 2,74 / 2,79 s | 3,00 / 3,02 s | 1 thumb, 17 KB | NFR-01.1 ≤ 3 s | Đạt |
| SCR-06 trang QR (lô K2) | 1,80 / 1,91 s | 2,30 / 2,39 s | 2,91 / 2,92 s | 1 thumb + 1 medium, 42 KB | NFR-01.2 ≤ 3 s; ảnh bìa ≤ 3 s | Đạt |
| SCR-03 showroom Cô Tuấn | 1,31 / 1,34 s | 2,59 / 2,58 s | 2,85 / 2,82 s | 1 medium, 37 KB | NFR-02.5 ảnh bìa ≤ 3 s | **Đạt** (22/11 vượt nhẹ, 3,01 s) |
| SCR-10 sàn yêu cầu (lần đầu) | 1,88 / 1,91 s | – (không có ảnh) | 1,48 / 1,47 s | 0 | NFR-01.1 ≤ 3 s | Đạt |

- Ảnh thật (JPEG gốc ≤ 2.000 px) vẫn qua pipeline Sharp, nên ảnh trên trang chỉ là WebP thumb / medium. Ảnh màn đầu nhẹ hơn lần 22/11 (SCR-03: 71 → 37 KB). NFR-03.2: 0 yêu cầu ảnh gốc trên cả 5 trang.
- SCR-04 vẫn là trang sát ngưỡng nhất: LCP khoảng 3,0 s, nhưng nội dung chính 2,2–2,4 s. Chỉ tiêu NFR-01.1 xét nội dung chính (§1), nên đạt.
- SCR-01 trang chủ: chưa đo, vì #74 chưa merge. Khi đo, thêm `{ path: '/', main: 'a[href^="/showroom/"]' }` vào `page-load.mjs`.

### 2e. Đo qua HTTPS (Cloudflare Tunnel, 03/12)

Bản demo nhóm chạy qua Cloudflare Tunnel tạm (`*.trycloudflare.com`, cấu hình #98), HTTPS thật, máy chủ đặt ở laptop của Thắng. Bundle web `index-DIrVT9oK.js` trùng bản build của `main` (từ `844f1f9` đến `208d72f` không đổi `apps/web/src`). Cách đo giống §1 (4G Lighthouse, CPU 4×, 360 × 740, tắt cache, `page-load.mjs` qua `run.mjs`, thêm SCR-01). Đo từ máy Trí, 3 lượt × 3 lần, mỗi ô ghi trung vị lượt 1 / 2 / 3. Dữ liệu: lô K2 `CS-3NTS9-6QWCG` (9 mốc × 2 ảnh), showroom `quat-chang-son-co-tuan`.

| Trang | Nội dung chính | Ảnh đầu tiên | LCP | Ảnh màn đầu | Chỉ tiêu | Kết quả |
|---|---|---|---|---|---|---|
| SCR-01 trang chủ | 2,23 / 3,69 / 1,68 s | 2,92 / 3,93 / 2,91 s | 3,00 / 3,80 / 2,96 s | 2 ảnh, 48 KB | NFR-01.1 ≤ 3 s | Đạt (trung vị 3 lượt 2,23 s; lượt 2 xem ghi chú) |
| SCR-02 danh bạ hộ | 1,61 / 1,76 / 1,71 s | 2,35 / 2,61 / 2,55 s | 2,59 / 2,93 / 2,88 s | 2 thumb, 25 KB | NFR-01.1 ≤ 3 s | Đạt |
| SCR-04 sản phẩm | 1,81 / 1,65 / 2,20 s | 2,85 / 2,73 / 2,77 s | 3,15 / 3,04 / 3,10 s | 1 thumb, 17 KB | NFR-01.1 ≤ 3 s | Đạt |
| SCR-06 trang QR (lô K2) | 2,22 / 2,23 / 2,22 s | 2,66 / 2,28 / 2,65 s | 3,35 / 3,02 / 3,41 s | 2 ảnh, 42 KB | NFR-01.2 ≤ 3 s; ảnh bìa ≤ 3 s | Đạt |
| SCR-03 showroom Cô Tuấn | 1,59 / 1,75 / 1,73 s | 2,54 / 2,67 / 2,70 s | 2,80 / 2,94 / 2,99 s | 1 medium, 37 KB | NFR-02.5 ảnh bìa ≤ 3 s | Đạt |
| SCR-10 sàn yêu cầu | 2,09 / 2,38 / 1,64 s | – (không có ảnh) | 2,07 / 2,27 / 1,59 s | 0 | NFR-01.1 ≤ 3 s | Đạt |

- Lần chạy chậm (3,4–4,8 s) gần như luôn là lần đầu của mỗi trang trong một lượt, rải ở nhiều trang (SCR-01, 06, 10), lần 2 và 3 về 1,6–2,5 s. Trung vị 3,69 s của SCR-01 lượt 2 có hai lần chậm (3,82 / 2,47 / 3,69 s) và không lặp lại ở lượt 3 (3,43 / 1,63 / 1,68 s). TTFB API qua tunnel (`curl`, 6 lần): lần đầu 0,43–0,58 s, sau đó 0,21–0,35 s; cục bộ dưới 0,05 s (§3b). Phần dao động đến từ tunnel tạm (không có SLA), không phải từ trang.
- NFR-02.5 xét cột "Ảnh đầu tiên" (ảnh bìa, như §2 và §2d): SCR-06 2,28–2,66 s, SCR-03 2,54–2,70 s, đều ≤ 3 s. LCP SCR-06 (3,02–3,41 s) muộn hơn ảnh bìa khoảng 0,7–0,8 s, tức phần tử LCP là phần tử hiện sau ảnh bìa; script chưa ghi phần tử LCP là gì. LCP SCR-04 cũng khoảng 3,0–3,2 s. Chỉ tiêu xét nội dung chính và ảnh bìa (§1), nên đạt, nhưng SCR-04, SCR-06 là hai trang sát ngưỡng nhất nếu VPS chậm hơn tunnel; SCR-03 ảnh bìa lớn nhất 2,70 s, cũng còn ít khoảng dư.
- NFR-03.2: 0 yêu cầu ảnh gốc trên cả 6 trang.
- **NFR-03.1 (upload 10 MB) không đo qua tunnel:** kết quả sẽ phụ thuộc đường lên của máy đo và ghi ảnh rác vào DB demo. Nhóm chốt 03/12 dùng kết quả đo qua HTTP trên máy Trí ngày 02/12 (§3).
- **Quét QR in (03/12, 21:15):** in mã K2 `CS-3NTS9-6QWCG` cỡ 2 × 2 cm (tính cả viền trắng), quét bằng 2 iPhone (ứng dụng Camera, ứng dụng Máy quét mã) và 1 Android (Samsung Internet, 21:19): cả ba mở đúng SCR-06 của lô qua HTTPS, có tên hộ "Quạt Chàng Sơn – Cô Tuấn". Samsung Internet tự ép giao diện tối lên trang, chữ vẫn đọc rõ. Bấm giờ theo video quay màn hình iPhone (ứng dụng Camera mở Chrome, Wi-Fi, Chrome đang tắt; đọc từng khung 0,1 s): nhận mã 3,4 s → Chrome khởi động 4,3 s → bắt đầu tải trang 6,3 s → tên hộ và tóm tắt 8,4 s → ảnh bìa 8,6 s. Quét tới nội dung **5,0 s, vượt 3 s** của NFR-01.2; phần tải trang chỉ 2,1 s, còn 2,9 s là iOS chuyển ứng dụng và Chrome khởi động lạnh. Lần 2 (Chrome mở sẵn, Wi-Fi): nhận mã 3,2 s → Chrome bắt đầu tải trang 5,5 s → tên hộ và tóm tắt 7,3 s → ảnh bìa 7,4 s; quét tới nội dung **4,1 s, vẫn vượt 3 s**, trong đó tải trang 1,8 s, iOS chuyển từ Camera sang Chrome 2,3 s (Chrome hiện trang tab mới rồi mới mở link). Phần vượt nằm ở bước chuyển ứng dụng của điện thoại, không ở trang. NFR-01.2 phần điện thoại thật không ghi điều kiện mạng; 4G chỉ áp dụng cho phần giả lập.

## 3. Ảnh và xử lý ảnh

| Chỉ tiêu | Đo | Kết quả |
|---|---|---|
| NFR-02.3 thumb trung bình ≤ 40 KB, không ảnh nào > 80 KB | 5,2 KB trung bình, lớn nhất 6,3 KB (40 ảnh seed) | Đạt |
| NFR-02.3 medium ≤ 150 KB | 21,8 KB trung bình | Đạt |
| NFR-02.3 large ≤ 400 KB | 51,3 KB trung bình | Đạt |
| NFR-03.1 1 ảnh 10 MB ≤ 5 s | 0,41 s | Đạt |
| NFR-03.1 10 ảnh × 10 MB ≤ 30 s | 1,88 s | Đạt |
| NFR-03.1 qua HTTP (02/12, máy Trí, build `844f1f9`): 1 / 10 JPEG khoảng 10 MB | 0,84 / 3,33 s | Đạt. Nhóm chốt 03/12 dùng số này, không đo lại trên máy demo |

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
| (22/11) SCR-03 tải ảnh bìa bản `large` 1.600 px trên màn 360 px, tranh băng thông với 3 ảnh medium cùng màn đầu | Ảnh bìa SCR-03: `srcset` medium / large + `fetchpriority=high`; `ImageFrame variant="large"` có `srcset` (SCR-05, 06). **PR #50** | Đo xen kẽ 7 vòng ở 4G, ảnh bìa: SCR-03 3,42 → 3,01 s; SCR-06 2,76 → 2,65 s (máy lúc đo chậm hơn §2). Theo `run.mjs`: SCR-03 2,65–2,74 s. Ảnh màn đầu SCR-03 124 → 71 KB |
| (03/12) Trang chờ tải xong JS mới gọi API dữ liệu chính | Script inline trong `index.html` gọi sẵn API của 5 trang công khai (SCR-01, 02, 03, 04, 06) khi chưa có phiên; `apiFetch` dùng lại đúng 1 lần nếu chưa có token. Test so URL của script với URL trang thật gọi | A/B cục bộ 4G, 2 lượt × 3 lần, `main` → nhánh: nội dung chính SCR-01 2,71 / 3,01 → 1,71 / 1,77 s; SCR-04 2,44 / 1,77 → 1,69 / 1,67 s; SCR-02, 03, 06, 10 không đổi. LCP và ảnh đầu tiên không đổi (nút thắt là băng thông ảnh). Số lần gọi API mỗi trang không đổi, không gọi trùng |
| (28/12) SCR-04 vẽ khung chờ rồi vẽ lại dù dữ liệu đã về; mỗi quạt có một SVG nan riêng (1.585 phần tử trên trang); quạt ngoài màn hình và chân trang vẫn được dàn trang | Vẽ thẳng bằng dữ liệu tải sớm; nan quạt là một ảnh nền dùng chung (849 phần tử); `content-visibility: auto` cho quạt và cảnh đêm ở chân trang; đo bề rộng tường chỉ bằng `ResizeObserver`. **PR #255** | Đo xen kẽ 5 lần ở 4G, CPU 4×, nginx, máy đang chạy việc khác: nội dung chính 4,80 s → 3,71 s, luồng chính bị chặn 3,5 s → 2,0 s. Đo lại lúc máy rảnh (xen kẽ 7 lần, trung vị): 4,56 s → 3,32 s, bị chặn 3,6 s → 1,5 s; từng lần của bản mới 2,54–4,04 s. Đo thêm hai lượt buổi chiều (7 và 5 lần, bản gộp #248 … #261): 2,49 s và 2,94 s; `main` cùng lượt sau 4,05 s. **Trung vị 2,5–3,3 s tùy lúc máy bận: sát mốc 3 s, chưa chắc đạt.** Đã thử tải sẵn (`modulepreload`) các tệp của trang: chỉ bớt 0,1–0,2 s, trong khoảng nhiễu, nên không làm |
| (22/11, đã bỏ) Nạp sẵn trang công khai thay vì tải lười | Chỉ có ích ở Slow 4G (nội dung chính −0,5 s); ở 4G không đo được khác biệt, mà bundle chính tăng 7 KB gzip | – |
| (22/11, đã bỏ) Tự host font, có / không preload | Chậm hơn: 8 tệp font cùng origin chiếm hết 6 kết nối HTTP/1.1 của `vite preview`, API phải xếp hàng; preload tranh băng thông với JS. Đo lại trên nginx HTTP/2 | – |

## 5. Còn lại

- ~~SCR-10 (sàn yêu cầu)~~ đã đo 24/11 (§2d). Còn NFR-01.3 phần RFQ / BID (chốt 20 báo giá ≤ 2 s), thao tác ghi. SCR-01 đã đo qua tunnel 03/12 (§2e).
- NFR-01.2 phần "quét QR trên 2 điện thoại thật": làm khi có bản demo trên VPS. 03/12: bản in 2 cm từ tunnel quét mở đúng trang trên 2 iPhone và 1 Android (§2e). Bấm giờ 1 lần (iPhone, Chrome khởi động lạnh): 5,0 s, vượt 3 s do khởi động trình duyệt. Lần 2 (Chrome mở sẵn): 4,1 s, tải trang 1,8 s, 2,3 s là iOS chuyển sang Chrome. Nhóm chốt 03/12 không đo thêm (Safari, Android): phần web đạt, phần vượt do điện thoại chuyển ứng dụng. Link quick tunnel đổi thì in lại bằng `tools/demo/print-qr.mjs`.
- ~~Tải dữ liệu song song với JS~~: làm 03/12 (§4). Có lợi rõ cho SCR-01; không thêm khoảng dư LCP cho SCR-04 / SCR-06.
- Font: chỉ thử lại tự host khi chạy sau nginx HTTP/2 (xem §4).
