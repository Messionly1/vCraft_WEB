# 08 – Chuẩn bị vấn đáp

| Mục | Giá trị |
|---|---|
| Phiên bản | 0.7 Draft, 28/12/2026: đối chiếu lại toàn bộ file, tên hàm, tên test, mã lỗi, route, FR và số liệu với code. Sửa 6.3 (sai định dạng là ERR-MEDIA-01, không phải 05), 4.3 (URL ảnh dùng UUID, không phải mã băm; cache không chỉ dành cho Guest), 5.5 và §6 (số test mới), §4A (các PR đã merge); thêm 4.12 về tốc độ trang sản phẩm trên máy yếu. 0.6 Draft, 24/12/2026: thêm §4A "Thay đổi trong đợt rà soát 23–24/12" (refresh giữ phiên khi 5xx, CSP, vòng import, lỗi offline khi chuyển trang, hiệu năng, CI, axe, IDOR / XSS / upload) và câu 4A.10 "nhóm kiểm thử thế nào"; §6 cập nhật số test. 0.5 Draft, 24/12/2026: thêm §5.0 "Ai trả lời phần nào" (chủ đề → người trả lời chính → người đỡ); mỗi người 5 câu khó nhất trên module của mình, đáp kèm file và test (Thắng TH1 … TH5, Huy H1 … H5, Trí chọn 5 trong T1 … T7); Phụ lục B và §7 cập nhật theo lượt diễn tập 24/12, ghi rõ việc cần Trí / Thắng. 0.4 Draft, 23/12/2026: thêm Phụ lục B (sản phẩm phải nộp hoặc trình bày → bằng chứng → còn thiếu). 0.3 Draft, 23/12/2026: thêm Phụ lục A đối chiếu đề bài ↔ FR ↔ màn hình. 0.2 Draft, 23/12/2026: sửa theo review #216 của Thắng (6.1 `.strict()` chỉ ở RFQ / BID; 9.1, 9.2 SQL thô và `pg_advisory_xact_lock`; 7.6 `$queryRawUnsafe` trong `tx.ts`; 5.1 ngoại lệ import; 3.4 thêm 5 hộ hư cấu của #201; 5.3 `WindReveal.tsx`). 0.1 Draft, 23/12/2026: bản đầu |
| Buổi vấn đáp | 14/01/2027, demo trực tiếp, không cần slide hay tài liệu (`00-de-bai.md` §1) |
| Căn cứ | Tiêu chí chấm của giảng viên (`00-de-bai.md`), kịch bản demo `07-demo-script.md`, code trên `main` (067a2d8, 28/12/2026) |
| Người đọc | Cả nhóm: Thắng, Trí, Huy |

## 0. Cách dùng

- Mỗi câu hỏi có ba phần: **Hỏi**, **Đáp** (nói trong khoảng 30 giây) và **Mở** (file hoặc màn hình cần mở để chứng minh). Giảng viên thường hỏi tiếp "chỉ cho tôi trong code", nên mỗi người cần mở được phần **Mở** của module mình trong khoảng 10 giây.
- Đường dẫn code ghi theo tên file và tên hàm, không ghi số dòng vì số dòng thay đổi theo code. Mở bằng Ctrl+P rồi Ctrl+Shift+O trong VS Code.
- Cột **Ai** là người trả lời chính, theo bảng phân công module trong `CLAUDE.md`. Người khác chỉ bổ sung khi được hỏi.
- Không biết thì nói thật và chỉ chỗ có thể kiểm tra, không đoán. Các điểm yếu đã biết và cách trả lời nằm ở §4.

## 1. Giới thiệu 60 giây (Thắng nói, mở trang chủ)

> vCraft là "Triển lãm số" cho làng quạt Chàng Sơn, Thạch Thất. Ba điểm chính: (1) mỗi hộ có một showroom kể câu chuyện làm nghề; (2) mỗi lô hàng có một mã QR dẫn tới nhật ký sản xuất từng công đoạn; (3) mua sỉ qua sàn yêu cầu báo giá: Buyer đăng nhu cầu, các hộ gửi báo giá kín, Buyer chọn một hoặc nhiều hộ để chia đơn lớn. Hệ thống không bán lẻ. Theo điều chỉnh của giảng viên, Ban quản lý không nhận đơn và không phân bổ đơn thay Buyer. Stack: React + Vite + TypeScript ở frontend; Express + Prisma + PostgreSQL + Redis ở backend; chạy bằng Docker Compose. Tài liệu đi theo quy trình BRD → SRS → Design → hợp đồng OpenAPI → code.

Sau đó chuyển sang K2 (quét QR) theo thứ tự ở `07-demo-script.md` §2.

## 2. Bản đồ tiêu chí → bằng chứng

| # | Tiêu chí (hệ số) | Cần chỉ ra | Mở | Ai |
|---|---|---|---|---|
| 1 | Chức năng (0,35) | 112 FR (89 Must + 23 Should) đều đã có code; 8 kịch bản K1 … K8 đạt ngày 10/12, 24/12 và 28/12 | `07-demo-script.md` §2, §3 | Cả nhóm |
| 2 | Thiết kế: logic, dễ dùng (0,1) | Luồng theo vai trò; nút bị tắt kèm lý do; điều hướng riêng cho từng khu làm việc | SCR-21 "Quạt hoàn thiện showroom", SCR-34 "Quạt báo giá" | Trí, Huy |
| 3 | Giao diện có bản sắc, responsive (0,2) | Họa tiết quạt, giấy dó, dấu son; quét 38 trang ở 1.440 / 375 px không có cuộn ngang | `07-demo-script.md` §2.9, `05-ui-spec.md` §2 | Trí |
| 4 | Hiệu năng: AJAX, không tải lại (0,1) | SPA; mọi dữ liệu lấy qua `fetch` JSON; tự cập nhật bằng polling; cache Redis | DevTools → Network khi chuyển trang | Thắng |
| 5 | Phong cách lập trình (0,05) | Mỗi module tách `routes → controller → service → repository`, cùng `schemas` + `mapper`; frontend chia theo `features/` | `apps/api/src/modules/rfq/` | Huy |
| 6 | Xử lý nhập liệu (0,05) | Zod ở server, lỗi gắn vào từng ô; ở client có tự điền, gợi ý ngày, đọc số tiền thành chữ, lưu nháp | `shared/http/validate.ts`, `shared/lib/inputAssist.ts` | Huy, Trí |
| 7 | An ninh (0,05) | bcrypt; JWT 15 phút cùng refresh token xoay vòng trong cookie HttpOnly; phân quyền theo vai trò và lớp người xem; khóa sau nhiều lần đăng nhập sai | `modules/auth/`, `shared/auth/authenticate.ts` | Thắng |
| 8 | Viết lại / định tuyến URL (0,05) | URL tiếng Việt không dấu: `/showroom/:slug`, `/lo/:code`; route lười nạp; nginx trả `index.html` cho route SPA | `apps/web/src/router.tsx`, `deploy/nginx/site.conf` | Thắng |
| 9 | CSDL hướng đối tượng, độc lập CSDL (0,05) | Prisma: model khai báo ở `schema.prisma`, truy vấn qua repository, migration có phiên bản | `apps/api/prisma/schema.prisma` | Huy |

## 3. Câu hỏi theo tiêu chí

### 3.1. Chức năng (0,35)

| # | Hỏi | Đáp | Mở | Ai |
|---|---|---|---|---|
| 1.1 | Hệ thống có những vai trò nào, mỗi vai trò làm gì? | Có 4 vai trò. Guest xem showroom, sản phẩm, bản đồ, tin tức, trang QR. Buyer đăng yêu cầu báo giá, so sánh và chốt. Artisan quản lý showroom, sản phẩm, lô hàng, gửi báo giá; Artisan phải được duyệt trước khi dùng (Chờ duyệt / Đã duyệt / Từ chối, có thể Bị khóa). Admin duyệt hộ, khóa tài khoản, đăng tin, giám sát sàn nhưng không chọn hộ | Bảng "Đổi vai" (`07-demo-script.md` §1.5) | Thắng |
| 1.2 | Vì sao không có giỏ hàng, thanh toán? | Đề bài nói "thay vì chỉ bán lẻ", nên nhóm chốt bỏ hẳn bán lẻ (BRULE-10, OI-03). Sản phẩm chỉ có "giá tham khảo", việc mua sỉ đi qua sàn yêu cầu báo giá | `02-BRD.md` BRULE-10 | Thắng |
| 1.3 | Luồng một đơn sỉ đi qua những trạng thái nào? | Yêu cầu: Draft → Sent → Bidding → Accepted → In Production → Delivered, cùng các nhánh Cancelled và Expired. Mỗi phần việc của một hộ: Awarded → In Production → Handed Over → Delivered. Mọi lần chuyển trạng thái đều ghi vào `StatusHistory` (chỉ thêm, không sửa) | `modules/rfq/rfq.state.ts` (bảng `ST-01` …), `03-SRS.md` §5 | Huy |
| 1.4 | Chia đơn 5.000 chiếc cho nhiều hộ thế nào? | Buyer chọn một hoặc nhiều báo giá, tổng số lượng phải ≥ số lượng yêu cầu (BRULE-27), nếu không thì nhận ERR-RFQ-10. Thao tác chốt là nguyên tử: các báo giá được chọn thành phần việc, các báo giá còn lại thành Rejected trong cùng một transaction | K3; `rfq.service.ts`, hàm chốt (`acceptBids`) | Huy |
| 1.5 | "Báo giá kín" nghĩa là gì, ai thấy gì? | Mỗi hộ chỉ thấy báo giá của mình; Buyer chủ yêu cầu thấy tất cả; Admin chỉ thấy **số** báo giá khi yêu cầu còn mở. Sau khi đóng, Admin muốn xem thì hệ thống ghi audit `RFQ_VIEW_CLOSED_BIDS` trước rồi mới trả dữ liệu. Trường ngoài quyền bị loại ở mapper nên không có trong JSON | K5 bước 4 (Network); `rfq.mapper.ts` (`viewerClass` V1 … V8) | Huy |
| 1.6 | Truy xuất nguồn gốc hoạt động thế nào? | Hộ tạo lô, máy chủ cấp mã ngẫu nhiên (ví dụ `CS-3NTS9-6QWCG`). Hộ ghi mốc cho từng công đoạn, kèm ảnh. Web dựng QR trỏ tới `/lo/:code`; ai quét cũng xem được nhật ký, không cần đăng nhập | K2; `modules/batch/batch.code.ts` | Trí |
| 1.7 | Hộ bị khóa thì sao? | Phiên của hộ bị thu hồi ngay (xóa trong bảng `Session` và Redis). Showroom và pin bản đồ biến mất. Báo giá đang mở tự chuyển Withdrawn, phần việc đang sản xuất vẫn giữ. Trang QR vẫn mở được nhưng có nhãn "Hộ đang tạm ngừng hoạt động" | K7; `qr.mapper.ts` (`isSuspended`) | Thắng |
| 1.8 | Yêu cầu quá hạn xử lý ra sao? | Dùng cơ chế kép (ADR-04). Job chạy 5 phút một lần chuyển các yêu cầu quá hạn sang Expired; ngoài ra mỗi thao tác đọc hoặc ghi cũng kiểm tra lại (`applyExpiryIfDue`). Hạn tính theo ngày lịch, có hiệu lực tới 23:59:59 giờ Việt Nam | K8; `jobs/expireQuoteRequests.ts`, `rfq.expiry.ts` | Huy |
| 1.9 | Thông báo hoạt động thế nào, có realtime không? | Thông báo in-app được chèn trong cùng transaction với thao tác gây ra nó (ADR-09). Web hỏi lại mỗi 30 giây; các trang đang làm việc tự cập nhật nhanh hơn (6–15 giây). Nhóm không dùng WebSocket vì polling đủ cho quy mô làng nghề, đơn giản hơn và không cần giữ kết nối | `features/ntf/NotificationBell.tsx` | Thắng |

