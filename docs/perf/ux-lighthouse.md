# Lighthouse sau các đợt làm mượt giao diện (10/12/2026)

Đo trên máy Trí. Bản build production chạy bằng `vite preview`, API và DB cục bộ dùng dữ liệu seed demo. Nhánh đo là `feat/ux-wave3`, đã gộp sẵn các PR #128, #129, #130, #126 và #122.

Lighthouse 13.7.0 chạy ở chế độ mobile mặc định (Moto G Power, RTT 150 ms, 1,6 Mbps, CPU chậm 4×), đúng thông số đo "4G" nhóm đã chốt ngày 22/11. Mỗi trang đo một lần, chỉ chạy hạng mục performance.

| Trang | Điểm | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|
| SCR-01 `/` (quạt mở tay, quạt tự dựng) | 99 | 1,6 s | 1,6 s | 90 ms | 0,04 |
| SCR-04 `/san-pham` | 93 | 1,6 s | 3,0 s | 90 ms | 0 |
| SCR-06 `/lo/CS-ETCJM-DZMT5` (9 mốc, quạt theo mốc) | 98 | 1,5 s | 2,2 s | 20 ms | 0,007 |

## Nhận xét
- **Hiệu ứng không làm chậm trang.** TBT thấp và CLS ≤ 0,04 ở cả ba trang. Các hiệu ứng chỉ đổi `transform` / `opacity` hoặc thuộc tính SVG, và việc đo vị trí cuộn chạy tối đa một lần mỗi khung hình (rAF), nên không thấy giật.
- **LCP của SCR-04 (3,0 s) đến từ ảnh thẻ sản phẩm đầu tiên.** PR #126 (tải sớm ảnh trong màn đầu) đã được gộp trong lần đo này. Muốn giảm thêm thì cần ảnh thumb nhỏ hơn, phần đó thuộc TASK-MEDIA-06.
- **Chưa đo INP.** Lighthouse ở chế độ tải trang không đo được INP. Tương tác kéo quạt chỉ cập nhật một SVG và chạy mượt trong lúc thử bằng tay.
- **Đây là số đo cục bộ.** Cần đo lại trên VPS hoặc qua tunnel khi triển khai thật (TASK-SYS-09).

## Đo lại sau khi làm mới hero trang chủ (10/12/2026, nhánh `feat/ux-wave4`)

Cùng thông số như trên, đo hai lần liền nhau trên `/`.

| Lần | Điểm | FCP | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|
| 1 | 99 | 1,5 s | 1,5 s | 90 ms | 0,014 |
| 2 | 93 | 2,0 s | 2,0 s | 230 ms | 0,014 |

- Bản đầu của hero mới chỉ được 63 điểm (TBT 4,7 s): canvas dùng `shadowBlur`, cánh én vỗ bên trong SVG, filter trên quạt và chữ ánh vàng lặp vô hạn làm trình duyệt vẽ lại liên tục. Đã sửa bằng cách chỉ animate `transform`/`opacity` (cánh én là lớp HTML riêng), vẽ sẵn đốm sáng một lần, giới hạn canvas khoảng 30 khung hình/giây và chỉ chạy sau khi trang tải xong (`load` + `requestIdleCallback`).
- Đoạn mô tả là phần tử LCP nên không có hiệu ứng hiện dần.

## Đo lại sau các đợt chủ đề nghệ thuật (13/12/2026, #176 … #179 gộp chung)

Bản build production (`vite preview`), API và DB cục bộ với seed demo, `tools/perf/page-load.mjs` (360 × 740, CPU chậm 4×, RTT 150 ms, 1,6 Mbps). Máy đo đang chạy kèm Docker và API nên số dao động khoảng ±0,5 s giữa các lượt; mỗi ô là trung vị của 3 lần.

| Trang | Trước khi sửa | Sau #181 + phần tạm dừng hoạ tiết ở #176 |
|---|---:|---:|
| SCR-02 danh bạ hộ | 2,2 s | 2,7 s (dao động) |
| SCR-04 sản phẩm | 3,8 s | 3,9 s |
| SCR-06 trang QR | 2,8 s | 2,8 s |
| SCR-03 showroom | 3,4 s | 3,2 s |
| SCR-10 sàn yêu cầu | 4,4 s | 2,9 s |

- **Nguyên nhân chính ở SCR-10 không phải mạng.** Thẻ yêu cầu đã được chèn và vẽ lúc khoảng 2,1–2,9 s, nhưng luồng chính bận liên tục: phông hero "hội làng" có 40 lá cờ SVG lắc riêng, chân trang làng đêm có 40 sao và 4 đèn lồng nhấp nháy ngay cả khi nằm ngoài màn hình. Chuyển động trên phần tử con của SVG (và `filter`) không chạy trên compositor, nên mỗi khung hình trình duyệt tính lại style và layout cả trang (khoảng 450 ms mỗi 3 giây khi không giới hạn CPU).
- **Cách sửa.** `useDecorLive` để lớp hoạ tiết đứng yên lúc đang tải, khi ra khỏi màn hình và khi tab ẩn; khi thấy thì chuyển động 15 giây rồi đứng yên. Đốm hương trên bảng cáo thị đổi `filter` sang `opacity`. Sau khi cuộn qua hero: style 450 → 80 ms, layout 181 → 0 lần mỗi 3 giây.
- **Tải sẵn dữ liệu SCR-10.** `index.html` gọi sẵn `/quote-requests?state=OPEN&page=1` cho khách như các trang công khai khác; dữ liệu về lúc khoảng 0,3–1,3 s thay vì 1,65 s.
- **Còn lại: SCR-04 ~3,8 s.** Dữ liệu tải sẵn về lúc 1,2 s nhưng lần dựng tường quạt (24 quạt treo, đo kích thước ảnh trong `useLayoutEffect`) cộng tính layout mất khoảng 0,6 s trên CPU chậm 4×; bản `main` trước các đợt này cũng ~4,0 s. Hướng xử lý: dựng trước một hàng quạt đầu, phần còn lại sau khung hình đầu.