### 3.2. Thiết kế: logic, dễ sử dụng (0,1)

| # | Hỏi | Đáp | Mở | Ai |
|---|---|---|---|---|
| 2.1 | Làm sao hộ biết còn thiếu gì để công khai showroom? | Thẻ "Quạt hoàn thiện showroom" có 12 nan. 5 nan bắt buộc lấy đúng danh sách `missingForPublish` do máy chủ tính (BRULE-09), nên giao diện và máy chủ không thể lệch nhau. Bấm vào từng mục thì nhảy tới thẻ cần điền | `/xuong/showroom` (SCR-21) | Trí |
| 2.2 | Buyer so sánh báo giá thế nào cho dễ? | Có bảng so sánh và "Quạt báo giá": mỗi báo giá là một nan, chạm để chọn, viền vàng theo tổng số lượng đã chọn. Trước khi chốt có hộp xác nhận ghi rõ số chiếc và báo khi tổng vượt số lượng yêu cầu | SCR-34 | Huy |
| 2.3 | Người dùng mới có bị lạc không? | Mỗi vai trò có một khu làm việc với màu và thanh điều hướng riêng (Buyer, Artisan, Admin). Mỗi yêu cầu của Buyer có ghi "bước tiếp theo"; nút không bấm được có kèm lý do | #194, #196, #199 | Trí |
| 2.4 | Hai người sửa cùng lúc thì người dùng thấy gì? | Thấy một lỗi tiếng Việt cụ thể (ví dụ báo giá đã đổi phiên bản) và dữ liệu mới được tải lại, không bị ghi đè âm thầm | §3.7 câu 7.4 | Huy |

### 3.3. Giao diện (0,2)

| # | Hỏi | Đáp | Mở | Ai |
|---|---|---|---|---|
| 3.1 | Bản sắc thương hiệu nằm ở đâu? | Toàn bộ ngôn ngữ hình ảnh lấy từ chiếc quạt Chàng Sơn: nan quạt, giấy dó, dấu son, màu son và chàm. Ví dụ: tường quạt cho sản phẩm, "Sân phơi quạt" cho lô hàng, "Quạt báo giá", "Quạt hoàn thiện showroom", hoạt cảnh chín công đoạn ở trang chủ. Token màu, font và họa tiết ghi ở `05-ui-spec.md` §2 | Trang chủ, SCR-04, SCR-24 | Trí |
| 3.2 | Responsive kiểm tra thế nào? | Ngày 14/12 nhóm quét 38 trang ở 1.440 và 375 px với 4 vai trò, không có lỗi console, ảnh vỡ hay cuộn ngang. Vùng chạm tối thiểu 44 px (#180). Tailwind mobile-first | Thu cửa sổ còn 375 px ngay lúc demo | Trí |
| 3.3 | Nhiều hiệu ứng như vậy có làm chậm máy yếu không? | Hiệu ứng nền chỉ chạy 15 giây rồi dừng, và dừng khi khuất màn hình hoặc tab ẩn (`useDecorLive`). Chỉ animate `transform` / `opacity`. Có tôn trọng `prefers-reduced-motion`. Khối 3D (three.js, ADR-16) chỉ nạp khi cần, trên máy tính | `05-ui-spec.md` §5 | Trí |
| 3.4 | Ảnh lấy từ đâu, có bản quyền không? | Ảnh thật của làng, lấy từ trang chính thức của các xưởng (nhóm đã xin phép dùng ảnh và thông tin) và ảnh báo chí (giảng viên đã đồng ý); ảnh nào cũng có ghi nguồn. Làng có 10 hộ công khai: 4 xưởng thật đã đồng ý cho dùng ảnh và thông tin (Cô Tuấn, Từ Tâm, anh Dương Văn Đoàn, bà Thuận; ghi ở `XIN-PHEP.md`) và 6 hộ hư cấu. "Xưởng quạt Hòa An" dùng cho K7 (khóa tài khoản mà không khóa xưởng thật); 5 hộ thêm ở #201 (Xưởng quạt Đồng Sen, Quạt múa Lụa Đào, Quạt giấy Nếp Gấp, Quạt quê Giếng Làng, Hộ vót nan Bờ Tre) có tên người, câu chuyện, giá và vị trí do nhóm đặt, ảnh chỉ để minh họa và chỉ có bàn tay, không có mặt người. Trường `source` của từng hộ ghi rõ "hư cấu" | `apps/api/prisma/seed/assets/CREDITS.md`, `XIN-PHEP.md` | Trí |

### 3.4. Hiệu năng: AJAX, không tải lại (0,1)

| # | Hỏi | Đáp | Mở | Ai |
|---|---|---|---|---|
| 4.1 | Chứng minh trang không tải lại? | Đây là SPA dùng React Router: chuyển trang chỉ thay phần nội dung, Network chỉ có các request `fetch` trả JSON. Mọi lời gọi API đi qua một client chung | DevTools → Network, lọc Fetch/XHR; `shared/api/client.ts` | Thắng |
| 4.2 | Hết hạn access token giữa chừng thì sao? | `client.ts` tự gọi `/auth/refresh` khi nhận 401 rồi gửi lại request. Nhiều request 401 cùng lúc chỉ refresh một lần (biến `refreshing` dùng chung) | `refreshSession` trong `client.ts` | Thắng |
| 4.3 | Có cache không? | Redis cache dữ liệu công khai (showroom, sản phẩm, trang QR, bản đồ, tin tức) trong 30 giây (ADR-10). Chỉ cache phản hồi giống nhau cho mọi người xem; với sàn yêu cầu, nội dung khác nhau theo người xem nên chỉ cache bản của Guest. Khi dữ liệu đổi thì xóa key ngay (`invalidate`). Ảnh được cache `immutable` vì mỗi ảnh có URL riêng theo UUID và không bao giờ bị ghi đè: đổi ảnh là có URL mới. File JS / CSS của bản build có mã băm nội dung trong tên | `shared/redis/cache.ts`; `batch.service.ts` gọi `invalidate` | Thắng, Trí |
| 4.4 | Trang QR mở nhanh cỡ nào? | Đo ngày 10/12 trên bản build, giả lập 4G (RTT 150 ms, 1,6 Mbps): 1,55–1,65 giây; NFR yêu cầu ≤ 3 giây. Ảnh được Sharp xử lý thành 3 bản WebP 300 / 800 / 1.600 px, điện thoại tải bản nhỏ | `07-demo-script.md` §3; `media.processing.ts` | Trí |
| 4.5 | Bundle có bị nặng không? | Mỗi trang là một chunk nạp lười (`lazy: () => import(...)` trong `routes.tsx` của từng feature). Trang sàn yêu cầu được prefetch (#181: 4,4 → 2,9 giây) | `features/rfq/routes.tsx` | Thắng |

### 3.5. Phong cách lập trình (0,05)

| # | Hỏi | Đáp | Mở | Ai |
|---|---|---|---|---|
| 5.1 | Kiến trúc backend? | Monolith chia module. Mỗi module có `routes → controller → service → repository`, `schemas` (Zod), `mapper` (nơi duy nhất chọn trường trả về), `errors` và `index.ts` (API công khai cho module khác). Quy tắc chung là module khác chỉ gọi qua `index.ts`. Ngoại lệ là vài chỗ import thẳng file lá của module khác: `bid.service.ts` → `rfq.errors`, `rfq.state` (báo giá dùng chung máy trạng thái của yêu cầu); `rfq.state.ts` → `bid.errors`; `qr.mapper.ts` → `batch.code` (dựng URL công khai của lô); `shared/db/tx.ts` → `bid.errors`, `rfq.errors`, `rfq.expiry`. Lý do ở `tx.ts` và `rfq.state.ts`: đi qua `index.ts` sẽ kéo cả service vào và tạo vòng import, còn file lá thì không (4A.4) | `apps/api/src/modules/rfq/`, `modules/_template/` | Huy |
| 5.2 | Dùng những mẫu thiết kế nào? | Layered / Repository (truy cập dữ liệu tách khỏi nghiệp vụ); Mapper / DTO; Middleware chain (`authenticate`, `requireRole`, `validate`, `rateLimit`); State machine bằng bảng chuyển trạng thái; Unit of Work qua `withTx`; Facade qua `index.ts` của module | `shared/db/tx.ts`, `rfq.state.ts` | Huy |
| 5.3 | Tách giao diện khỏi xử lý nghiệp vụ thế nào? | Frontend chia `features/<mod>` (trang, component) và `shared/` (`api`, `ui`, `lib`). Component không gọi API bằng `fetch` trực tiếp mà qua `shared/api` (chỉ `WindReveal.tsx` gọi `fetch` để tải ảnh trang trí, không phải gọi API). Logic thuần (định dạng, tính ngày, âm lịch) nằm ở `shared/lib`, có unit test riêng | `apps/web/src/shared/lib/` | Trí |
| 5.4 | Frontend và backend giữ khớp nhau thế nào? | Hợp đồng `openapi.yaml` là nguồn sự thật, kiểu TypeScript được sinh tự động cho cả hai phía (`types.gen.ts`, `api-types.gen.ts`, ADR-12). Đổi hợp đồng sau đóng băng phải qua PR và được 2 người duyệt | `docs/contracts/openapi.yaml`, `04-design.md` §13.1 | Huy |
| 5.5 | Kiểm thử thế nào? | Vitest + Supertest; có 189 file test (API 83, web 106). CI trên `main` ngày 28/12: test API 1.173/1.173, test web 711/711 đạt. Test tích hợp chạy trên PostgreSQL thật. CI chạy typecheck, lint, test cho mỗi PR | `.github/workflows/`, `context.md` §8 | Thắng |

### 3.6. Xử lý nhập liệu (0,05)

| # | Hỏi | Đáp | Mở | Ai |
|---|---|---|---|---|
| 6.1 | Kiểm tra hợp lệ ở đâu? | Ở cả hai phía. Server là chốt chặn cuối: middleware `validate` kiểm tra bằng Zod và trả danh sách lỗi theo từng trường. Ở RFQ / BID, schema dùng `.strict()` nên trường lạ bị từ chối; ở các module khác, `z.object` thường loại bỏ trường lạ trước khi tới service. Client hiện lỗi đó ngay dưới ô nhập (`fieldErrors`) | `shared/http/validate.ts`, `rfq.schemas.ts`, `web/src/shared/api/formErrors.ts` | Huy |
| 6.2 | Có tự điền, gợi ý, chuyển đổi gì? | Đọc số tiền thành chữ (`vndInWords`); chọn nhanh ngày ("+7 ngày"…) kèm gợi ý "còn N ngày"; tự lưu nháp form yêu cầu theo từng tài khoản; mở form từ một sản phẩm thì điền sẵn mẫu; trang mốc chọn sẵn công đoạn kế tiếp; đọc để nhập nội dung mốc ("Kể cho máy ghi") | `shared/lib/inputAssist.ts`, SCR-26 | Trí, Huy |
| 6.3 | Ảnh tải lên được kiểm tra gì? | Tối đa 10 MB. Định dạng đọc từ nội dung tệp bằng Sharp, không tin đuôi tệp. Đọc được nhưng không phải JPG / PNG / WebP thì trả ERR-MEDIA-01; quá 10 MB thì ERR-MEDIA-02; hỏng, không giải mã được hoặc cạnh dài hơn 12.000 px thì ERR-MEDIA-05. Sau đó ảnh được xử lý lại thành WebP và bỏ metadata | `media.processing.ts` | Trí |
| 6.4 | Ngày giờ xử lý ra sao? | Hạn là ngày lịch theo giờ Việt Nam; hàm dùng chung `vietnamToday` để client và server tính cùng một ngày | `shared/time/vn.ts` | Huy |

### 3.7. An ninh (0,05)

| # | Hỏi | Đáp | Mở | Ai |
|---|---|---|---|---|
| 7.1 | Lưu mật khẩu thế nào? | bcrypt cost 10. Khi email không tồn tại vẫn so với một hash giả (`DUMMY_HASH`) để thời gian phản hồi như nhau, tránh dò email | `auth.service.ts` (`hashPassword`, `login`) | Thắng |
| 7.2 | Quản lý phiên? | Access JWT 15 phút chỉ giữ trong bộ nhớ (không lưu `localStorage`, nên XSS khó lấy). Refresh token 7 ngày nằm trong cookie `vc_rt` `HttpOnly`, `SameSite=Strict`; mỗi lần refresh đổi token mới (xoay vòng). DB chỉ lưu hash của token. Đăng xuất, khóa tài khoản hay đổi mật khẩu thì xóa phiên ngay | `auth.controller.ts`, `refreshSession` trong `auth.service.ts` | Thắng |
| 7.3 | Chống dò mật khẩu? | Sai 5 lần theo email, hoặc 20 lần theo IP, trong 15 phút thì bị khóa tạm. Bộ đếm nằm trong Redis, tăng bằng script Lua nên các request song song không lách được. Toàn API giới hạn 600 request/phút/IP | `auth.lockout.ts`, `shared/redis/rateLimit.ts` | Thắng |
| 7.4 | Phân quyền thế nào? | Ba lớp. (1) Middleware `authenticate`, `requireRole`, `requireApprovedArtisan` theo vai trò. (2) Quyền sở hữu suy ra từ phiên đăng nhập ở máy chủ (route `/me/...`), không nhận id người khác từ client. (3) Mapper lọc trường theo lớp người xem V1 … V8 (SRS §6.2) | `shared/auth/authenticate.ts`, `rfq.mapper.ts` | Thắng, Huy |
| 7.5 | Chống tranh chấp dữ liệu (race condition)? | Mọi thao tác trên một yêu cầu đều khóa dòng `QuoteRequest` bằng `SELECT … FOR UPDATE` (`withRequestLock`), và lấy khóa theo một thứ tự cố định để tránh deadlock. Báo giá có số phiên bản: khi chốt, Buyer gửi kèm `seenVersion`; nếu hộ vừa sửa giá thì việc chốt bị từ chối. Có 11 cặp xung đột × 20 lượt = 220 lượt test đều đạt | K4; `shared/db/tx.ts`, `rfq.schemas.ts` (`seenVersion`) | Huy |
| 7.6 | Còn gì nữa? | `helmet` (header bảo mật), CORS chỉ cho origin của web, ẩn `x-powered-by`. Phản hồi riêng tư có `Cache-Control: private, no-store`. Ảnh kín (CCCD, ảnh xưởng khi xét duyệt) chỉ phục vụ qua API có kiểm quyền. Audit log và lịch sử trạng thái chặn sửa, xóa bằng trigger PostgreSQL. Phần lớn SQL thô dùng tagged template `$queryRaw` của Prisma nên giá trị được tham số hóa. Riêng `lockRow` và `lockUserRowsShare` trong `shared/db/tx.ts` dùng `$queryRawUnsafe` vì tên bảng thay đổi theo lời gọi. Hàm này vẫn an toàn: `id` truyền qua tham số `$1` và phải khớp mẫu UUID trước khi chạy, còn tên bảng chỉ nhận các giá trị của kiểu `LockableTable` do code đặt, không lấy từ input của người dùng | `app.ts`, `media.access.ts`, `prisma/migrations/*_immutable_logs`, `shared/db/tx.ts` (`lockRow`) | Thắng |

### 3.8. URL (0,05)

| # | Hỏi | Đáp | Mở | Ai |
|---|---|---|---|---|
| 8.1 | URL được thiết kế thế nào? | URL tiếng Việt không dấu, dễ đọc: `/showroom/:slug`, `/san-pham/:id`, `/lo/:code`, `/san-yeu-cau`, `/mua-si/yeu-cau/moi`, `/xuong/...` (khu nghệ nhân), `/quan-tri/...` (Admin). Slug cố định từ lần công khai đầu, nên đổi tên xưởng không làm hỏng link đã chia sẻ hay QR đã in | `05-ui-spec.md` §1 | Thắng |
| 8.2 | Gõ thẳng một URL con hoặc F5 có lỗi 404 không? | Không. nginx dùng `try_files $uri /index.html` cho route SPA; `/api/v1/` được chuyển cho backend. Route không tồn tại hiện trang 404 riêng của ứng dụng | `deploy/nginx/site.conf`, `router.tsx` | Thắng |
| 8.3 | Route bảo vệ thế nào ở frontend? | `RequireRole` chặn trang theo vai trò rồi chuyển về đăng nhập kèm `returnTo`; `returnTo` được kiểm tra để chỉ cho chuyển hướng nội bộ (chống open redirect) | `shared/auth/RequireRole.tsx`, `returnTo.ts` | Thắng |
| 8.4 | Bộ lọc có nằm trên URL không? | Có. Ví dụ `?soLuong=` điền sẵn "Bàn tính sỉ" ở SCR-05, bộ lọc danh sách nằm trong query string nên chia sẻ được link | SCR-04, SCR-05 | Trí |

### 3.9. CSDL hướng đối tượng, độc lập CSDL (0,05)

| # | Hỏi | Đáp | Mở | Ai |
|---|---|---|---|---|
| 9.1 | Thao tác CSDL theo hướng đối tượng thế nào? | Dùng Prisma ORM: 26 model khai báo trong `schema.prisma` kèm quan hệ; code làm việc với đối tượng có kiểu TypeScript sinh tự động, không nối chuỗi SQL. Truy vấn nằm trong `*.repository.ts`; ngoại lệ là vài câu khóa dòng viết thẳng trong `rfq.service.ts` | `apps/api/prisma/schema.prisma`, `show.repository.ts` | Huy |
| 9.2 | Đổi sang MySQL được không? | Phần dùng Prisma Client thì đổi được: đổi `provider` rồi tạo lại migration. Nhưng còn SQL thô viết riêng cho PostgreSQL ở `shared/db/tx.ts`, ở repository của `auth`, `batch`, `media`, `news`, `prod`, `show` và ở `rfq.service.ts`, chủ yếu để khóa dòng (`FOR UPDATE`, `SKIP LOCKED`). `media`, `news`, `show` còn dùng `pg_advisory_xact_lock`, hàm mà MySQL không có (phải thay bằng `GET_LOCK` hoặc một bảng khóa). Ngoài ra còn trigger chặn sửa log trong migration. Trả lời thật: nhóm chủ động chọn PostgreSQL vì cần transaction và khóa dòng cho việc chốt đơn, không nhắm chạy trên nhiều CSDL; phần SQL thô nằm ở tầng repository / `tx.ts`, không lẫn vào controller | `shared/db/tx.ts`, `show.repository.ts` (`lockSlugAllocation`) | Huy |
| 9.3 | Schema thay đổi thế nào? | Bằng migration của Prisma có phiên bản (`prisma/migrations/`), CI chạy `migrate` trên PostgreSQL trước khi chạy test tích hợp | `apps/api/prisma/migrations/` | Huy |
| 9.4 | Transaction dùng ở đâu? | Các thao tác nhiều bước như chốt báo giá, khóa hộ, xoay vòng refresh token, ghi mốc kèm ảnh đều nằm trong `withTx` / `withRequestLock`. Thông báo và audit được ghi trong cùng transaction nên không có thông báo "ma" khi thao tác thất bại | `shared/db/tx.ts` | Huy |

## 4. Câu hỏi khó và điểm yếu đã biết

Trả lời thật, nêu lý do và nêu đã làm gì để giảm rủi ro.

| # | Hỏi | Đáp | Ai |
|---|---|---|---|
| 4.1 | Sao chưa có bản chạy trên server thật / tên miền? | SYS-09 (VPS + tên miền) chưa xong, nên mốc M4 chưa đạt. Nhóm chạy bằng Docker Compose trên laptop và mở quick tunnel HTTPS để quét QR bằng điện thoại thật. Cấu hình triển khai đã có (`docker-compose.prod.yml`, `deploy/nginx`), nên chỉ còn thiếu máy chủ | Thắng |
| 4.2 | Quét QR có thật dưới 3 giây không? | Riêng phần tải trang: 1,55–1,65 giây (đo ngày 10/12) và 1,8–2,1 giây qua tunnel. Tính từ lúc quét tới khi thấy nội dung trên iPhone thì mất 4,1–5,0 giây, vì Chrome khởi động lạnh hoặc iOS chuyển ứng dụng. Phần đó nằm ngoài web; quét bằng trình duyệt mặc định của máy sẽ nhanh hơn | Trí |
| 4.3 | Nhóm có dùng AI viết code không? | Có, nhóm dùng AI hỗ trợ (đã ghi ở `06-tasks.md` §10). Quy trình: nhóm tự viết spec và hợp đồng, AI code theo brief, sau đó người phụ trách module review diff, chạy typecheck, lint, test rồi mới merge, và mọi PR đều có người khác duyệt. Mỗi người phải giải thích được code trong module của mình. **Chuẩn bị:** mỗi người tự mở lại 3 file quan trọng nhất của mình (§5) | Cả nhóm |
| 4.4 | Sao Admin không phân bổ đơn như đề bài viết? | Theo điều chỉnh GV-01 của giảng viên: để công bằng, Ban quản lý không nhận đơn, không phân bổ đơn. Buyer tự chọn hộ, Admin chỉ giám sát (xem số báo giá, hủy yêu cầu vi phạm, mọi lần xem báo giá đã đóng đều bị ghi audit) | Thắng |
| 4.5 | three.js nằm ngoài stack đã chốt? | Đã ghi ADR-16 trong `04-design.md` và được Thắng, Huy duyệt ở PR #133. Chỉ dùng cho khối "Cấu tạo chiếc quạt" và bản 3D tùy chọn trên máy tính, nạp lười nên không ảnh hưởng trang khác | Trí |
| 4.6 | Sao không có quên mật khẩu / email? | Nhóm đã hủy chức năng này khi rút gọn phạm vi theo tiêu chí chấm (BRD v1.3 §6.3, SRS v1.2): không có máy chủ email cho môi trường demo. Người dùng đã đăng nhập đổi được mật khẩu (FR-AUTH-08). Tài khoản do Admin tạo có mật khẩu ban đầu do hệ thống sinh, chỉ hiện một lần, và phải đổi ở lần đăng nhập đầu (FR-ADM-11) | Thắng |
| 4.7 | Nhiều Buyer tạo yêu cầu thì các hộ có bị "spam" thông báo không? | Chỉ những hộ trùng danh mục hoặc công đoạn mới được thông báo (NTF-01); một thao tác chỉ tạo tối đa một thông báo cho mỗi người nhận | Huy |
| 4.8 | Polling 30 giây có tốn tài nguyên không? | Mỗi lần hỏi chỉ là một request nhỏ có phân quyền, và chỉ chạy khi tab đang hiện. Với quy mô một làng (vài chục hộ) thì tải không đáng kể; WebSocket sẽ phức tạp hơn mà không thêm giá trị nghiệp vụ | Thắng |
| 4.9 | Mật khẩu demo nằm trong README có sao không? | Đó chỉ là tài khoản seed cho môi trường demo. Bản thật đặt `SEED_ADMIN_PASSWORD` riêng và không build với biến `VITE_DEMO_*` của bảng "Đổi vai" (`07-demo-script.md` §1.5) | Thắng |
| 4.10 | Thư viện có lỗ hổng không, nhóm có kiểm tra không? | Có. Nhóm chạy `npm audit` ngày 23/12 và thấy 16 cảnh báo. Gói production duy nhất bị cảnh báo là React Router 6, đã nâng lên 7.18.8 (#224, xem 4.11). Hai lỗi critical ở Vite và cross-spawn có bản sửa minor, đã nâng lên Vite 8.4.5 và cross-spawn 7.1.2 (#225). Còn lại ESLint / typescript-eslint (moderate, chỉ khi dev và trong CI) và Prisma CLI 6 (4 high). CLI có trong image API và chạy `prisma migrate deploy` mỗi lần container khởi động, nhưng chỉ đọc schema và cấu hình của nhóm, không nhận dữ liệu từ người dùng. Muốn hết 4 cảnh báo này phải nâng major lên Prisma 8, đụng tới `schema.prisma` (hợp đồng đã đóng băng), nên để sau buổi vấn đáp. Chi tiết ở `docs/defence/npm-audit-2026-12-23.md` | Thắng |
| 4.11 | Vì sao nâng React Router lên 7 ngay trước buổi vấn đáp? | Nhánh 6.x có lỗ hổng high và không còn bản vá. Nhóm đã kiểm 4 lỗ hổng: không cái nào khai thác được với cách web đang dùng (không SSR, không `redirect()`, `returnTo` đi qua `safeReturnTo`). Nhưng giữ 6.x thì phần phòng thủ chỉ còn dựa vào một hàm. Nâng cũng ít rủi ro: v7 vẫn import từ `react-router-dom` nên không đổi import nào. Các thay đổi hành vi của v7 đều không áp dụng: chỉ có một route splat cho trang 404, không có link tương đối, không dùng loader / action / fetcher. Kiểm tra: typecheck, lint, 631 test web, build, và quét route của 4 vai trò ở 1.440 / 375 px. Kết quả giống hệt bản v6, kể cả chuyển hướng sau đăng nhập và trang 404 | Trí (web), Thắng |
| 4.12 | Trang sản phẩm có đạt mốc 3 giây không? Trên điện thoại yếu thì sao? | NFR-01.1 chỉ ghi "4G giả lập". Đo đúng như vậy thì đạt: khoảng 1,9 giây (28/12, bản có #255, dữ liệu demo 111 mẫu; chưa đo lại với 500 mẫu). Cách đo của nhóm khắt khe hơn: thêm CPU chậm 4 lần để giả lập điện thoại yếu. Theo cách này trang đạt 1,65–2,20 giây ngày 03/12, nhưng từ khi mỗi mẫu là một chiếc quạt vẽ trên trình duyệt thì chậm lại, khoảng 4,0–4,6 giây. #255 giảm còn 2,5–3,3 giây (trung vị của ba lượt đo ngày 28/12, tùy lúc máy đo bận), tức sát mốc 3 giây, chưa chắc đạt. Nói thật điều này nếu được hỏi. Trước giờ vào phòng xem #255 đã merge chưa | Trí |

## 4A. Thay đổi trong đợt rà soát 23–24/12

Đợt QA trên bản gộp ngày 23–24/12 (nhật ký `vcraft-wt/_coord/2312-plan.md`, mục 5 … 9) sinh ra các PR dưới đây. Kiểm lại ngày 28/12: tất cả đã merge vào `main`. Đường dẫn web tính từ `apps/web/src/`.

| # | Hỏi | Đáp | Mở (PR, file, test) | Ai |
|---|---|---|---|---|
| 4A.1 | Máy chủ lỗi đúng lúc làm mới phiên thì người dùng có bị đăng xuất không? | Trước đây có. Lúc máy bận, `/auth/refresh` trả 500 (Prisma P2028); web xóa token nên người đang đăng nhập bị đẩy về Guest, dù cookie refresh vẫn hợp lệ. Nay: gặp 5xx hoặc lỗi mạng thì thử lại 2 lần (sau 250 ms và 1 s), mọi request 401 vẫn gộp vào một lần refresh. Thử lại vẫn lỗi mà đang có phiên thì **giữ phiên**, chỉ request hiện tại báo lỗi (banner + Thử lại). 401 thật (hết phiên, bị thu hồi, bị khóa) thì về Guest ngay, không thử lại | #226; `shared/api/client.ts`; `shared/api/sessionHint.test.ts` (4 ca: 5xx rồi phục hồi, mọi lần thử đều lỗi vẫn giữ phiên, khởi động khi server sập, 401 không thử lại) | Thắng |
| 4A.2 | Có Content-Security-Policy và header bảo mật không? Sao vẫn để `style-src 'unsafe-inline'`? | Có, đặt ở nginx: CSP, `Referrer-Policy`, `X-Frame-Options`, `Permissions-Policy`, `nosniff`. `script-src 'self'` cộng mã băm sha256 của script inline duy nhất trong `index.html`: không có `unsafe-inline` hay `unsafe-eval` cho script, nên script lạ chèn vào trang không chạy. Ngoài ra `frame-ancestors 'none'` (chống nhúng trang để lừa bấm), `object-src 'none'`; `img-src` chỉ mở thêm cho ô bản đồ OSM. Style vẫn cần `unsafe-inline`: React dùng thuộc tính `style` cho vị trí, màu động (quạt, thanh tiến độ), và Google Fonts nạp stylesheet. Rủi ro của CSS inline thấp hơn nhiều so với script, và React đã escape mọi chuỗi người dùng nhập. Có test chặn nới lỏng chính sách: sửa script inline mà quên cập nhật mã băm thì test đỏ và in mã băm mới. Kiểm tra: nginx 1.27 phục vụ bản build, 17 lượt xem trang của các vai trò, 0 vi phạm CSP | #236; `deploy/nginx/site.conf`; `shared/lib/csp.test.ts` | Thắng |
| 4A.3 | Vì sao phải bật `jitless` cho Zod? | Zod 4 thử `new Function` khi dựng schema để biên dịch sẵn hàm kiểm tra (JIT). CSP không có `unsafe-eval` nên trình duyệt chặn và báo vi phạm ở trang sửa showroom. `z.config({ jitless: true })` tắt bước đó: Zod kiểm bằng code thường, chậm hơn không đáng kể với form vài chục trường, đổi lại giữ được CSP chặt | #236; `features/show/zodSetup.ts` (nạp đầu tiên trong `ShowroomEditorPage.tsx`) | Trí |
| 4A.4 | Có vòng import giữa các module không? Vì sao phải gỡ? | Quét tĩnh `apps/api/src` thấy 4 vòng, ví dụ `shared/db/tx.ts` → `bid/index.ts` → `bid.service.ts` → `tx.ts`. Chưa gây lỗi vì giá trị chỉ dùng lúc gọi hàm, nhưng chỉ cần một hằng dùng ngay lúc nạp module là sẽ thành `undefined` tùy thứ tự import. Đã gỡ về 0: `tx.ts` và `rfq.state.ts` import thẳng file lá `bid.errors`; registry `registerAccessResolver` của media tách sang `media.resolvers.ts`, API công khai của module không đổi | #219; `apps/api/src/shared/db/tx.ts`, `modules/media/media.resolvers.ts`; unit test media / rfq / bid 47/47, test tích hợp chạy trên CI | Huy (tx), Trí (media) |
| 4A.5 | Mất mạng đúng lúc chuyển trang thì người dùng thấy gì? | Mọi route tải lười (lazy). Trước đây chunk không tải được thì hiện "Không tìm thấy trang" và mất cả header, người dùng tưởng trang không tồn tại. Nay `routeErrorKind` phân loại lỗi: 404 thật vẫn là "Không tìm thấy trang"; chunk lỗi hoặc đang offline là **"Mất kết nối"** kèm nút "Tải lại trang"; lỗi khác là "Trang gặp sự cố". Trang lỗi hiện bên trong layout, header và menu vẫn còn. Cùng đợt đã kiểm: API 500 hoặc mất mạng ở trang chính của 4 vai trò đều có banner + Thử lại; 5 form chính bấm gửi 3 lần chỉ ghi 1 lần, dữ liệu đang nhập còn nguyên | #229; `router.tsx`, `shared/pages/ErrorPages.tsx`, `shared/pages/routeErrorKind.ts`; `routeErrorKind.test.ts` | Thắng |
| 4A.6 | Trang nhiều hoạt cảnh có làm máy chậm không? | Đã đo: vào trang, cuộn tới cuối như người dùng, rồi đo luồng chính lúc rảnh (bản build, 1440 px và 375 px, CPU 1× và 4×). Trước khi sửa, trang chủ bận 77 % (1440 px, 1×) tới 98 % (375 px, 4×) **mãi mãi** sau khi cuộn xuống: hoạt cảnh của hero vẫn chạy khi đã khuất, mỗi khung hình bắt Chrome xếp lớp lại cả trang. Sửa: hoạt cảnh trang trí chỉ chạy khi đang trên màn hình và tab đang hiện (`useDecorLive`); khối 3D vẽ theo nhu cầu, vòng lặp ngủ khi đứng yên và thức khi kéo, xoay, đổi tranh; khung chờ (skeleton) và tường quạt ở `/san-pham` cũng dừng khi khuất. Sau khi sửa: trang chủ còn khoảng 1 % (1×) và khoảng 5 % (4×), `/lo/:code` từ 30–46 % về 0 %, `/showroom` và tin tức về 0 %, `/san-pham` lúc rảnh từ 70 % về 0 % | #223, #222; `shared/ui/themes/useDecorLive.ts`, `features/home/fan3d/FanScene.ts`, `shared/ui/Skeleton.tsx`, `features/prod/wall/FanWall.tsx` | Trí |
| 4A.7 | CI chạy thế nào khi cả nhóm đẩy code liên tục? | Mỗi PR chạy typecheck, lint, Prettier, test (có PostgreSQL và Redis), build và `contract:check`. Push mới vào một PR thì hủy lượt cũ của chính PR đó; lượt trên `main` không bao giờ bị hủy. PR chỉ sửa `docs/**` hoặc `*.md` thì bỏ qua, nhưng sửa `docs/contracts/**` (openapi) vẫn chạy vì phải kiểm hợp đồng. Từ 24/12 repo công khai nên CI chạy trên runner của GitHub; runner tự host là phương án dự phòng | #228; `.github/workflows/ci.yml` | Thắng |
| 4A.8 | Giao diện có đạt khả năng truy cập không? Kiểm bằng gì? | Quét bằng axe-core 4.14 theo WCAG 2.1 AA: 4 vai trò, 1440 và 375 px, 82 lượt xem trang. Đã sửa mọi vi phạm thật: tên đọc của nút "Đi nhanh" (mọi trang) và menu tài khoản không khớp chữ hiển thị, quạt tiến độ ở `/xuong`, thẻ `<dl>` ở ước tính giá sỉ, bảng điều phối cuộn ngang được bằng bàn phím. Quét lại: 0 vi phạm. Chỉ còn một lần báo nhầm về tương phản màu lúc hiệu ứng mờ dần đang chạy. Không có lỗi tương phản thật (NFR-14) | #227; `shared/layout/QuickNavigation.tsx`, `shared/layout/AccountMenu.tsx`, `features/rfq/visual/ProgressFan.tsx`, `features/rfq/AdminDispatchPage.tsx` | Trí |
| 4A.9 | Đã thử tấn công chưa: xem dữ liệu của người khác (IDOR), chèn script (XSS), tải tệp độc? | Có, trong đợt QA 24/12. **IDOR**: 47 ca chéo tài khoản (Artisan A ↔ B: sản phẩm, lô, mốc, báo giá, phần việc, ảnh, thông báo; Buyer A ↔ B: yêu cầu, nháp, hủy, chốt, báo giá, lịch sử, giao nhận; khách chưa đăng nhập). Tất cả trả 401 / 403 / 404; Artisan chỉ thấy báo giá của mình (`myBid`), không thấy giá hộ khác. Quyền kiểm ở service theo chủ sở hữu, không chỉ ẩn nút. **XSS**: chèn mã vào showroom, sản phẩm, tin tức, tin nhắn báo giá, tên tệp: 0 điểm thực thi, đều hiện dạng chữ (React escape, cộng CSP ở 4A.2). **Upload**: sai loại, SVG, tệp đa định dạng (polyglot), HTML giả PDF, ảnh 13.000 px, trên 10 MB, trên 25 MB (413), 11 tệp một lần, sai ngữ cảnh: đều bị từ chối. Sharp đọc định dạng thật của tệp chứ không tin đuôi tên tệp. PDF chỉ chủ tải được (`attachment`, `no-store`) | Nhật ký QA mục 6 (`_coord/2312-plan.md`); bộ test phân quyền SYS-07 (9 file `*.permissions.int.test.ts`); `apps/api/src/modules/media/media.processing.ts` | Thắng (IDOR, XSS), Trí (upload) |
| 4A.10 | Nhóm kiểm thử thế nào? | Bốn lớp. (1) **Test tự động**: 189 file; CI trên `main` ngày 28/12: 1.173/1.173 test API (có DB thật) và 711/711 test web. CI chạy trên mọi PR (4A.7). (2) **Đồng thời**: 11 cặp thao tác xung đột của RFQ-14, mỗi cặp bắn đồng thời 20 lượt, 220/220 PASS; kiểm cả bất biến (trạng thái, lịch sử, số báo giá, phần việc, thông báo) chứ không chỉ mã lỗi (K4). (3) **Phân quyền**: bộ SYS-07 phủ bảng quyền P01 … P36, mỗi dòng có ít nhất một ca bị từ chối, cộng test CCCD và audit. (4) **Chạy như người dùng**: script diễn tập K1 … K8 trên trình duyệt thật, 69 bước, chụp ảnh từng bước, bấm giờ (24/12, 69/69 PASS; chạy lại 28/12, 77/77); lượt đầu đã bắt được một lỗi thật (reseed sau khi duyệt hồ sơ làm lần duyệt sau lỗi 500, sửa ở #243). Thêm các đợt quét tay: trạng thái lỗi, bảo mật, axe, hiệu năng (4A.5 … 4A.9) | `07-demo-script.md` §3, §5.1; test `rfq.accept.int.test.ts`, `bid.int.test.ts`, `rfq.int.test.ts`, `rfq.allotments.int.test.ts`; `*.permissions.int.test.ts`; `06-tasks.md` TASK-SYS-07 | Thắng (tổng quan), Huy (đồng thời) |

## 5. Phần của từng người (tự ôn, mở được trong 10 giây)

### 5.0. Ai trả lời phần nào

Chia theo module trong `CLAUDE.md`. Người trả lời chính nói trước. Người kia chỉ nói khi người chính mời, hoặc sau khoảng 10 giây im lặng, và mở đầu bằng "Em xin bổ sung". Câu hỏi chạm hai module thì người giữ dữ liệu trả lời phần dữ liệu, người kia nói phần giao diện.

| Chủ đề giảng viên hỏi | Module | Trả lời chính | Đỡ | Câu cần ôn |
|---|---|---|---|---|
| Đăng nhập, phiên, refresh, khóa đăng nhập, phân quyền, đổi mật khẩu | AUTH | Thắng | Huy | TH2, TH3, 4A.1; §3.7 |
| Duyệt hồ sơ, khóa / mở khóa tài khoản, nhật ký kiểm toán, Admin không phân bổ đơn | ADM | Thắng | Huy | TH1, TH4, TH5, 4A.9; 4.4 |
| Tin tức, bản đồ, thông báo, polling | NEWS, MAP, NTF | Thắng | Trí | 4.7, 4.8 |
| Khung dự án, Docker, triển khai, VPS / tunnel, seed, CI, `npm audit` | SYS | Thắng | Trí | 4.1, 4.9, 4.10, 4A.2, 4A.5, 4A.7 |
| Showroom, sản phẩm, lô, nhật ký sản xuất, trang QR, ảnh | SHOW, PROD, BATCH, QR, MEDIA | Trí | Thắng | T1, T2, T4, T5, T6 |
| Giao diện, design system, hiệu năng trang công khai, three.js | Web (Trí) | Trí | Huy | T7, 4A.3, 4A.6, 4A.8; 4.2, 4.5, 4.11, 4.12; §3.3, §3.4 |
| Sàn yêu cầu, báo giá kín, chốt và chia đơn, phần việc, hết hạn | RFQ, BID | Huy | Thắng | H1 … H5 |
| Đồng thời, `FOR UPDATE`, cột `version`, state machine | RFQ, BID (dùng chung `shared/db/tx.ts`) | Huy | Thắng | H1, H4, 4A.4; K4 |
| Câu chung: quy trình spec, dùng AI, Git và review, test | Cả nhóm | Thắng mở đầu | Người có module liên quan | 4.3, 4A.10; §3.5 |

### 5.1. Trí (SHOW, PROD, BATCH, QR, MEDIA, design system)

| # | Hỏi | Đáp | Mở |
|---|---|---|---|
| T1 | Từ lúc hộ tải ảnh lên tới lúc hiển thị, ảnh đi qua những bước nào? | Multer nhận tệp (tối đa 10 MB) → Sharp đọc định dạng thật → xoay theo EXIF, bỏ metadata → tạo 3 bản WebP 300 / 800 / 1.600 px → lưu `MediaAsset`. Ảnh gắn vào showroom hay mốc thì được "claim"; ảnh không ai dùng thì bị job `cleanupMedia` dọn. Ảnh kín đi qua API có kiểm quyền (`decideMediaAccess`) | `modules/media/media.processing.ts`, `media.access.ts`, `jobs/cleanupMedia.ts` |
| T2 | Mã lô có đoán được không? | 10 ký tự lấy ngẫu nhiên bằng `crypto.randomInt` từ bảng 31 ký tự đã bỏ ký tự dễ nhầm (0/O, 1/I/L), nên có khoảng 8 × 10^14 tổ hợp. Mã do máy chủ cấp, không lộ id trong DB | `modules/batch/batch.code.ts` |
| T3 | Ảnh QR được tạo ở đâu? | Ở web, bằng thư viện `qrcode` (ADR-06); server chỉ trả URL công khai `PUBLIC_BASE_URL/lo/:code`. In tem 2 / 3 / 4 cm có viền trắng 4 ô để điện thoại quét được | SCR-25; `tools/demo/print-qr.mjs` |
| T4 | Sửa mốc thì trang QR có cập nhật ngay không? | Có. Sau khi ghi mốc, service xóa cache `cache:trace:<code>`, nên lần mở sau đọc dữ liệu mới thay vì chờ hết 30 giây | `batch.service.ts` (`invalidate`) |
| T5 | Showroom được công khai khi nào? | Khi đủ điều kiện BRULE-09: có ảnh bìa, câu chuyện, tọa độ… Máy chủ trả `missingForPublish`; slug được cấp ở lần công khai đầu (khóa `lockSlugAllocation` để hai hộ không nhận trùng slug) rồi giữ cố định | `modules/show/show.service.ts`, `show.repository.ts` |
| T6 | "Dấu vân tay" trên phiếu nguồn gốc là gì? | Mã băm SHA-256 của nhật ký công khai, tính bằng Web Crypto ở trình duyệt. Lần quét sau mà nhật ký bị sửa thì mã băm khác. Phiếu ghi rõ đây không phải giấy chứng nhận của cơ quan nhà nước | `features/qr/passport.ts` |
| T7 | CSS của các trang có giẫm lên nhau không? | Từng có lỗi: CSS của chunk nạp lười vẫn ở lại khi chuyển trang. Nhóm đặt quy tắc mọi lớp trong `features/` có tiền tố `vc-` và tên duy nhất toàn dự án; có test `cssCollisions.test.ts` chặn tên trùng | `shared/ui/cssCollisions.test.ts` |

5 câu khó nhất của Trí: T1, T2, T4, T5, T6 (đã có ở bảng trên). T3 và T7 dễ hơn, ôn sau.

### 5.2. Thắng (AUTH, ADM, NEWS, MAP, NTF, SYS)

Đường dẫn tính từ `apps/api/`.

| # | Hỏi | Đáp | Mở |
|---|---|---|---|
| TH1 | Access token còn hạn 15 phút, sao khóa tài khoản là hộ bị đá ra ngay? | Mỗi request, `authenticate` không chỉ kiểm chữ ký JWT mà còn kiểm phiên `sid` (Redis, rồi DB) và trạng thái tài khoản. `lockUser` chạy trong một transaction: đặt `LOCKED`, rút mọi báo giá `Submitted` của hộ (ST-14 biến thể, NTF-04), ghi audit. Sau commit: xóa phiên và cache phiên (`revokeSessions`), xóa cache công khai (pin bản đồ, showroom, trang lô, sàn), nên lần gọi kế tiếp trả 401. Diễn tập 24/12: phiên cũ bị đưa về Đăng nhập ngay ở lần tải trang sau; đăng nhập lại báo ERR-AUTH-08 kèm lý do | `src/modules/adm/adm.accounts.service.ts` (`lockUser`), `src/shared/auth/authenticate.ts` (`resolveUser`); test `adm.locks.int.test.ts` "revokes the session and records one lock and one unlock" |
| TH2 | Refresh token xoay vòng thì mở nhiều tab cùng refresh có bị đăng xuất không? | Không. DB chỉ lưu băm của refresh token. `rotateSession` khóa dòng phiên; tab thắng ghi cặp cookie cũ → mới vào Redis **trước khi commit** (`rememberRotation`). Tab chờ khóa thấy cookie cũ đã đổi thì nhận lại đúng cookie mới trong 30 giây (`ROTATION_GRACE_SECONDS`, `replayRotation`). Sau đăng xuất, khóa hay đổi mật khẩu thì không trả lại nữa (#158) | `src/modules/auth/auth.service.ts` (`refreshSession`, `replayRotation`), `auth.grace.ts`; test `auth.int.test.ts` "rotates once for concurrent refreshes and hands every caller the same new cookie", "does not replay a rotation after logout" |
| TH3 | Chống dò mật khẩu và dò email thế nào? | Khóa 15 phút sau 5 lần sai một email, hoặc 20 lần sai từ một IP, đếm trong Redis. Email không tồn tại vẫn chạy `bcrypt.compare` với một băm giả (`DUMMY_HASH`), nên thời gian trả lời và lỗi ERR-AUTH-06 giống hệt, không đoán được email nào có tài khoản. Trạng thái "bị khóa" chỉ được báo sau khi mật khẩu đúng. Redis lỗi thì vẫn kiểm mật khẩu, không chặn toàn bộ đăng nhập | `src/modules/auth/auth.service.ts` (`login`), `auth.lockout.ts`; test `auth.int.test.ts` "only discloses an account lock after password verification", "locks one IP after twenty failures across different emails"; `auth.lockout.test.ts` |
| TH4 | Hai Admin cùng bấm Duyệt và Từ chối một hồ sơ thì sao? | `reviewProfile` khóa dòng hồ sơ bằng `SELECT … FOR UPDATE` (`lockRow`), đọc lại trạng thái, chỉ xử lý nếu còn `PENDING`; người thua nhận ERR-ADM-07. Duyệt, tạo showroom Nháp, gửi NTF-16 và ghi audit nằm trong cùng transaction: hoặc đủ cả, hoặc không có gì. Chủ hồ sơ đang bị khóa thì cả hai quyết định đều bị từ chối (ERR-ADM-12) | `src/modules/adm/adm.service.ts` (`reviewProfile`), `src/shared/db/tx.ts` (`lockRow`); test `adm.int.test.ts` "commits exactly one racing decision" (20 lượt) |
| TH5 | Nhật ký kiểm toán có sửa hay xóa được không, kể cả bằng SQL? | Không. Migration `immutable_logs` gắn trigger chặn `UPDATE` / `DELETE` trên `AuditLog` và `StatusHistory` (báo lỗi "append-only"). Audit được ghi trong cùng transaction với thao tác: thao tác hỏng thì dòng audit cũng rollback, không có dòng "ma". Xem báo giá đã đóng (K6) ghi `RFQ_VIEW_CLOSED_BIDS` trước khi trả dữ liệu | `prisma/migrations/20261119000100_immutable_logs/migration.sql`; test `adm.audit.int.test.ts` "leaves zero audit rows when the operation fails after auditing" |

Ôn thêm: §3.7 câu 7.1 … 7.4, 7.6; §3.8; bản đồ react-leaflet và cache `cache:map:pins` (công khai showroom xóa cache này, nên hộ mới hiện ngay: diễn tập K1 24/12).


### 5.3. Huy (RFQ, BID)

Đường dẫn tính từ `apps/api/`.

| # | Hỏi | Đáp | Mở |
|---|---|---|---|
| H1 | Buyer bấm Chốt đúng lúc hộ sửa giá hoặc rút báo giá thì sao? | Mọi thao tác ghi trên một yêu cầu đi qua `withRequestLock`: khóa dòng `QuoteRequest` bằng `FOR UPDATE`, rồi khóa các dòng `Bid` theo thứ tự id tăng dần để không deadlock. Khi chốt, web gửi kèm số phiên bản báo giá Buyer đã xem (`seenVersion`). Hộ sửa giá sau lúc Buyer xem thì `currentVersion` khác, chốt bị từ chối ERR-RFQ-11 và trả bảng báo giá mới nhất. Báo giá đã rút thì ERR-RFQ-12. Bên nào lấy khóa trước thì thắng, bên sau thấy trạng thái mới | `src/shared/db/tx.ts` (`withRequestLock`, `lockRow`), `src/modules/rfq/rfq.service.ts` (chốt báo giá); test `rfq.accept.int.test.ts` cặp 1 … 6, mỗi cặp 20 lượt (K4) |
| H2 | Quy tắc chốt nhiều báo giá là gì? Thiếu số lượng thì sao? | Tổng số lượng các báo giá được chọn phải **≥** số lượng yêu cầu; thiếu thì ERR-RFQ-10 báo còn thiếu bao nhiêu chiếc, không thay đổi gì (K3 bước 2). Đủ thì trong một transaction: yêu cầu sang Accepted (ST-09), báo giá được chọn thành Accepted, báo giá còn lại thành Rejected, mỗi hộ được chọn có một phần việc (`Allotment`) ghi đúng phiên bản giá đã chốt, kèm thông báo | `src/modules/rfq/rfq.service.ts` (kiểm `selectedQuantity < requestedQuantity`); test `rfq.accept.int.test.ts` |
| H3 | "Báo giá kín" làm ở đâu: giao diện ẩn hay máy chủ không trả? | Máy chủ không trả. `rfq.mapper.ts` xếp người xem vào 8 lớp V1 … V8 (Buyer chủ yêu cầu, hộ đã báo giá, hộ chưa báo giá, Admin, Guest…) rồi chỉ đưa vào JSON các trường lớp đó được thấy. Hộ chỉ thấy báo giá của mình; Guest không có mô tả, hạn giao, công đoạn. Hộ thấy tên Buyer là đúng thiết kế (D4 / D5) | `src/modules/rfq/rfq.mapper.ts` (`seesD2`, `seesD4D5`, `seesContact`); test `rfq.read.int.test.ts`, `bid.int.test.ts` (các kiểm tra `not.toHaveProperty`); K5 bước 4 |
| H4 | State machine chặn chuyển trạng thái sai ở đâu? Có ghi lịch sử không? | Mọi chuyển trạng thái đi qua một hàm `transition()` với bảng `TRANSITION_RULES` (mã ST-xx, trạng thái nguồn → đích, điều kiện). Chuyển sai thì báo lỗi trước khi ghi. Trạng thái mới và dòng `StatusHistory` ghi trong cùng transaction; lịch sử là append-only (trigger). Hai chuyển trạng thái đồng thời chỉ một bên ghi | `src/modules/rfq/rfq.state.ts`; test `rfq.transition-matrix.int.test.ts` "is exhaustive and remains synchronized with the exported rule table", "serializes concurrent transitions and records the winning ST-02 exactly once" |
| H5 | Hết hạn nhận báo giá xử lý thế nào nếu job chưa kịp chạy? | Cơ chế kép (ADR-04). Job 5 phút quét yêu cầu quá hạn, chuyển ST-07 / ST-08, bỏ qua dòng đang bị khóa (`SKIP LOCKED`) để lần sau xử lý. Ngoài ra, ngay sau khi khóa yêu cầu, `withRequestLock` gọi `applyExpiryIfDue`: quá hạn thì commit `EXPIRED` và NTF-10 trước, rồi mới trả lỗi (ERR-RFQ-08 / ERR-BID-06). Không ai gửi được báo giá sau hạn, kể cả trong 5 phút trước khi job chạy | `src/modules/rfq/rfq.expiry.ts`, `src/jobs/expireQuoteRequests.ts`; test `expireQuoteRequests.int.test.ts` "skips a locked request without blocking and processes it on the next run", `rfq.state.int.test.ts`; K8 |

Ôn thêm: §3.1 câu 1.3 … 1.5, 1.8; §3.7 câu 7.5; bộ test 11 cặp xung đột (`07-demo-script.md` K4).

## 6. Số liệu cần nhớ

| Số liệu | Giá trị | Nguồn |
|---|---|---|
| Yêu cầu chức năng | 112 FR còn hiệu lực (89 Must + 23 Should), 12 FR đã hủy | `03-SRS.md` v1.2 |
| Hợp đồng | 102 operation (`openapi.yaml` 1.5.0), 26 model | `04-design.md` |
| Test | 189 file; 1.173 test API, 711 test web, đạt hết (CI trên `main`, 28/12); diễn tập K1 … K8 bằng script 69/69 bước (24/12), 77/77 bước (28/12) | GitHub Actions, lượt CI của `main` 067a2d8; `07-demo-script.md` §3 |
| Đồng thời | 11 cặp xung đột × 20 lượt = 220 lượt PASS | K4 |
| Phiên | Access JWT 15 phút; refresh 7 ngày, xoay vòng; bcrypt cost 10 | `auth.tokens.ts`, `session-cache.ts` |
| Khóa đăng nhập | 5 lần / email, 20 lần / IP trong 15 phút; API 600 request / phút / IP | `auth.lockout.ts`, `env.ts` |
| Cache công khai | 30 giây (Redis) + `max-age=30` ở trình duyệt, tổng ≤ 60 giây | ADR-10, `04-design.md` §9 |
| Ảnh | Tối đa 10 MB; WebP 300 / 800 / 1.600 px | `media.processing.ts` |
| Trang QR | 1,55–1,65 giây (4G giả lập, 10/12) | `07-demo-script.md` §3 |
| Tự cập nhật | Chuông thông báo 30 giây; bàn bạc 6 giây; quản lý yêu cầu 8 giây; sàn 10 giây; xưởng 15 giây | `07-demo-script.md` §1.5 |
| Hết hạn | Job 5 phút; hạn có hiệu lực tới 23:59:59 giờ VN; N = 7 ngày | ADR-04 |

## 7. Việc còn lại trước 14/01/2027

| Việc | Ai | Trạng thái |
|---|---|---|
| Diễn tập toàn bộ theo `07-demo-script.md` §2 trên máy demo chính thức, bấm giờ ≤ 15 phút | Cả nhóm | Đã chạy tự động trên laptop Trí ngày 24/12 (69 bước PASS, phần máy khoảng 4 phút, `07-demo-script.md` §5.1). Còn lượt có người dẫn và lời nói trên máy demo chính thức |
| Mỗi người trả lời thử §3 – §5 của mình, mở bằng chứng trong 10 giây | Cả nhóm | Chưa làm |
| In tem QR 2 cm từ link sẽ dùng hôm demo, quét bằng 2 điện thoại | Trí | Chưa làm (in lại mỗi lần đổi link tunnel) |
| Chốt có làm VPS (SYS-09) hay không; nếu không thì chọn phương án tunnel hoặc LAN | Thắng | Chưa chốt |
| Mở trang QR K2 một lần trước buổi demo để cache nóng (lần đầu 3,08 giây) | Trí | Làm vào hôm demo |
| Tạo bản lưu `k6` (có yêu cầu vi phạm cho K6) trên máy demo | Thắng | Chưa làm (`07-demo-script.md` §5.2) |
| Bổ sung tên bài, tác giả, người đồng ý và ngày đồng ý cho nhạc nền trong `apps/web/public/audio/CREDITS.md` | Trí | Chờ thông tin |

## Phụ lục A. Đối chiếu đề bài ↔ FR ↔ màn hình

Dùng khi giảng viên chỉ vào một dòng của đề bài và hỏi "chỗ này làm ở đâu". Mã `ĐB-…` lấy từ `02-BRD.md` §14.1, mã FR từ `03-SRS.md` §4 và §11.1, route từ `05-ui-spec.md` §1. Bảng chỉ ghi FR còn hiệu lực. Cột **Demo** là kịch bản trong `07-demo-script.md`.

### A.1. Chức năng theo vai trò (đề bài §2, §3)

| Mục đề bài | Yêu cầu | FR chính | Màn hình (route) | Code | Demo | Ai |
|---|---|---|---|---|---|---|
| ĐB-2 | "Triển lãm số": mỗi hộ một không gian riêng kể chuyện làm nghề | FR-SHOW-07 (công khai, URL cố định), FR-SHOW-08 (trang showroom), FR-SHOW-09 (danh bạ), FR-SHOW-11 (trang chủ) | SCR-01 `/`, SCR-02 `/showroom`, SCR-03 `/showroom/:slug` | `modules/show/`, `features/show/`, `features/home/` | K1 bước 4–5 | Trí (trang chủ: Thắng) |
| ĐB-3.A1 | Artisan quản lý hồ sơ xưởng: lịch sử gia đình, ảnh xưởng, chứng nhận | FR-SHOW-01 (hồ sơ, câu chuyện), FR-SHOW-02 (chứng nhận), FR-SHOW-03 (thư viện ảnh), FR-SHOW-04 (danh mục, công đoạn), FR-SHOW-10 | SCR-21 `/xuong/showroom` (thẻ Hồ sơ xưởng, Thư viện ảnh, chứng nhận) | `show.service.ts` (`missingForPublish`) | K1 bước 4 | Trí |
| ĐB-3.A2 | Đăng sản phẩm, kèm giá và nhật ký sản xuất | FR-PROD-02 … 05 (sản phẩm), FR-BATCH-01 … 07 (lô, mốc). Giá là "giá tham khảo" vì không bán lẻ (BRULE-10) | SCR-22 `/xuong/san-pham`, SCR-23 form sản phẩm, SCR-24 `/xuong/lo`, SCR-25, SCR-26 form mốc | `modules/prod/`, `modules/batch/` | K2 | Trí |
| ĐB-3.A3 | Nhận và chào giá các yêu cầu báo giá | FR-RFQ-05 (ghép hộ phù hợp), FR-BID-01 (gửi kín), FR-BID-02 … 05 (sửa thành phiên bản mới, rút, gửi lại), FR-BID-07, FR-BID-09, 10 (bàn bạc) | SCR-20 `/xuong`, SCR-10 `/san-yeu-cau`, SCR-28 form báo giá, SCR-27 `/xuong/bao-gia`, SCR-29 | `modules/bid/` | K3, K5 | Huy |
| ĐB-3.B1 | Xem sản phẩm theo hộ hoặc theo phân loại | FR-PROD-01 (danh mục), FR-PROD-06 (lọc theo hộ / phân loại), FR-PROD-07 (chi tiết), FR-PROD-08 (tìm, sắp xếp), FR-SHOW-09 | SCR-04 `/san-pham`, SCR-05 `/san-pham/:productId`, SCR-02 | `prod.service.ts` (`cache:products:*`) | Mở SCR-04, lọc theo hộ | Trí |
| ĐB-3.B2 | Bản đồ làng nghề, biết xưởng nào đang mở cửa đón khách | FR-MAP-01 … 04 (pin, popup, "Đang mở cửa", lọc); dữ liệu từ FR-SHOW-05 (tọa độ), FR-SHOW-06 (giờ mở cửa) | SCR-07 `/ban-do` | `modules/map/`, `shared/lib/openingHours.ts` | K1 bước 5 | Thắng (vị trí, giờ: Trí) |
| ĐB-3.B3 | Buyer tạo yêu cầu báo giá; hệ thống gửi tới hộ phù hợp để chào giá | FR-RFQ-01 … 04 (nháp, đăng), FR-RFQ-03 (tạo từ sản phẩm), FR-RFQ-05 (ghép hộ), FR-NTF-01 (thông báo), FR-RFQ-06, 07 (sàn) | SCR-33 `/mua-si/yeu-cau/moi`, SCR-32 `/mua-si/yeu-cau`, SCR-10, SCR-11 | `rfq.service.ts`, `rfq.notifications.ts` | K3 | Huy, Thắng |
| ĐB-3.C1 | Admin kiểm duyệt, cấp tài khoản cho hộ (đúng người trong làng, tránh hàng nhái) | FR-ADM-01 (đăng ký kèm CCCD, ảnh xưởng), FR-ADM-02 … 07 (hàng chờ, duyệt, từ chối, nộp lại), FR-ADM-08 … 11 (tài khoản, khóa, tạo hộ), FR-ADM-12, 13 (audit) | SCR-14 `/dang-ky/nghe-nhan`, SCR-19 `/xuong/ho-so`, SCR-36 … SCR-40 `/quan-tri/...`, SCR-45 | `modules/adm/` | K1, K7 | Thắng |
| ĐB-3.C2 | Admin quản lý tin tức cộng đồng (giá nguyên liệu, lịch cúp điện, chính sách) | FR-NEWS-01 … 03 (tạo, sửa, xóa), FR-NEWS-04, 05 (xem), FR-NEWS-06 (ghim) | SCR-41 `/quan-tri/tin-tuc`, SCR-42, SCR-08 `/tin-tuc`, SCR-09 | `modules/news/` | Mở SCR-08 | Thắng |

### A.2. Yêu cầu kỹ thuật (đề bài §4)

| Mục đề bài | Yêu cầu | FR chính | Màn hình (route) | Code | Demo | Ai |
|---|---|---|---|---|---|---|
| ĐB-4.1a | Lưu vòng đời lô: mảng mốc thời gian và ảnh chứng minh | FR-BATCH-01 … 06, FR-BATCH-07 (Hoàn thành) | SCR-24 "Sân phơi quạt", SCR-25, SCR-26 | `batch.service.ts`, `batch.repository.ts` | K2 bước 1 | Trí |
| ĐB-4.1b | Tự sinh QR cho mỗi lô; quét ra landing page kể toàn bộ quy trình; cùng lô cùng QR | FR-QR-01 (sinh mã, URL), FR-QR-02 (tải ảnh QR), FR-QR-03 (trang công khai), FR-QR-04 (trạng thái đặc biệt), FR-QR-05 | SCR-25 nút **Tải ảnh QR (PNG)**, SCR-06 `/lo/:code` | `batch.code.ts` (`generateBatchCode`), `qr.mapper.ts`, `features/batch/BatchQr.tsx` | K2 | Trí |
| ĐB-4.2a | State machine báo giá: Draft → Sent → Bidding → Accepted → In Production → Delivered | FR-RFQ-04, FR-RFQ-08, 09, 11 (sửa, hủy, hết hạn), FR-RFQ-13 (chốt), FR-RFQ-15 … 20 (phần việc), FR-RFQ-21, 22 (lịch sử), FR-BID-06, FR-BID-13 | SCR-34 `/mua-si/yeu-cau/:requestId`, SCR-30, SCR-31 `/xuong/phan-viec/...` | `rfq.state.ts` (bảng ST-01 …), `rfq.service.ts` | K3, K8 | Huy |
| ĐB-4.2b | Logic khóa bản ghi và cập nhật trạng thái | FR-RFQ-14 (tuần tự hóa, chống lặp), FR-BID-08, FR-BID-12; SRS §5.6 (11 cặp xung đột) | Không có màn hình riêng; lỗi xung đột hiện trên SCR-34, SCR-28 | `shared/db/tx.ts` (`withRequestLock`, `lockRow`), `rfq.schemas.ts` (`seenVersion`), 4 file test ở K4 | K4 | Huy |
| ĐB-4.3a | Tích hợp API bản đồ (Google Maps hoặc Leaflet) | FR-MAP-01 | SCR-07 `/ban-do` | `features/map/` (react-leaflet + OpenStreetMap) | K1 bước 5 | Thắng |
| ĐB-4.3b | Pin theo tọa độ; bấm pin xem popup thông tin hộ | FR-MAP-01, FR-MAP-02; tọa độ từ FR-SHOW-05 | SCR-07, chọn điểm trên bản đồ ở SCR-21 | `map.service.ts` (`cache:map:pins`) | K1 bước 5 | Thắng |
| ĐB-4.4a | Giao diện đẹp, tập trung vào hình ảnh | FR-MEDIA-09 (bố cục lấy ảnh làm trung tâm), FR-SHOW-11 | Tất cả; điểm nhấn ở `07-demo-script.md` §2.9 | `05-ui-spec.md` §2, `shared/ui/` | §2.9 | Trí |
| ĐB-4.4b | Upload nhiều ảnh; tối ưu, đổi kích thước ở backend để danh sách hàng trăm sản phẩm không chậm | FR-MEDIA-01 (nhiều ảnh một lần), FR-MEDIA-02 (kiểm tra từng tệp), FR-MEDIA-03 (3 kích thước), FR-MEDIA-04, FR-MEDIA-05 (thumbnail, tải dần), FR-MEDIA-08 (ảnh kín) | Bộ tải ảnh ở SCR-14, 21, 23, 26, 33, 42; thumbnail ở SCR-02, 04, 05, 06 | `media.processing.ts` (Sharp, WebP 300 / 800 / 1.600), `media.access.ts` | K1 bước 4 (tải ảnh) | Trí |

### A.3. Điều chỉnh của giảng viên

| Mục | Yêu cầu | FR chính | Màn hình (route) | Code | Demo | Ai |
|---|---|---|---|---|---|---|
| GV-01 | Admin không nhận đơn, không phân bổ đơn; Buyer tự chọn hộ, BQL chỉ giám sát | Buyer chốt: FR-RFQ-13. Admin giám sát: FR-RFQ-23 (bảng điều phối chỉ có số báo giá), FR-RFQ-24 (xem báo giá đã đóng, ghi audit trước), FR-RFQ-10 (hủy yêu cầu vi phạm), FR-ADM-12 | SCR-43 `/quan-tri/dieu-phoi`, SCR-44, SCR-45 `/quan-tri/nhat-ky` | `rfq.mapper.ts` (lớp người xem V5, V6: không có nút chọn hộ) | K6 | Huy, Thắng |

### A.4. Phần không làm theo nghĩa đen của đề bài

| Đề bài | Nhóm làm | Lý do |
|---|---|---|
| §2 "giúp BQL phân bổ các đơn hàng lớn" | Buyer tự chọn một hoặc nhiều hộ để chia đơn; BQL chỉ giám sát | GV-01 |
| §3 "Đăng tải sản phẩm: không chỉ có giá bán" | Sản phẩm có "giá tham khảo", không có giỏ hàng, không thanh toán | BRULE-10, OI-03: sản phẩm là "Triển lãm số", mua sỉ đi qua sàn báo giá |
| §3 "Khách hàng (Buyer / Tourist)" | Tourist là Guest: xem mọi trang công khai, quét QR, xem bản đồ mà không cần tài khoản. Buyer phải đăng ký để tạo yêu cầu | `02-BRD.md` §5.2 (vai trò người dùng) |
| §3 "hệ thống sẽ gửi yêu cầu này đến các hộ gia đình phù hợp" | Mọi hộ đã duyệt đều thấy yêu cầu trên sàn; hộ trùng danh mục / công đoạn được thông báo và xếp ưu tiên | BR-35, BRULE-57: không giấu yêu cầu với hộ nào, để công bằng |

## Phụ lục B. Sản phẩm phải nộp hoặc trình bày

Đề bài chỉ yêu cầu rõ ba điều: nhóm 3 sinh viên, tự chọn công nghệ, và **demo trực tiếp tại buổi vấn đáp, không cần slide hay tài liệu** (`00-de-bai.md` §1). Đề bài không yêu cầu nộp báo cáo, video hay hướng dẫn cài đặt.

Bảng dưới gồm ba nhóm: điều đề bài ghi rõ, các tiêu chí chấm, và những thứ không ghi trong đề nhưng cần có để buổi demo chạy được.

| # | Yêu cầu | Nguồn | Bằng chứng / file | Còn thiếu (23/12) |
|---|---|---|---|---|
| B1 | Nhóm 3 sinh viên | §1 | Bảng phân công module trong `CLAUDE.md`; `01-quyet-dinh-nghiep-vu.md` | – |
| B2 | Tự chọn công nghệ | §1 | Tech stack ở `01-quyet-dinh-nghiep-vu.md`; lý do từng lựa chọn ở các ADR trong `04-design.md` | – |
| B3 | Demo trực tiếp tại buổi vấn đáp | §1 | `07-demo-script.md`: kịch bản K1 … K8, checklist ngày vấn đáp ở §5; lượt diễn tập tự động 24/12 có bấm giờ và bộ ảnh dự phòng (§5.1, §5.3) | Lượt có người dẫn trên máy demo chính thức (§7) |
| B4 | Không cần slide hay tài liệu | §1 | Slide "vCraft – Slide vấn đáp" chỉ dùng khi không chạy được bản nào (`07-demo-script.md` §5.3, mức 3) | – |
| B5 | Theo lịch thi của Nhà trường | §1 | Ngày 14/01/2027 | Giờ và phòng thi: theo thông báo của Nhà trường, không ghi trong repo |
| B6 | Chức năng cho 3 vai trò và 4 yêu cầu kỹ thuật | §3, §4, GV-01 | Phụ lục A | Các điểm không làm theo nghĩa đen của đề, kèm lý do: A.4 |
| B7 | 9 tiêu chí chấm | Bảng tiêu chí | Bằng chứng theo từng tiêu chí: §2; câu hỏi: §3 | – |
| B8 | Môi trường demo truy cập được từ điện thoại (để quét QR) | §4.1 (ngầm định) | VPS (TASK-SYS-09) hoặc Cloudflare Tunnel, theo README mục "Triển khai bản demo"; phương án dự phòng ở `07-demo-script.md` §4 và §5.3 | **SYS-09 chưa xong**: cần Thắng chốt dùng VPS hay tunnel (§7) |
| B9 | Hướng dẫn cài đặt và chạy | Ngầm định | README mục "Chạy lần đầu", đã chạy thử trên bản clone sạch ngày 23/12 (#231) | – |
| B10 | Tài khoản demo theo vai trò | Ngầm định | Bảng tài khoản trong README; vai trò theo máy ở `07-demo-script.md` §1.1 – §1.2 | – |
| B11 | Dữ liệu mẫu | Ngầm định | `npm run seed`: 10 xưởng công khai, kèm yêu cầu báo giá cho K3 … K8. Bản lưu khôi phục được: `deploy/demo-snapshot.*` | Bản lưu `k6` (có yêu cầu vi phạm cho K6) chưa tạo trên máy demo |
| B12 | Tem QR in sẵn cho K2 | §4.1 (ngầm định) | `tools/demo/print-qr.mjs`; các bước ở `07-demo-script.md` §5.4 | Chưa in từ URL sẽ dùng hôm demo |
| B13 | Mã nguồn | Ngầm định | Repo GitHub `Messionly1/vCraft_WEB`, đang để công khai | – |
| B14 | Quyền dùng ảnh và âm thanh | Ngầm định (câu hỏi 3.4) | Ảnh: `apps/api/prisma/seed/assets/CREDITS.md`, `XIN-PHEP.md`, `apps/web/src/features/home/assets/CREDITS.md` | **Âm thanh**: `apps/web/public/audio/CREDITS.md` còn thiếu tên bài, tác giả, người đồng ý và ngày đồng ý. Cần Trí bổ sung, không tự điền |
| B15 | Báo cáo, video | – | Đề bài không yêu cầu | – |
