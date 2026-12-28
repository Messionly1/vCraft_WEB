# context.md – Ngữ cảnh nhanh cho mỗi session

> Đọc file này **trước** khi mở tài liệu khác. Chỉ mở đúng đoạn cần (grep theo ID, dùng chỉ mục dòng ở §6).
> Cập nhật §2 và §8 ở cuối mỗi session có thay đổi đáng kể. Giữ file ngắn: chi tiết nằm trong `docs/`.

## 1. Dự án trong 5 dòng

- vCraft: "Triển lãm số" cho **làng quạt Chàng Sơn**. Mỗi hộ (Artisan) một showroom; mỗi lô hàng một QR dẫn tới trang truy xuất; mua sỉ qua **sàn yêu cầu báo giá** với **báo giá kín**. **Không bán lẻ.**
- Vai trò: Guest, Buyer, Artisan (Chờ duyệt / Đã duyệt / Từ chối, có thể Bị khóa), Admin. **Admin không nhận đơn, không chọn hộ thay Buyer** (điều chỉnh GV-01).
- Nhóm 7, INT3306 Fall 2026: Thắng (tech lead: AUTH, ADM, NEWS, MAP, NTF, SYS, trang chủ TASK-SHOW-05 / FR-SHOW-11) · Phạm Vinh Trí (quản lý và trưng bày showroom, PROD, BATCH, QR, MEDIA, design system) · Huy (RFQ, BID, khóa bản ghi, state machine).
- Deadline theo đề **14/12/2026**. **Lịch vấn đáp: 14/01/2027** (Trí báo lịch, 09/12); demo vấn đáp trực tiếp. Chấm: chức năng 0,35 · giao diện 0,2 · thiết kế 0,1 · hiệu năng (AJAX, không tải lại) 0,1 · còn lại 0,05 mỗi mục.
- Stack đã chốt (không thêm thư viện lớn nếu chưa có ADR): React 18 + Vite + TS + React Router + Tailwind + react-leaflet + `qrcode` · Node 20 + Express + TS + Prisma 6 + Zod + JWT + bcrypt + Multer + Sharp · PostgreSQL 16 · Redis 7 · Docker Compose · Vitest + Supertest · openapi-typescript.

## 2. Trạng thái hiện tại (cập nhật: 28/12/2026)

| Hạng mục | Trạng thái |
|---|---|
| BRD v1.3, SRS v1.2, Design v1.3 | **Approved** (23/12, PR #216): đổi dòng Trạng thái theo bảng duyệt đủ 3 chữ ký (19–20/11); design ghi rõ các bản 1.4 … 1.11 là thay đổi sau đóng băng, đã duyệt qua PR theo §13 |
| Hợp đồng | `openapi.yaml` 1.5.0 (102 operation, tách `QuoteRequestCreateInput` / `UpdateInput`), `schema.prisma` (26 model), đã qua validate / lint. Tag `contract-v1.5.0` trên `main` (7eae1bc, 23/12). **Đóng băng 21/11/2026**: đổi hợp đồng phải mở PR `contract: …` và được 2 người duyệt. Branch protection không bật được (repo private gói Free), nên quy tắc này dựa vào kỷ luật nhóm |
| `docs/05-ui-spec.md` | v0.50 (0.46 … 0.49: SCR-10, 11, 41, 42 và rà phần thân 23–24/12; 0.50: bàn tính sỉ SCR-05, xem trước SCR-33 của Huy). Trước đó (0.36 … 0.45: đợt QA 22/12 và đợt UX 35–42 ở #203 … #213, changelog gom ở #212: bến sông phần việc SCR-30 / 31, tờ lịch xé SCR-20, quạt hoàn thiện showroom SCR-21, thanh lối tắt xưởng, sân đình SCR-36 / 37, thư báo giá SCR-28, lá đơn SCR-19, sân phơi quạt SCR-24); trước đó 0.22 … 0.35 (chủ đề nghệ thuật cho dải đầu trang §2.5, khung tranh trang chi tiết, "Đêm hội làng" ở SCR-01) và đợt UX 7 … 17 (tường quạt SCR-04, chi tiết SCR-05, bảng cáo thị SCR-10, bản đồ theo giờ và cụm quạt SCR-07, quạt báo giá SCR-34, giấy dó / chuông / phiếu chế tác, rà 360 px, khu làm việc nghệ nhân SCR-23 … 26, điều hướng theo vai trò 0.20). §1 bảng route; §2 token (thêm `cham`); §3 `shared/ui` (thêm `stampSeal`, `FanRange`); §4 bố cục màn hình; §5 responsive / trợ năng |
| `docs/06-tasks.md` | v1.2, **đã hoàn tất** (23/12): kế hoạch cho Sprint 0–3, không còn cập nhật. Sprint 0 + Sprint 1 chi tiết (§6.5 ghi phần khung đã có), Sprint 2 có "Cần trước" / "Xong khi", Sprint 3 ở mức task; §10 hướng dẫn giao task cho AI. Việc sau Sprint 3 theo dõi qua PR và §8 |
| Code (28/12) | Mọi TASK đã có code trên `main`, trừ SYS-09 (deploy VPS). #219 (gỡ vòng import) và #226 (giữ phiên khi refresh gặp 5xx) đã merge. Prettier được kiểm trong CI (#202). Chi tiết: Trên `main`: SYS-01 … 08 (SYS-08 kịch bản demo K1–K8, #102), AUTH-01 … 04, ADM-01 … 08, NTF-01 … 03, NEWS-01, MAP-01; SHOW-01 … 05, PROD-01 … 04, BATCH-01, 02, 04, QR-01, 02, MEDIA-01 … 05, 07 (MEDIA-06 đã đo cục bộ và qua tunnel HTTPS #117, chờ đo lại trên VPS); RFQ-01 … 14, BID-01 … 06. Seed demo và các ca hồi quy RFQ/BID đã merge ở #111 … #114, #116. CI chạy migrate và integration test trên PostgreSQL. |
| PR (28/12) | **Đang mở:** #248 (cổng QR cố định, chờ Thắng duyệt), #254 (Huy, danh mục seed RFQ, chờ sửa theo review và gỡ xung đột với #251), #255 (tăng tốc SCR-04, chờ Thắng duyệt). **28/12:** merge #251, #252, #253 của Huy. **23–24/12:** merge các PR từ #201 tới #250, trừ #215, #249 (đã đóng) và #248. **20/12:** Thắng duyệt và merge #184 … #189, #191, #192, #194 … #200; #190 merge 21/12. **Trước đó (ghi ngày 14/12):** **Đã merge:** #1 … #43, #45 … #85, #88 … #90, #92, #94 … #104, #108 … #150, #153 … #183, #193 (13/12: #176 … #179 UX đợt 18–21, #180 vùng chạm 44 px, #181 prefetch SCR-10, #182 seed cân bằng các xưởng, #183 đợt 23 ngõ làng / bảng đình, #193 CI chạy được trên runner tự host). **Đang mở, chưa ai review:** #184 … #192 (đợt 24–30 và sửa seed; #185 có `tools/check-stray-work.sh`), #194 … #196 (đợt 31 khu làm việc, form yêu cầu, bước tiếp theo của Buyer), #197 (timeout test allotment). **Đã đóng không merge:** #151, #152 (thay bằng #164) |
| Seed demo | 4 xưởng thật (#81), dữ liệu nghệ nhân và ảnh thực tế bổ sung ở #109, #110, lô K2 có 9 mốc × 2 ảnh. Dữ liệu ở `apps/api/prisma/seed/assets/workshops/<slug>/workshop.json`, nguồn ảnh ở `assets/CREDITS.md`. Tin tức đã có seed (#99, #109); K7 dùng xưởng `xuong-quat-hoa-an` (#104, #109). Seed RFQ/BID phục vụ demo đã vào `main` (#111, #113). `npm run seed -w apps/api -- --perf` tạo 50 hộ và 500 sản phẩm để đo NFR-01.1; từ #116 (03/12) profile perf nạp kèm các xưởng fixture nên chạy được trên DB trống. **#182 (13/12, đang mở):** sản phẩm công khai Cô Tuấn 27 / Từ Tâm 23 / bà Thuận 9 / anh Đoàn 8 / Hòa An 6; danh mục "Quạt biểu diễn (múa)" có 6 sản phẩm (còn 3 khi K7 khóa Hòa An); lô mới cho bà Thuận, anh Đoàn, Hòa An; ảnh minh họa CC từ Wikimedia ghi ở `CREDITS.md`, câu hỏi xin ảnh thật ở `XIN-PHEP.md`. Lô K2 luôn đứng đầu (`K2_WORKSHOP`), URL K2 không đổi. |
| Tiến độ task (chưa đổi từ 03/12) | **Trí:** đã đối chiếu route phần M3, rà MEDIA-07, chạy K1/K2 cục bộ; đo MEDIA-06 qua tunnel HTTPS và quét QR in 2 cm bằng 2 iPhone + 1 Android đạt (#117). Nhóm tạm dùng quick tunnel thay VPS (03/12, đang test): link đổi thì in lại QR bằng `tools/demo/print-qr.mjs` (#120). Bấm giờ quét QR (iPhone, Chrome): 5,0 s khi Chrome tắt, 4,1 s khi Chrome mở sẵn, đều vượt 3 s; tải trang chỉ 2,1 / 1,8 s, phần còn lại là iOS chuyển sang Chrome. Upload NFR-03.1 chốt dùng số đo trên máy Trí ngày 02/12 (0,84 / 3,33 s). **Huy:** RFQ-10, 12–14, BID-04, 05 đã merge; lỗi seed RFQ với `--perf` đã sửa ở #116. **Thắng:** SYS-08 đã merge (#102), còn triển khai thật SYS-09; tạm có HTTPS qua quick tunnel trên laptop Thắng (xem §8 03/12). **M1, M2 đạt** (Huy chạy K3 Draft → Delivered ngày 28/11). Còn đối chiếu M3 toàn nhóm ngày 05/12 và chạy thử đủ K1–K8. |
| Code của Thắng | Sprint 1 đã merge hết (#7 … #15, #42). Sprint 2: NEWS-01 #69, MAP-01 #70, AUTH-04 #71, NTF-03 #72, ADM-04 #73 (gồm ADM-06, 07), ADM-05 #75, SHOW-05 #74, cấu hình SYS-09 #95 đã merge. Sprint 3: SYS-05 #98, SYS-06 #99, SYS-07 #100, ADM-08 #101, SYS-08 #102 đã merge. Chốt VPS và tên miền trước 05/12 (RISK-08), chạy HTTPS và kiểm tra QR bằng hai điện thoại trước 10/12. |
| Sprint hiện tại | Hết Sprint 3; đang ở giai đoạn hoàn thiện tới hạn gia hạn. **Chưa đạt:** M4 (quét QR trên bản triển khai thật; SYS-09 VPS + tên miền chưa xong, vẫn dùng quick tunnel). Chưa có ngày đóng băng code mới |

## 3. Lịch

| Giai đoạn | Ngày | Mục tiêu |
|---|---|---|
| Sprint 0 | 20–21/11 | Duyệt tài liệu, đóng băng hợp đồng, dựng khung (TASK-SYS-00 … 03) |
| Sprint 1 | 22–28/11 | Nền móng + luồng lõi qua API; module dùng chung là bản thật (M1 28/11) |
| Sprint 2 | 29/11–05/12 | Đủ 112 FR (89 Must + 23 Should); K3 "5.000 quạt" end-to-end trước 02/12 (M2), xong 05/12 (M3) |
| Sprint 3 | 06–12/12 | Seed đầy đủ, test NFR, hoàn thiện UI, VPS + HTTPS, quét QR thật trước 10/12 (M4), diễn tập 12/12 (M5) |
| Dự phòng | 13–14/12 | 13/12 đóng băng code; 14/12 nộp (theo đề); vấn đáp 14/01/2027, xem §1 |

## 4. Quyết định đã chốt (đừng bàn lại)

| Chủ đề | Quyết định | Nguồn |
|---|---|---|
| Bán lẻ | Không có giỏ hàng / mua / thanh toán; sản phẩm chỉ có "giá tham khảo" | BRULE-10, OI-03 |
| Sàn | Mọi Artisan đã duyệt thấy mọi yêu cầu; hộ trùng danh mục / công đoạn được thông báo (NTF-01) và xếp ưu tiên. Guest chỉ thấy danh sách rút gọn | BR-35, BRULE-57 |
| Báo giá | Mỗi hộ 1 báo giá / yêu cầu; sửa = phiên bản mới bất biến; rút được trước khi chốt | BRULE-20 … 22 |
| Chốt | Buyer chọn 1 hoặc nhiều báo giá, tổng số lượng ≥ số lượng yêu cầu; mang theo số phiên bản đã thấy; nguyên tử | BRULE-27, 33, 34 |
| Khóa bản ghi | Dòng `QuoteRequest` là khóa tuần tự (`SELECT … FOR UPDATE` qua `withRequestLock`), `version` optimistic cho phần còn lại | ADR-03, design §5 |
| Hết hạn | Job 5 phút + kiểm tra khi có thao tác (`applyExpiryIfDue`); N = 7 ngày sau hạn nhận báo giá; hạn là ngày lịch, hiệu lực tới 23:59:59 giờ VN | ADR-04, AS-SRS-04 |
| Phần việc | Awarded → In Production → Handed Over → Delivered; cần ≥ 1 lô trước khi bàn giao; không hủy sau khi chốt (xử lý ngoài hệ thống) | BRULE-28 … 32 |
| Dữ liệu kín | Lọc theo lớp người xem V1 … V8 ở **mapper** (trường ngoài quyền không có trong JSON). Cache dùng chung chỉ cho Guest, 60 giây | SRS §6.2, ADR-10 |
| Phiên | Access JWT 15 phút trong bộ nhớ + refresh token xoay vòng trong cookie `vc_rt` HttpOnly; bảng `Session` + Redis để thu hồi ngay | ADR-02, design §4.1 |
| Thông báo | In-app, chèn trong transaction, web polling 30 giây; 1 thao tác → tối đa 1 thông báo / người nhận | ADR-09, AS-SRS-10 |
| Ảnh | Xử lý đồng bộ, 3 bản WebP 300 / 800 / 1.600; tệp kín phục vụ qua API có kiểm quyền | ADR-05, design §7 |
| QR | Mã lô ngẫu nhiên do máy chủ cấp; URL `/lo/:code`; ảnh QR dựng ở web bằng `qrcode` | ADR-06 |
| URL | `/showroom/:slug` (slug cố định từ lần công khai đầu), `/lo/:code`; route khác chốt ở `05-ui-spec.md` | design §17.2 |
| Đo "4G" (NFR-01) | Thông số Lighthouse mobile: RTT 150 ms, 1,6 Mbps. **Không** dùng preset "Slow 4G" của DevTools (RTT 562,5 ms, thực chất là "Fast 3G" cũ). Tải dữ liệu song song với JS (`index.html` + `shared/api`) để có thêm khoảng dư, làm sau | Thắng chốt 22/11 |
| Đã hủy (v1.3 / v1.2) | Quên mật khẩu, email, i18n, thống kê Admin, offline / IndexedDB, Admin quản lý danh mục, ghi chú đính chính, tin "Chỉ Artisan", số tin chưa đọc, giới hạn tần suất upload, dự phòng bản đồ | BRD §6.3, SRS §1 |

## 5. Quy tắc làm việc (tóm tắt `CLAUDE.md` + design)

- Code bám **đúng** `openapi.yaml` và `schema.prisma`. Thấy hợp đồng sai → dừng, báo nhóm, mở PR `contract: …` cần 2 người duyệt (design §13). Không tự sửa trong nhánh tính năng.
- Backend mỗi module: `routes → controller → service → repository` + `schemas` (Zod) + `mapper` (nơi duy nhất chọn trường trả về) + `errors` (thông điệp tiếng Việt) + `index.ts` (API cho module khác). Module khác chỉ gọi qua `index.ts`.
- Handler web / API đặt tên trùng `operationId`. `types.gen.ts` sinh từ `openapi.yaml`, không sửa tay.
- Route của chủ sở hữu dùng tiền tố `/me/...`; quyền sở hữu suy từ máy chủ, không nhận id người khác từ client.
- Lỗi: `ERR-<MOD>-xx`, lỗi dùng chung `ERR-SYS-01 … 04`; bảng ERR → HTTP ở design §10.2 (8 mã HTTP).
- Tài liệu tiếng Việt; code, biến, commit tiếng Anh. Commit: `feat(rfq): accept bids [TASK-RFQ-07, FR-RFQ-13]`. Nhánh `feat/<mod>-<task-id>`, sống ≤ 3 ngày.
- Tài liệu Approved không sửa tùy tiện: tăng version, ghi changelog, giữ ID cũ. ID bỏ ghi "Đã hủy", không tái dùng.

## 6. Chỉ mục đọc nhanh (số dòng gần đúng, ngày 19/11; nếu lệch thì grep tiêu đề)

| File | Đoạn | Dòng |
|---|---|---|
| `docs/03-SRS.md` | §4.0 quy ước chung + kiểm tra chung | 562 |
| | FR theo module: AUTH 594 · ADM 758 · NEWS 1019 · MAP 1129 · SHOW 1216 · PROD 1408 · BATCH 1563 · QR 1710 · MEDIA 1792 · RFQ 1951 · BID 2377 · NTF 2590 | – |
| | §5 state machine (ST, L, A, cặp xung đột 5.6) | 2673 |
| | §6 phân quyền P01 … P36, lớp người xem V1 … V8 × D1 … D14, công bằng C1 … C11 | 2886 |
| | §7 màn hình SCR-01 … 46 + sitemap · §8 NTF-01 … 18 · §9 NFR chi tiết · §10 mã lỗi | 2998 · 3142 · 3178 · 3253 |
| `docs/04-design.md` | §3 cấu trúc thư mục + giao diện giữa module (3.3) | 71 |
| | §4 phiên, middleware · §5 khóa bản ghi · §6 Expired · §7 ảnh · §8 QR · §9 Redis · §10 quy ước API | 161 · 224 · 349 · 370 · 448 · 463 · 513 |
| | §12 seed + kịch bản demo K1 … K8 + chiến lược test · §14 ADR · §15 FR → operation | 584 · 660 · 799 |
| `docs/02-BRD.md` | §5.3 ma trận quyền F01 … F26 · §8 BR · §9 BRULE + bảng ST (9.5) | 137 · 412 · 563 |
| `docs/contracts/openapi.yaml` | paths từ dòng 55; `components` từ dòng 2049. Tìm operation: `grep -n "operationId: acceptBids"` | – |
| `docs/06-tasks.md` | §2 rà soát · §4.2 bảng giao nhận + hạn · §6 Sprint 1 (§6.5 đã có trong khung) · §7 Sprint 2 · §8 Sprint 3 · §9 FR → TASK · §10 giao task cho AI | – |

Mẹo: để làm một task, đọc dòng task trong `06-tasks.md` (và dòng ở §6.5) → FR trong SRS (grep `^#### FR-RFQ-13`) → operation trong `openapi.yaml` → model trong `schema.prisma`. Không cần đọc BRD trừ khi truy vết.

## 7. Lệnh hữu ích

```bash
npx --yes prisma@6 validate --schema apps/api/prisma/schema.prisma   # cần DATABASE_URL giả
npx --yes @redocly/cli@1 lint docs/contracts/openapi.yaml
```
Dev / test / seed / sinh mã: xem bảng lệnh trong `README.md`. Sau khi đổi hợp đồng: `npm run gen:api-types`. Mã lỗi: `python -X utf8 tools/gen-errors.py`.

## 8. Nhật ký tiến độ (mới nhất ở trên, mỗi dòng ≤ 2 câu)

| Ngày | Ai | Nội dung |
|---|---|---|
| 28/12 | Trí | Review #251 … #254 của Huy (chạy đủ test API, web trên bản gộp), merge #251, #252, #253, yêu cầu sửa #254. Mở #255: nội dung chính của SCR-04 trên điện thoại yếu 4,56 → 3,32 s (đo xen kẽ 7 lần, máy rảnh), đo thêm hai lượt được 2,49 và 2,94 s nên coi là sát mốc 3 s; số đo ở `docs/perf/media-06.md` §4. |
| 28/12 | Trí | Gộp thử #248 + #255 + #256: test API 1.173/1.173, web 722/722, diễn tập K1 … K8 bằng script 77 bước không lỗi. Lộ lỗi chữ "Xưởng Xưởng Quạt Từ Tâm" ở thông báo K3, sửa ở #257 (NTF-11, NTF-12 theo SRS §8). |
| 28/12 | Trí | **Trước vấn đáp:** hạn báo giá trong seed chỉ dài 14 ngày, nên phải seed lại ngày 13/01 rồi chụp lại bản lưu (#248, `07-demo-script.md` §5.2). Đã thử: seed lại trên cùng DB giữ nguyên mã lô, tem QR đã in vẫn dùng được. |
| 23/12 | Trí (A) | **Chạy 3 session song song** (A: merge PR, B: QA, C: tài liệu, điều phối qua `../vcraft-wt/_coord/2312-plan.md`). Merge #201, #203 … #214 sau khi sửa review (#201 bỏ ảnh bìa lộ mặt người thật, ảnh CC BY-NC-ND về bản gốc; #205; #208) và #202 (CI kiểm Prettier). Mở #219 (gỡ 4 vòng import qua barrel), #226 (refresh gặp 5xx thì thử lại, giữ phiên), #228 (CI hủy lượt cũ khi push mới, bỏ qua PR chỉ sửa docs). **Lưu ý CI:** runner `vcraft-ci-runner` chết (exit 137) lúc 02:00 nên #215 đỏ oan; lượt "queued" không có job thì phải hủy rồi chạy lại. |
| 23/12 | Trí (B) | QA bản gộp (4 vai trò × 375 / 1.440 px, K3 chạy tay): không có lỗi chức năng. #222, #223 hiệu năng: LCP SCR-04 3,4 → 2,2 s (4G, CPU 4×), trang chủ hết chiếm 77–98 % CPU sau khi cuộn, mọi trang về 0–1 % khi đứng yên (số đo nhiễu vì runner CI dùng 300 % CPU, đo lại sau). #224 react-router 7 (6.x hết bản vá), #225 vite 8.4.5; #227 axe WCAG 2.1 AA còn 0 vi phạm. Còn: Prisma 6 high (bản sửa là Prisma 8, đụng hợp đồng, để sau 14/01). |
| 23/12 | Trí (C) | #216 tài liệu sang Approved, tag `contract-v1.5.0`, `08-van-dap.md` (sửa 5 câu lệch code theo review Thắng); #217 kịch bản demo 0.6 theo UI đợt 35–42; #218 phụ lục đối chiếu đề bài ↔ FR ↔ màn hình; #220 đánh giá `npm audit`; #221 SRS 1.3 khớp `x-roles`. Slide vấn đáp 12 trang ở dạng artifact riêng tư. |
| 22/12 | Trí | **Dọn worktree:** gỡ 82 worktree đã merge trong `vcraft-wt/` (còn `main-final`, `ci-runner`, `ten-households`); việc chưa commit ở wave22 / wave23 / MEDIA-01 đã có trên `main` hoặc chỉ là định dạng. **Lưu ý:** `node_modules` của một số worktree là junction sang worktree khác, `git worktree remove` đi theo junction và xóa file của worktree kia; gỡ junction trước rồi mới xóa. |
| 21/12 | Trí | **#201 sửa theo review:** 5 hộ mới đổi sang tên hư cấu (Bờ Tre, Nếp Gấp, Lụa Đào, Giếng Làng, Đồng Sen), ảnh nghệ nhân chỉ còn bàn tay, ảnh nguồn thu về 1.600 px (28 → 14 MiB); test seed bắt buộc hộ chưa xin phép phải ghi "hư cấu" và có trong `XIN-PHEP.md`. CI từng kẹt vì Docker trên máy chạy runner bị tắt; lượt chờ quá 24 giờ bị GitHub hủy, phải chạy lại. |
| 19/12 | Trí | **Ổn định PR mở để review:** từng PR xanh và sạch với `main`, nhưng gộp chung thì xung đột: 11 PR giao diện cùng sửa dòng "Phiên bản" và changelog của `05-ui-spec.md` (số 0.29–0.31 còn bị trùng); #185 đụng #198 (`context.md`) và #192 (`CREDITS.md`); #186, #191 sửa cùng dòng import trong `BatchTracePage.tsx` (giữ cả hai). Sửa: gom changelog vào #200 (đánh lại 0.25 → 0.35, merge sau cùng), phần `context.md` của #185 chuyển vào #198, dòng `CREDITS.md` về ảnh anh Đoàn chuyển vào #192. Gộp thử cả 16 PR trên `origin/main`: typecheck, lint sạch; test web 587/587, API 227 qua (test tích hợp chạy trên CI). Repo tắt tự xóa nhánh khi merge: merge #194 xong cần đổi base của #195 về `main` (tương tự #196, #199). |
| 14/12 | Trí | **Rà toàn dự án trên `origin/main` (dff2b1c):** typecheck, lint sạch; test web 532/532, API 1164/1166 (2 test 20 vòng ở `rfq.allotments` quá 15 s trên máy Windows chạy CI, sửa ở #197); build đạt; quét 38 trang × 1.440 / 375 px với 4 vai trò trên DB seed mới không có lỗi console, ảnh vỡ hay cuộn ngang. Còn: SYS-09 (VPS), duyệt #184 … #196, đổi tài liệu sang Approved + tag hợp đồng, `apps/web/public/audio/CREDITS.md` thiếu tên bài / tác giả / người đồng ý, 118 file lệch Prettier (CI không chạy `format:check`, format một lần sau khi merge hết PR), `npm audit` 5 high (react-router 6 cần lên v7, Prisma CLI chỉ dùng khi dev). |
| 13/12 | Trí | **Rà việc sót:** merge #178, #183 sau khi Thắng duyệt. Phát hiện hoạt cảnh "Chín công đoạn" (làm 11/12 trong worktree nhạc nền) chưa từng được commit nên không vào main: đưa lên #184. Quyết định chốt dữ liệu demo ngày 25/11 (vị trí giả định của Đoàn, bà Thuận; giá Từ Tâm do nhóm đặt; giữ ảnh Đoàn đã phóng to) cũng chỉ nằm trong worktree, nay ghi vào `CREDITS.md`, `workshop.json`, §10. Thêm `tools/check-stray-work.sh` để rà thay đổi chưa commit / chưa push ở mọi worktree trước khi chốt. CI GitHub đang dừng vì tài khoản hết hạn mức Actions. |
| 13/12 | Trí | **#182 seed cân bằng làng:** thêm sản phẩm, lô có mốc, tiểu sử và chân dung nghệ nhân cho bà Thuận, anh Đoàn, Hòa An; lấp danh mục quạt múa; K2 vẫn là lô đầu. Seed test 31/31 (gồm 8 test tích hợp trên `docker-compose.test.yml`). |
| 13/12 | Trí | Trang giải thích toàn bộ luồng đặt làm quạt sỉ (8 bước, ảnh chụp từ một lần chạy thật trên seed) đăng dạng artifact riêng tư để dùng khi bảo vệ. |
| 12/12 | Trí | **Đợt 22 (rà tổng hợp + hiệu năng):** QA #176 … #179 trên 4 vai trò × 375 / 1440 px; sửa ở #180 (nút Ctrl+K 44 px, header 360 px). Hiệu ứng nền chạy vô hạn làm tính lại cả trang mỗi khung hình: thêm `useDecorLive` (chạy 15 s, dừng khi khuất / tab ẩn) vào #176, #177; #181 prefetch SCR-10 (4,4 → 2,9 s). Còn: SCR-04 ~3,8 s do tường quạt. |
| 11/12 | Trí | **#174 (đợt 17, họa tiết quạt):** SCR-34 "Quạt báo giá" (mỗi báo giá một nan, chạm để chọn, viền vàng theo số lượng), dấu son `stampSeal()` khi chốt / duyệt hồ sơ, "Quạt tiến độ" trên bảng làm việc xưởng (thay quạt nhỏ trong thẻ của #169 trên riêng trang này), cụm quạt SCR-07 chỉ gom khi thu nhỏ xa hơn mức mở đầu (FR-MAP-01), thanh trượt `FanRange`. Sửa 3 mục review của Thắng; ui-spec 0.21. |
| 11/12 | Trí | **#173 nhạc nền** sửa theo review: tắt khi mp3 đang tải thì dừng hẳn, lần ghé sau phát ở `click` / `keydown` và chờ tới khi phát được, âm lượng qua `GainNode` cho iOS. **Còn:** nghe thử trên iPhone thật; điền tên bài, tác giả, người đồng ý vào `apps/web/public/audio/CREDITS.md`. |
| 11/12 | Thắng | Duyệt và merge chuỗi #167 → #172 của Huy (sau khi Huy sửa #168, #171), rồi #173, #174. Không còn PR mở. |
| 11/12 | Trí | **Hợp nhất:** Thắng duyệt, Trí merge #161 → #162 → #163 theo thứ tự; #162 phải đổi base tay sang `main` vì nhánh #161 không bị xóa; gỡ xung đột changelog ui-spec (giữ 0.10 … 0.18). Sau gộp: typecheck, lint sạch, test web 450/450. |
| 11/12 | Trí | **#164** thay #152: CSS của chunk lười nạp ở lại khi chuyển trang, nên tên lớp / `@keyframes` trùng giữa hai trang làm hỏng trang sau (quạt SCR-04 mất sau khi ghé danh bạ). Đổi tên ở phía trang dùng riêng và thêm `shared/ui/cssCollisions.test.ts` (cấm trùng tên giữa các file, mọi selector trong `features/` phải có lớp `vc-`); luật ghi trong `AGENTS.md`, `CLAUDE.md`. |
| 11/12 | Trí | **#163 (đợt 15):** SCR-24 "Sân phơi quạt", SCR-25 "Thẻ tre khắc vạch" và "Tem treo cán quạt" (A4, QR 2 / 3 / 4 cm có viền trắng 4 ô), SCR-26 chọn sẵn công đoạn kế + "Khung ngắm", SCR-23 "Lá quạt thử". **Còn:** in một tờ tem 2 cm và quét bằng 2 điện thoại trước demo (AC FR-QR-01). |
| 11/12 | Trí | Review và merge #153, #154, #156, #157 của Huy; duyệt #155 (hợp đồng, còn chờ Thắng) và #160 (góp ý ghi rõ "Đăng ký" trên thẻ vai trò). Gỡ xung đột `context.md` ở #156; #161 sửa lỗi #157 làm nhãn trạng thái nhảy lên trước tiêu đề từ 640 px (SCR-32). Khi #160 merge, #161 / #162 còn 1 đoạn xung đột ở `QuoteRequestDetailPage.tsx` (giữ nút "← Sàn yêu cầu" và eyebrow). |
| 11/12 | Trí | **Rà toàn dự án:** typecheck, lint, test (API 1.163, web 415), build đều đạt; quét 70 lượt trang (khách, Buyer, Artisan, Admin; 1.440 và 390 px) không lỗi console, ảnh vỡ hay cuộn ngang. Tìm ra refresh song song cùng cookie chỉ 1 request thắng, các tab khác rơi về Guest: #158. `npm audit`: React Router 6 (open redirect, đã chặn ở `safeReturnTo`) và Prisma CLI (chỉ lúc dev), để sau deadline. |
| 10/12 | Trí | **#152** (đã đóng, thay bằng #164): `DirectoryCard` trên trang chủ kéo theo `market.css`, `.vc-hang` / `@keyframes vc-sway` trùng tường quạt nên lá quạt rộng 0 cho tới khi Ctrl+F5. Đổi tên ở khu sở hữu (show, rfq/board, map/village); không còn tên class / keyframes trùng giữa các khu. **Lưu ý dev:** `npm ci` khi Vite đang chạy làm Vite trả code cũ, phải khởi động lại. |
| 10/12 | Trí | **#150:** đo độ chi tiết thật 217 ảnh seed; bỏ ảnh bìa mờ, thu 16 ảnh upscale về đúng chi tiết, kính lúp chỉ hiện khi ảnh đủ điểm ảnh; ID ảnh chung có mã băm nội dung để URL đổi khi thay ảnh (`/media` là `immutable`). |
| 10/12 | Huy | #153 và #154 đã CI pass, đang chờ review Trí. Mở #155 (contract ERR-RFQ-06, chờ Trí/Thắng duyệt) và #156 (NTF-08 dùng summary chung, có unit test); trên `main`, #61 đã có filter/regression test, còn xử lý trạng thái #43 được giữ đến sau khi contract duyệt. |
| 10/12 | Huy | Mở #153 cho follow-up #145/#146 (format seed/benchmark, 26 RFQ, guard localhost, tách hai lượt NFR-01.3) và #154 cho feedback #148 (Prettier, `vietnamToday` chung, giới hạn ô đơn giá). Trên `origin/main`, #61 đã có filter expiry và regression test; #43 vẫn trả `ERR-RFQ-15` cho Draft nhưng hợp đồng `cancelQuoteRequest` thiếu `ERR-RFQ-06`, nên dừng phần code theo quy tắc đóng băng contract. |
| 10/12 | Trí | **#137 sửa theo review của Huy:** `localStorage` bị chặn không còn làm lỗi SCR-34 (`deviceStorage()`, có test), nhãn số yêu cầu hợp xưởng ghi rõ "trong 20 yêu cầu mới nhất"; merge `main` và #136 (giữ vùng chạm 44 px, thẻ báo giá mobile), chọn / bỏ chọn / chốt ở 360 px đạt. #140 không xung đột với #137. |
| 10/12 | Trí | **Tổng duyệt K1 … K8 trên `main` (c20b96f), DB riêng seed mới, Chromium:** cả 8 kịch bản đạt; K2 trang truy xuất 1,55–1,65 s (bản build, RTT 150 ms / 1,6 Mbps; lần đầu sau khi khôi phục DB 3,08 s do cache nguội, nên mở trước buổi demo), QR PNG giải đúng URL; K4 / K8 chạy 6 file test tích hợp, 67/67 PASS; K7 phiên cũ bị từ chối ngay thao tác kế tiếp. Đã sửa thay Huy ở #140: danh sách `/mua-si/yeu-cau` giờ mở SCR-34 (trước trỏ sang `/san-yeu-cau/:id`), SCR-34 có lịch sử trạng thái (FR-RFQ-22), SCR-44 bỏ enum thô và "₫", F5 trang chi tiết không còn hiện bản Guest; #140 cũng sửa ERR-RFQ-10 "2.000", lý do khóa không còn thừa dấu chấm, hủy yêu cầu vi phạm có hộp xác nhận; còn bản dev (StrictMode) có lúc hiện K8 "Đã đăng lên sàn" ở lần mở đầu do `skipLocked`. |
| 10/12 | Trí | **#138 hiệu năng quạt:** lúc tranh tự vẽ dùng bản nháp nửa kích thước, cắt mảnh từng chút lúc rảnh, biên dịch shader trước; khung hình vẽ lại tranh từ 35 ms xuống 18 ms, lần khép quạt đầu từ 339 ms xuống 35 ms. |
| 10/12 | Trí | **#138 (TASK-SHOW-05, FR-SHOW-11):** khép quạt trong "Thiết kế quạt của bạn" thì lá trúc / hoa đào / từng nét chữ thư pháp rời tranh bay cùng chim én, mở quạt thì bay về đúng chỗ (lớp phủ theo nếp gấp lúc chạm lá). Mảnh cắt từ chính tranh (`textures.ts` `el()`, `cutStrokes`), cắt lúc trình duyệt rảnh. |
| 10/12 | Thắng | Đóng issue #86, #87 (đã xong trên `main`). Mở #136: thêm `min-h-touch` cho form / link / nút lọc của AUTH, ADM, NTF và header 360 px theo #93; #93 còn phần của Huy |
| 10/12 | Trí | **Sửa theo review của Thắng:** #128 giới hạn DPR 1,5 khi chọn biến thể ảnh (iPhone DPR 3 không còn tải bản 1.600 px cho thẻ 358 px), có test DPR 3; #129 gỡ conflict với #126 (giữ `priority` + `mediaStyle`); cả chuỗi #128 … #131 đã merge. #133: bản nháp mẫu quạt chuyển sang `shared/lib/designDraft.ts`, font Water Brush chỉ tải khi cần (`shared/lib/brushFont.ts`), bản đồ ghi "tuyến gợi ý" thay "đường ngắn nhất", design lên v1.10 (changelog ADR-16). |
| 10/12 | Trí | **#133 / #134 thêm:** thẻ sản phẩm và chứng nhận hiện trọn ảnh (`ImageFrame fit="contain"`, nền là chính ảnh làm mờ) thay vì cắt ảnh 2:1 vào khung vuông; seed gắn ảnh cho chứng nhận (bà Thuận đổi tên đúng giấy thật, bỏ ảnh đó khỏi thư viện; hộ sinh tự động có 3 ảnh minh họa ghi rõ "dữ liệu demo"). #134: nút báo giá ở `ActionBar` chỉ cho Guest / Buyer, lightbox tải trước đúng biến thể theo `srcset`, `todayHours()` trả riêng giờ. |
| 10/12 | Trí | **UX trang chủ và ảnh nét:** #129 quạt mở bằng tay ở hero, quạt tự dựng theo 9 công đoạn, chuyển trang View Transitions; #130 FanLoader, thanh tiến trình, prefetch khi hover, quạt truy xuất ở SCR-06; #131 quạt nghiêng / tiếng quạt (mặc định tắt), mưa quạt khi chọn báo giá, đánh dấu đã đọc tức thì; Lighthouse mobile: trang chủ 99, SCR-04 93, SCR-06 98. #128: `ImageFrame` không phóng biến thể ảnh và tính `object-cover`, bỏ 3 ảnh mốc 600–779 px; quét 43 trang công khai còn 2 / 277 ảnh thiếu điểm ảnh (ảnh gốc 640 px, cần xin xưởng ảnh lớn hơn). |
| 09/12 | Trí | #122 (prefetch) gộp `main`, giải conflict `media-06.md` theo comment của Thắng. #124 sửa 2 mục "Nên sửa": khóa / mở khóa hộ xóa `cache:rfq:guest:*`, `/home` thiếu khối gửi `no-store` (nit #74); test home + ADM 15/15. Rà §9: #57 … #60 đã sửa trong code. |
| 03/12 | Trí | **K2 bấm giờ (video iPhone, Chrome đang tắt, Wi-Fi):** nhận mã → thấy tên hộ và tóm tắt 5,0 s, vượt 3 s của NFR-01.2; tải trang chỉ 2,1 s, 2,9 s còn lại là iOS chuyển ứng dụng và Chrome khởi động. Lần 2 Chrome mở sẵn: 4,1 s, tải trang 1,8 s, 2,3 s là iOS chuyển sang Chrome. |
| 03/12 | Trí | **Quick tunnel thay VPS (tạm, Thắng):** link `*.trycloudflare.com` đổi mỗi lần khởi động lại tunnel, nên #120 thêm `tools/demo/print-qr.mjs` tạo trang in QR K2 từ URL mới (báo lỗi nếu API chưa đặt `PUBLIC_BASE_URL`). #119 sửa nit #103 (`useConfirm`). |
| 03/12 | Trí | **MEDIA-06 qua tunnel HTTPS (#117, laptop Thắng):** 6 trang công khai, 3 lượt 4G, nội dung chính và ảnh bìa đều ≤ 3 s theo trung vị; lần chậm 3,4–4,8 s rơi vào lần chạy đầu do tunnel. LCP SCR-04 / SCR-06 khoảng 3,0–3,4 s, theo dõi khi lên VPS. |
| 03/12 | Trí | **K2 / BATCH-02:** in QR lô `CS-3NTS9-6QWCG` cỡ 2 cm, quét bằng 2 iPhone và 1 Android (Samsung Internet) đều mở đúng SCR-06 qua HTTPS. Chưa bấm giờ; link tunnel đổi thì phải in lại. |
| 03/12 | Thắng | Merge #102. Gỡ chặn MEDIA-06 / quét QR: chạy bản prod trên laptop Thắng (`C:/Users/ADMIN/vcraft-deploy`, `git archive` vì OneDrive làm BuildKit lỗi `invalid file request`; project `COMPOSE_PROJECT_NAME=vcraft-tunnel`, `NGINX_MODE=tunnel`) + Cloudflare quick tunnel `https://repeat-ages-democratic-ripe.trycloudflare.com`, đã seed demo và lưu snapshot `initial`. URL đổi mỗi khi container `vcraft-quicktunnel` khởi động lại, nên QR in cho demo cuối vẫn cần VPS / tên miền thật (RISK-08) |
| 03/12 | Trí | **Kiểm lại #116:** `npm run seed -w apps/api -- --perf` trên DB trống mới (`migrate deploy` rồi seed, commit `208d72f`) chạy hết 7 module, thoát 0. DB có 58 showroom, 556 sản phẩm, 67 lô, 22 RFQ, 43 báo giá, khớp số liệu dùng khi đo ngày 02/12. |
| 02/12 | Trí | **M3 / MEDIA-06, MEDIA-07:** mở đủ SCR-02 … 06 và SCR-21 … 26 ở 360 px, gồm 6 thẻ Quản lý showroom và cả form tạo / sửa; axe không báo vi phạm trong các quy tắc đã chạy, các cặp màu của ô nhập, nhãn ảnh và bản đồ được đối chiếu trực tiếp với token (thấp nhất 5,56:1). Trên DB tạm nạp demo rồi perf (55 showroom công khai, 556 sản phẩm, 22 RFQ), trung vị 3 lượt 4G: danh bạ 2,08 s, sản phẩm 2,60 s, sàn 1,56 s, QR đến mốc đầu 2,10 s; 260 thumbnail dung lượng trung bình 13,1 KiB, lớn nhất 32,9 KiB. |
| 02/12 | Trí | **Lỗi seed liên module:** chạy `npm run seed -w apps/api -- --perf` trên DB trống dừng tại `apps/api/prisma/seed/rfq.seed.ts:506` vì bộ perf dùng hộ sinh tự động, còn RFQ-12 đòi đúng hộ có tên của K3/K7. Để đo cục bộ, đã seed demo rồi perf trên cùng DB tạm; cần Huy xử lý seed RFQ theo profile trước khi dùng `--perf` độc lập. Đã sửa ở #116 (03/12). |
| 02/12 | Trí | **SYS-08 · chạy thử #102:** K1 đạt trên Chromium với seed cục bộ: 4 hồ sơ chờ, Admin duyệt có audit, Artisan nhận NTF-16, điền và công khai showroom, Guest thấy hộ ở danh bạ và bản đồ. K2 đạt phần chạy cục bộ: tải và đọc đúng PNG, trang truy xuất hiện sau 2,08 s (trung vị 3 lượt 4G giả lập), đủ 9 mốc × 2 ảnh và link showroom; còn quét bản in bằng hai điện thoại trên VPS HTTPS. |
| 02/12 | Trí | **MEDIA-07 / BATCH-02:** Chromium chạy 65 lượt trên 13 màn hình ở 360–1.920 px, không cuộn ngang hoặc báo lỗi tải ảnh. Tải PNG của lô K2 và giải mã đúng URL cục bộ, kể cả khi thu ảnh còn 80 px. |
| 02/12 | Trí | **MEDIA-06:** build web production `844f1f9`, seed demo cục bộ, 4G Lighthouse, CPU 4×, tắt cache, trung vị 3 lượt: trang chủ 2,58 s, danh bạ 1,55 s, showroom 2,59 s, sản phẩm 2,65 s, QR 1,75 s. HTTP upload 1 / 10 JPEG khoảng 10 MB mỗi ảnh mất 0,84 / 3,33 s trên máy thử; còn đo lại trên VPS HTTPS và quét QR in bằng hai điện thoại khi có bản triển khai. |
| 02/12 | Thắng | #102 (kịch bản demo v0.3): sửa 3 điểm theo review của Huy — K4 ghi đủ 4 file test đồng thời (`Promise.all`) và kết quả theo từng cặp; K6 bước 2 bỏ bước xác nhận không có trên UI; K8 tách diễn tập UI (`EXPIRED` + `NTF-10`) và bằng chứng test cho lỗi quá hạn / job 5 phút |
| 29/11 | Thắng | #102 (kịch bản demo v0.2): gộp `main`; dữ liệu K3 … K8 lấy từ seed RFQ-12, ghi tiêu đề yêu cầu dùng cho từng kịch bản; K4 trình bày bằng test đồng thời của RFQ-14; K6 vẫn phải tạo tay yêu cầu vi phạm |
| 29/11 | Trí | Review PR của Huy: yêu cầu sửa #113 (`production-3` bàn giao phần việc không có lô, API chặn bằng ERR-RFQ-18) và #112 (`type="submit"` làm nhấn Enter ở ô nhập là đăng yêu cầu lên sàn); đã approve lại cả hai sau khi Huy sửa. Comment #111 (nit changelog design, thứ tự merge), #114 (§2 thông tin cũ), nhờ đóng #105 … #107 vì #111 đã thay thế |
| 29/11 | Huy | **Hồi quy #113:** assertion kiểm tra mọi Allotment fixture `HANDED_OVER`/`DELIVERED` có Batch thuộc Artisan và showroom Published. Vitest local bị sandbox `EPERM`; CI commit `8ad81177` đạt 5/5 targeted seed tests, API 1154/1154, web 228/228, lint/typecheck/build PASS. |
| 28/11 | Huy | **TASK-RFQ-12 / K3:** chạy end-to-end trên trình duyệt từ Draft đến Delivered PASS, phân bổ đủ 5.000 quạt cho hai hộ. Đây không phải xác nhận toàn bộ K1 … K8 đã được kiểm thử. |
| 28/11 | Huy | **K7:** khóa rồi mở khóa Xưởng quạt Hòa An PASS; các BID mở được tự động rút, Allotment được bảo toàn và phiên đăng nhập cũ bị từ chối truy cập. Chưa đo chính xác thời gian vô hiệu hóa session. |
| 28/11 | Huy | **Reseed:** 7/7 kiểm tra PASS và bảo toàn RFQ do người dùng tạo; đã chạy lại seed sau kiểm thử. Fixture có 4/4 Delivered Allotment gắn Batch đúng Artisan/Showroom, ghi chú tiến độ 100% nhất quán, Hòa An có đúng 2 BID Submitted và 1 Allotment. |
| 27/11 | Huy | **RFQ-12 / PR #111 (Draft):** tích hợp `ca03629` (nội dung RFQ tự nhiên, Prettier) và `894e6b32` (giá allotment từ BidVersion); Buyer dùng `buyer1`, K3 gắn đúng Quạt Chàng Sơn, Từ Tâm, Dương Văn Đoàn và K7 gắn đúng Hòa An. |
| 27/11 | Huy | **Reseed:** RFQ fixture được xóa/tạo lại theo ID ổn định trong transaction cùng BID, BidVersion, allotment, progress, Message, attachment, liên kết batch và Notification; StatusHistory được xóa qua cascade FK hiện có, AuditLog và trigger bất biến được giữ. Reseed khôi phục trạng thái ban đầu sau demo K3 và không ảnh hưởng dữ liệu ngoài fixture. |
| 27/11 | Huy | **Kiểm tra:** chuyển mặc định PostgreSQL/Redis test sang cổng `15433`/`16380` để tránh P1000; targeted unit/integration tests 9/9 PASS, typecheck, ESLint, Prettier và `git diff --check` PASS. Commit liên quan: `7e00996c`, `7ce583fc`, `8e22f976`, `b6201f8c` (thay guard reseed cũ `83908c08`); PR #111 vẫn Draft, Huy còn thay đổi bổ sung. |
| 26/11 | Thắng | Merge #109 (K7 `xuong-quat-hoa-an`, tin có nguồn) và #98 (tunnel: `WEB_BIND=127.0.0.1`, 5111e9b). #102 sửa theo review của Trí: K1 bước 4 theo thẻ SCR-21, K7 dùng slug mới, ghi điều kiện seed RFQ-12 cho Huy |
| 26/11 | Trí | Thay 12 tin hư cấu bằng tin thật có nguồn (giá quạt 2026, nguyên liệu, nghị quyết hỗ trợ làng nghề HN, KH 161, Ngày Văn hóa 24/11, Lễ hội Thiết kế 13/11, Từ Tâm concert, album SV K64 / Asia Aventura, phóng sự TV); 16/17 tin có ảnh. Seed xóa ID tin cũ |
| 26/11 | Trí | Seed: ảnh chân dung cho 5 nghệ nhân (cắt từ ảnh đã được phép, `artisans[].portrait` trong `workshop.json`). Thiếu ảnh: Tuyết Nhung, cụ Dương Văn Mơ; giờ mở cửa của 3 xưởng (không có nguồn công khai) |
| 26/11 | Huy | **RFQ-12:** Hoàn thành seed dữ liệu demo gồm 22 RFQ, 43 BID, 70 BidVersion, 12 allotment và lịch sử trạng thái; chạy seed lặp lại thành công, có kịch bản K3 với nhu cầu 5.000 sản phẩm. |
| 26/11 | Huy | **RFQ-13:** Hoàn thành kiểm thử 22 chuyển trạng thái ST-01–ST-22, gồm luồng hợp lệ, từ chối nghiệp vụ, lịch sử trạng thái và rollback; 73 test PASS trên PostgreSQL test. |
| 26/11 | Huy | **RFQ-14:** Hoàn thành kiểm thử đồng thời 11 cặp xung đột theo SRS §5.6, mỗi cặp 20 lượt; 220/220 PASS, xác nhận các bất biến về trạng thái, báo giá và phân bổ phần việc. |
| 26/11 | Huy | **BID-05:** Hoàn thành kiểm thử bảo mật dữ liệu báo giá kín D5–D9 cho V1–V8; xác minh JSON API RFQ/BID, phiên bản báo giá, Messages và cách ly Guest Redis cache, các targeted tests PASS. |
| 26/11 | Trí | Ảnh Facebook + quatchangson.vn (đã xin phép): Cô Tuấn thêm 7 sản phẩm, 3 ảnh gallery; 5 tin EVENT có ảnh (`news.seed` gắn media NEWS, bỏ qua khi profile perf). Test chặn ảnh trùng giữa gallery / sản phẩm / tin |
| 26/11 | Trí | Xưởng K7 đổi thành `xuong-quat-hoa-an`: bỏ nhãn "minh họa", ảnh thật CC BY-SA từ Wikimedia Commons (nguồn ở CREDITS.md). Bỏ 6 ảnh trùng (gallery Từ Tâm 02–06, `thuy-mac.jpg` của Đoàn); assets không còn ảnh trùng md5 |
| 25/11 | Thắng | Sprint 3 (Claude điều phối, Codex code): SYS-05, 06, 07, ADM-08; Claude tự viết SYS-08. Claude sửa sau review: A6 dùng phiên cũ ra ERR-AUTH-01 chứ không phải ERR-AUTH-08 (phiên đã xóa trước bước kiểm LOCKED); seed hộ do Admin tạo không ghi `PROFILE_APPROVE`; supertest dùng chung 1 server làm hỏng cả file audit; PS 5.1 pipe stdin kèm BOM làm `sh` lỗi |
| 25/11 | Trí | Chạy thử K3 trên giao diện: form tiến độ không gửi (#97); sau chốt SCR-34 vẫn hiện "Đã chọn 0 / 5.000" (sửa trong #103, file của Huy). #103: `shared/ui` có `useConfirm` (`<dialog>`, Esc / Hủy, `tone: danger`), thay 17 chỗ `window.confirm`; ui-spec v0.5 §3. DB dev có dữ liệu thử của phiên chạy K3 (tài khoản `k3.buyer@demo.vcraft.vn`), `npm run seed` không xóa |
| 25/11 | Trí | Review lại #74 rồi approve; approve #76, #85, #92, #95 (phần MEDIA `chmod 0755` ảnh công khai), comment #88. Thắng merge cả 8 PR. Mở PR cấp tiêu đề thẻ: `DirectoryCard` / `ProductCard` nhận `headingLevel`, trang chủ dùng `h3`. Tiếp theo: chạy thử K3 trên giao diện |
| 24/11 | Thắng | Sửa #74 theo review của Trí: ảnh lớn tĩnh (ảnh quatchangson.vn) có lớp phủ, `h1` đạt tương phản, thẻ 1 cột ở 360 px, một banner lỗi, không cache kết quả thiếu khối. SYS-09 #95 (Codex code, Claude review và chạy thử bản prod HTTP): nginx phục vụ `/media` thẳng (design §7.4); sửa kèm lỗi MEDIA làm ảnh upload mới bị 403 sau nginx (`mkdtemp` 0700) |
| 24/11 | Thắng | Review tối: approve #59, #60, #61, #77 … #85, #88 … #90, #94; #81 approve sau khi tách phần AUTH sang #89; #91 đóng (trùng #90). Đồng ý đổi tâm làng sang Đình Chàng Sơn, đóng OI-DES-06 (design v1.7); hẹn chạy thử K1 … K8 ngày 29–30/11 |
| 24/11 | Thắng | Sprint 2 (Claude điều phối, Codex code): MAP-01, SHOW-05, NEWS-01, ADM-04/06/07 do Codex, Claude review và sửa (pin lỗi làm cả danh sách 500, nháp tin bị chặn vì nội dung < 20 ký tự, cửa sổ mặc định audit log). Claude tự làm AUTH-04 (kèm sửa cookie `COOKIE_SECURE`), ADM-05 API (khóa User → hủy phiên sau commit → xóa cache công khai), NTF-03 |
| 24/11 | Trí | Sửa #81 theo review của Thắng: cả 4 xưởng đã đồng ý (`XIN-PHEP.md`). Tách cờ `vc_has_session` sang #89 (chưa có cờ thì vẫn refresh 1 lần, không làm mất phiên), đề nghị squash merge vì lịch sử nhánh có ảnh cũ |
| 24/11 | Trí | PR #81: thay ảnh demo SVG (trông như ảnh AI) bằng ảnh thật; seed demo chỉ còn 4 xưởng thật lấy từ quatchangson.vn, quattutam.vn và báo chí; design v1.7 §12.1 tách demo / `--perf`. Đổi ID ảnh seed sang `v2` vì `/media` trả `immutable`, ID cũ làm trình duyệt giữ ảnh cũ |
| 24/11 | Huy | Mở các PR Sprint 2 #78, #80, #82, #83, #84, #85; #85 đổi base sang main theo feedback của Thắng. |
| 24/11 | Huy | Đồng bộ PR #88 với main, giữ nội dung PR #81 và tiến độ Sprint 2; §8 ghi mốc PR/review và quyết định quan trọng. |
| 24/11 | Trí | Chốt nghiệm thu QR in 2 cm của TASK-BATCH-02. Sửa FR-MEDIA-09 trên #66 (ảnh chiếm ít nhất 62,9% và 73,7% thẻ ở 1024 px) và gửi review yêu cầu sửa hai điểm phân quyền trên #57. |
| 23/11 | Thắng | Review 16 PR. Approve #51 … #56, #62, #63 (Trí), #23, #24, #43, #61 (Huy). Request changes #57, #58, #59, #60. CI đỏ ở #52, #56, #62, #63 là do hook P17 quá thời gian chờ (#49 kéo seed demo vào test), #51 sửa |
| 23/11 | Trí | Rà tiến độ: 15 PR mở đều chờ Thắng review (Thắng chưa hoạt động trên repo từ 13:06 ngày 22/11). Mở #62 (ERR-BATCH-09), comment #59, #60 của Huy |
| 22/11 | Thắng | Review và merge #37 (đo hiệu năng, mức 4G chuẩn), #39 (thẻ Tùy biến), #49 (test phân quyền của Trí, 253 ca). Mở #50 cho 2 commit của Trí bị đẩy lên nhánh #47 sau khi đã merge |
| 22/11 | Thắng | Chốt TTL Redis của cache công khai 60 → 30 giây (tổng với `max-age=30` ≤ 60 giây, NFR-01.4 / R5); design v1.6, PR #48 |
| 22/11 | Thắng | Review và merge #34, #30, #32, #35, #46, #47, #38 (đổi base các PR xếp chồng sang `main`; gỡ conflict import `BatchQr.tsx` ở #38). Gỡ tệp ảnh test `apps/api/uploads-test/` bị commit ở #30, #46 và thêm vào `.gitignore` |
| 22/11 | Thắng | Chốt mức đo "4G" = Lighthouse mobile (RTT 150 ms, 1,6 Mbps), bỏ yêu cầu Slow 4G ở #37. Tải dữ liệu song song với JS để làm sau |
| 21/11 | Thắng | Merge #42, #16, #22, #41, #26, #27, #20, #28 (Huy tự merge #19). #20 đổi base sang `main`, kiểm typecheck / lint / test trên bản gộp với `main` mới trước khi merge. Chốt #22: hộ bị khóa thì trang QR bỏ `product.id` |
| 21/11 | Thắng | Review lại và approve #19, #20 (Huy), #16, #26, #27, #41 (Trí): mọi góp ý đã sửa đúng. Review #28 (approve, 2 điểm nhỏ), #37 (1 điểm quan trọng về mức giả lập mạng) |
| 22/11 | Thắng | Review RFQ của Huy: request changes #23 (`bidClosesAt`), #24 (cache 90 giây, GET 409), #43 (sửa hợp đồng trong nhánh tính năng). Approve #32, #35, #38 của Trí (chờ PR nền) |
| 21/11 | Thắng | Review và merge #33 (SCR-04, SCR-05 web) và #29 (SCR-21 web), mỗi PR còn 1–2 điểm nhỏ (§9). Hỏi Huy về tham số `referenceProductId` cho form SCR-33 |
| 21/11 | Trí | Review và approve 9 PR của Thắng (#7 … #15). Sửa review đợt 1 (#17, #18, #21, #25, #36) và đợt 2 (#16, #22, #26, #27, #41) của Thắng |
| 21/11 | Thắng | PR #42 `registerArtisan` (FR-ADM-01): multipart + `prepareProfileImages`, một transaction gồm tài khoản, hồ sơ, ảnh, NTF-18, phiên; 17 ca test. `auth/index.ts` thêm `hashPassword`, `startSession` (design §3.3). Phụ thuộc #17 |
| 21/11 | Thắng | Merge #8, #9, #7, #10, #11, #15, #12, #13, #14 vào `main` (merge commit, CI xanh từng bước). Sửa `test/infra.int.test.ts` thu hồi phiên qua `revokeSessions` (cache Redis của #10 che việc xóa row); gỡ conflict import `AppLayout.tsx` ở #12 |
| 21/11 | Thắng | Trí approve cả #7 … #15. Sửa #12 (client kiểm chữ cái bằng `/\p{L}/u`, 892bd99); #10 giữ giới hạn 72 **ký tự** theo SRS, không thêm kiểm theo byte (đã trả lời). Còn: `registerArtisan` sau khi #17 merge, chuyển test sang `describeDb` / `loginAs` (#8), `ProtectedImage` cho #14 sau #27 |
| 21/11 | Thắng | Review đợt 1–2: #17, #18, #19, #20, #21, #25, #36 (40 bình luận inline). Trí sửa xong, approve #17, #18, #21, #25, #36; #19, #20 chờ Huy sửa. Lỗi còn mở ghi ở §9 |
| 20/11 | Thắng | Dựng luồng Claude điều phối + Codex code (`AGENTS.md`, `tools/codex/`, nhánh `chore/codex-orchestration`); cài Docker để chạy integration test thật. Xong 9 task Sprint 1 trên nhánh local (NTF-01/02, SYS-04, ADM-01/02/03, AUTH-01/02/03), trừ `registerArtisan` chờ MEDIA |
| 20/11 | Thắng | Review PR của Trí: #4, #5 approve (Trí đã merge); #3 request changes vì vòng focus bị `shadow-card` đè trên nút primary / danger và chỉ đạt 1,5:1. Việc tồn của Thắng: regex `fill()` trong `shared/http/errors.ts` → `\{([^{}]+)\}`; design §9.1 TTL `cache:categories` / `cache:stages` → 60 giây; `fileParallelism: false` cho integration test (TASK-SYS-04); `proxy_read_timeout` ≥ 120 giây cho `/api/v1/media` (TASK-SYS-09) |
| 20/11 | Trí | TASK-MEDIA-01: token màu tre / sơn son / giấy dó / mực, font Be Vietnam Pro + Lora, `shared/ui` đợt 1 (`Button`, `Card`, `FormField`, `ErrorBanner`) và đợt 2 (`Skeleton`, `EmptyState`, `StatusBadge`, `Pagination`, `PageHeader`); test tương phản và test nhãn trạng thái đối chiếu `openapi.yaml`. `05-ui-spec.md` v0.2 |
| 19/11 | Thắng | Xử lý review của Huy (PR #1, #2) và Trí (PR #2). PR #1: hợp đồng 1.3.0 tách `QuoteRequestInput`; SRS ghi ngoại lệ "xóa nháp xóa dòng ST-01" (FR-RFQ-02, 21, NFR-15.3, 15.5); design 1.3 thêm `withRequestLock(..., { skipLocked })`, đóng OI-DES-01. PR #2: sửa 3 lỗi bảo mật, `npm run dev`, các điểm nhỏ (cache 60 giây, `headersSent`, `lockRow` kiểm tra UUID, logout, timer health) |
| 19/11 | Thắng | Rà phần AUTH, ADM, NEWS, MAP, NTF với hợp đồng: thêm `FR-NTF-01` vào `x-fr` của 7 operation phát thông báo, FR-ADM-06 thêm ERR-ADM-12. Ký duyệt BRD, SRS, design |
| 19/11 | Thắng | Thêm `.github/CODEOWNERS` (Tuna-ble, Messionly1, BuiHuy16) cho 2 file hợp đồng. Chờ Trí bật branch protection `main`: review từ Code Owners + 2 approval |
| 19/11 | Thắng | Xử lý review PR #1 của Trí: hợp đồng 1.2.0 (`BatchTrace.showroom` thêm `id`, tọa độ), design v1.2 (`media.claim` / `release` cho ảnh gắn bằng khóa ngoại, `cleanupMedia` bỏ qua ảnh còn tham chiếu), sửa thông điệp ERR-BATCH-01. Không thêm ERR-AUTH-03 vào `x-errors` của `uploadMedia` vì là lỗi dùng chung |
| 19/11 | Thắng | `06-tasks.md` v1.2: tách bàn bạc sang TASK-BID-06, SCR-20 vào RFQ-06, MEDIA-01 chia 2 đợt, thêm TASK-SYS-09 deploy thử ở Sprint 2. Cần Trí, Huy xác nhận phần đổi phạm vi |
| 19/11 | Thắng | `06-tasks.md` v1.1: đối chiếu task Sprint 1 với khung (§6.5), sửa hạn `loginAs`, thêm tiêu chí Sprint 2, thêm §10 giao task cho AI. `CLAUDE.md`: tách quy tắc đọc tài liệu khi viết tài liệu và khi code |
| 19/11 | Thắng | Sửa CI PR 2: thêm `postinstall: prisma generate` cho `apps/api` (CI cài sạch nên thiếu Prisma Client). CI xanh, kể cả bước migrate trên Postgres thật |
| 19/11 | Thắng | Dựng khung monorepo (TASK-SYS-01 … 03): api 4 lớp + stub §3.3, web 49 route, CI, migration. Ghi chú: trigger chỉ thêm của `StatusHistory` cho phép xóa dây chuyền khi xóa nháp yêu cầu (cần test trên DB thật) |
| 19/11 | Thắng | Sửa R1 … R9 trong BRD / SRS / design; thêm bảng duyệt (R10, chờ ký) |
| 19/11 | Thắng | Rà soát BRD v1.3 / SRS v1.2: dùng được, 11 lỗi hình thức. Viết `06-tasks.md` v1.0 (3 sprint) và file này |
| 16/11 | Thắng | BRD v1.3, SRS v1.2 (rút gọn theo tiêu chí chấm), design v1.1, hợp đồng 1.1.0; validate / lint qua |

## 9. Lỗi còn mở từ review (kiểm lại khi review PR sau; xong thì gạch dòng)

**`shared/db/tx.ts` (#19, #20)**: Huy đã sửa hết các lỗi review (P2034 / 40P01 retry, 55P03 → ERR-SYS-04, bỏ dò message, JSDoc retry-safe, `continueAfterExpiry`, `version`), đã merge. **Khi review PR sau: không gửi NTF / Redis / file trong callback của `withTx` / `withRequestLock` (callback có thể chạy lại).** Còn nhỏ:
- ~~`tx.ts` import `modules/rfq`, `modules/bid` (chiều shared → module). Khi `rfq/index.ts` re-export service sẽ thành vòng import, cần soát.~~ Đã gỡ ở #219 (23/12): `tx.ts`, `rfq.state.ts` import file lá `bid.errors`; quét tĩnh `apps/api/src` không còn vòng import.
- `06-tasks.md` §6.5 dòng RFQ-01: cột "còn" vẫn ghi `applyExpiryIfDue`.

~~**#37**~~ đã merge 22/11. Bản sửa ảnh bìa SCR-03 (3,01 → 2,65–2,74 s) nằm ở #50.

**Việc cần code của Thắng** (làm xong việc nào thì xóa dòng đó)
- ~~ADM: resolver ảnh hồ sơ~~ → #54 (Trí, đã approve).
- ~~ADM web: `onUploadingChange` cho form đăng ký~~: lỗi thời, từ #42 form gửi ảnh trong cùng request multipart.
- ~~ADM web (#14): `ProtectedImage`~~ → #55 (merge sau #54).
- ~~Test: chuyển sang `describeDb` / `loginAs`~~ → #56.
- ~~SYS: regex `fill()`~~ → #52.
~~- Design §9.1: TTL `cache:categories` / `cache:stages` 300 → 60 giây~~ gộp vào #48 (30 giây).
- ~~Web khung (`AppLayout`) 44 px, footer~~ → #53.
- ~~**Cache (design §9.2):** `max-age=30` + Redis 60 giây = 90 giây~~ → chốt TTL Redis công khai 30 giây, design v1.6, PR #48 (chờ Trí / Huy xem). Giải quyết luôn góp ý cache ở #24.
- ~~Seed: chạy 2 lần trên Postgres thật~~ Trí đã chạy (comment #35): số lượng không đổi, không nhân đôi.
- ~~TASK-SYS-07: khung chung test phân quyền~~ → #51. Ô P34: không cần sửa, SRS §6.1 đã ghi "Theo ngữ cảnh ở FR-MEDIA-01".
- ~~TASK-SYS-09: `proxy_read_timeout` ≥ 120 giây cho `/api/v1/media`~~ → #95.
- ~~NTF-03 (rà phát thông báo, 24/11): kiểm lại danh sách NTF đã phát sau khi #83, #85 merge.~~ Đã rà 23/12: đủ 18 loại NTF của SRS §8 đều được phát (adm 16–18, bid 02–05, rfq 01, 06–15, hết hạn 10).
- ADM-05: `lockUser` hủy phiên **sau** commit (`auth.revokeSessions`) thay vì trong transaction như design §5 A6; trạng thái LOCKED đã chặn mọi request ngay. ~~Sau #85: xóa cache Guest của các yêu cầu bị rút báo giá sau commit của `lockUser`~~ (#124). Hủy phiên sau commit được giữ: LOCKED chặn mọi request, và Redis không được gọi trong callback `withTx`.

**Nhỏ, chưa sửa (đã approve)**: ~~#18, #21, #36~~ xong ở #46 (#18 giữ `ERR-PROD-05`, Trí giải thích FR-PROD-09 đã hủy).

**Đợt 3, 4 (đã merge)**: #16, #22, #26, #27, #41, #28, #29, #33. Còn nhỏ:
- ~~#22: hộ bị khóa thì bỏ `product.id`~~ Thắng chốt giữ cách của Trí (21/11).
- #22: mã lô không tồn tại không được cache. Trí chấp nhận vì đã có rate-limit; xem lại nếu đo tải thấy bị dò.
- ~~#28 (`stageId` ngoài danh sách, `ERR-QR-02` viết cứng), #33 (`?q=` trống)~~ xong ở #46.
- #33: CTA `/mua-si/yeu-cau/moi?referenceProductId=`: form SCR-33 của Huy (TASK-RFQ-06) phải đọc đúng tham số này.
- ~~#29: chuyển thẻ mất thay đổi chưa lưu~~ xong ở #46. ~~Thẻ Tùy biến~~ xong ở #39; sau này có thể thêm nút "Lên đầu" / "Xuống cuối".

**RFQ / BID (Huy)**: #23, #24, #43 đã sửa hết, approve 23/11. Còn mở:
- #43 (nhỏ): ~~hủy nháp ra `ERR-RFQ-15` vì `cancelQuoteRequest` chưa có `ERR-RFQ-06`~~ (contract #155 đã merge; sửa code trong PR này); ~~NTF-08 viết cứng~~ (đã sửa ở #156). Còn: `withRequestAndUserLock` lặp phần hết hạn của `withRequestLock`.
- ~~#57: đã sửa thông báo `ERR-BID-09`, nguồn mã lỗi và cách xử lý lỗi `showroomRef`. Review 24/11 của Trí yêu cầu bổ sung quyền ADMIN đọc ảnh mẫu sau khi yêu cầu đóng, và kiểm tra lại trạng thái Artisan trong transaction sửa / rút báo giá.~~ (đã sửa trong code, kiểm 09/12)
- ~~#58: form không đọc `?referenceProductId=` (CTA #33); ô chọn sản phẩm chỉ có trang 1 `/products`, khi sửa thì sản phẩm cũ có thể không hiện; chưa kiểm trên trình duyệt.~~ (đã sửa trong code, kiểm 09/12)
- ~~#59: `acceptBids` phải dùng `withRequestAndUserLock`; tách kiểm Submitted (3) trước phiên bản (4); `details.bids` dùng mapper `BidCompareRow` thật.~~ (đã sửa trong code, kiểm 09/12)
- ~~#60: `lockedAllotment` cũng khóa `User` trước; đổi sang `batch.lockBatchForShowroom` (#62); `invalidateGuestReads` sau ST-10 / ST-11; Buyer thấy mọi `progressUpdates` (FR-RFQ-16).~~ (đã sửa trong code, kiểm 09/12)
- ~~#61 (không chặn): lọc ứng viên sát điều kiện thật (BIDDING chỉ khi quá hạn 7 ngày hoặc không còn Submitted); `try/catch` từng dòng.~~ Đã có trên `main` (23/12 kiểm lại): `expiryCandidateWhere` lọc đúng ST-07 / ST-08, job có `try/catch` từng dòng.

**Ghi lại cho lần sửa hợp đồng tới (PR `contract:`)**: `cancelQuoteRequest` thêm `ERR-RFQ-06`; `unlinkAllotmentBatch` thêm `ERR-RFQ-19`; mô tả `listRequestBids` ghi Artisan / Admin nhận ERR-RFQ-15, nhưng `x-roles: [BUYER]` + design §4.2 cho ERR-AUTH-03 (code theo design). SRS §6.1 lệch `x-roles` (test SYS-07 theo `x-roles`, sửa SRS lần tới): P08 Admin ✖ nhưng `registerBuyer` / `registerArtisan` không khai báo 403 (test: không tạo được tài khoản ADMIN qua đăng ký); P10 Artisan Đã duyệt ✖ nhưng `getMyArtisanProfile` cho phép.

**UX đợt 4, 5 (#133, #134, Trí)**: còn mở trước khi merge:
- ADR-16 (three.js, chunk `FanStudio` khoảng 160 KB gzip, chỉ tải khi gần khối 3D): trạng thái "Đề xuất" ở design v1.10, **cần Thắng và Huy duyệt** vì là thư viện lớn ngoài stack đã chốt.
- #133 sửa RFQ editor của Huy (`DesignDraftCard`, `SizeHelper`, `QuoteRequestEditorPage` đọc `?mau=thiet-ke`): **Huy cần xem**. Nếu không kịp trước 13/12 thì cân nhắc tách phần "thiết kế quạt → RFQ" ra khỏi #133.

**Mẫu lỗi hay gặp (soát ở mọi PR)**
- Tệp sinh ra khi chạy test (`apps/api/uploads-test/`) lọt vào commit merge do `git add -A`: xem danh sách file của PR trước khi review code.
- Cache: tổng `max-age` trình duyệt cộng TTL Redis phải ≤ 60 giây; khi ghi phải xóa **mọi** key liên quan (ví dụ `cache:map:pins`), không chỉ key chính.
- Một row dữ liệu xấu không được làm cả danh sách ra 500: lọc ở `where`, đừng throw trong mapper.
- Chuỗi không `.trim()` trước khi kiểm độ dài (tên, stageName, description).
- Thông báo lỗi viết cứng thay vì `<mod>Errors.create(...)` (catalog sinh từ SRS §10).
- Map lỗi Zod rơi vào mã fallback sai (lỗi field này hiện thông báo của field khác).
- Kiểm tra chỉ chạy khi field có trong PATCH, quên giá trị hiện có (ví dụ danh mục khi publish).
- Update có version không khớp row nào: phân biệt 404 (đã xóa) và 409 (đã đổi).
- Import xuyên module không qua `index.ts`; commit / PR thiếu ID FR.
- Sửa `openapi.yaml` / `schema.prisma` trong nhánh tính năng (đã đóng băng: phải PR `contract:` + 2 người duyệt).
- Trường suy diễn (ví dụ `bidClosesAt` từ `bidDeadline`) không được tính lại khi trường gốc đổi.
- `params` của `<mod>Errors.create` phải trùng **đúng tên** trong mẫu SRS (`{trạng thái}`, `{lý do}`), giá trị là nhãn tiếng Việt chứ không phải enum. Sai tên thì `fill()` để nguyên `{…}` trong thông điệp.
- Luồng ghi RFQ / BID / phần việc có chèn `Notification` / `StatusHistory` thì khóa `User` trước R (`withRequestAndUserLock`), vì ADM khóa tài khoản theo thứ tự `User` → R.
- Hộp xác nhận: dùng `useConfirm()` của `shared/ui`, không dùng `window.confirm` (ui-spec §3). Form có nút gửi bằng `Button` phải ghi `type="submit"` (mặc định `button`).

## 10. Việc Trí cần cải thiện (rút ra 24/11, xong thì gạch dòng)

**Dữ liệu demo (người chấm nhìn thấy trước tiên)**
- ~~Giá tham khảo là ước lượng~~ đã đối chiếu với báo (giấy 30–50 nghìn, sơn dầu của Đoàn ≥ 1,5 triệu; `CREDITS.md`). Giá quạt vải / quạt tranh 1 m của Từ Tâm: nhóm tự đặt, chấp nhận cho demo (25/11).
- ~~Tọa độ giả~~ OI-DES-06 đã đóng: tâm làng = Đình Chàng Sơn 21.0346, 105.6054 (cũ là chùa Tây Phương); Từ Tâm dùng tọa độ Google Maps thật. Cô Tuấn đã có tọa độ Google Maps (Số 37 Xóm Đình); Đoàn, bà Thuận dùng vị trí giả định trong làng, chấp nhận cho demo (25/11), không hỏi xưởng nữa.
- ~~Ảnh Đoàn mờ~~ đã phóng to ×2 (Lanczos + làm nét). Đủ dùng cho demo, không chờ ảnh gốc (25/11).
- ~~Dấu DANTRI, H1~~ đã cắt bỏ.
- ~~K2 lặp ảnh~~ lô K2 có 18 ảnh khác nhau, mô tả từng công đoạn cụ thể (có test).
- Bà Phí Thị Mùi mới có 2 ảnh (cần ≥ 3 để dựng showroom). Làng còn khoảng 200 hộ: một buổi về làng chụp ảnh sẽ tăng danh bạ nhiều hơn mọi nguồn trên mạng.
- ~~Lưu bằng chứng xin phép~~ cả 4 xưởng đã đồng ý; nhóm quyết định không lưu ảnh chụp tin nhắn (`XIN-PHEP.md`).

**Cách làm**
- Seed / UI làm "đúng số lượng spec" nhưng chưa **nhìn bằng mắt**: ảnh SVG giống AI, tên sản phẩm không khớp ảnh, 50 hộ trùng ảnh đều do người dùng phát hiện. Sau mỗi thay đổi seed / giao diện: chạy seed, mở danh bạ, trang sản phẩm, trang QR, chụp màn hình rồi mới mở PR.
- Kiểm tra sự thật từ ≥ 2 nguồn trước khi đưa tên người thật vào seed: chủ Xưởng Từ Tâm ban đầu ghi sai theo trang danh bạ doanh nghiệp, báo chí cho biết là NN Nguyễn Quang Hồng.
- Asset phục vụ với `Cache-Control: immutable` thì đổi nội dung phải đổi ID / URL (seed: `imageId` có tiền tố phiên bản).
- Số giả (SĐT, CCCD) phải cố định theo khóa ổn định (slug), không theo thứ tự trong danh sách, nếu không thêm bản ghi sẽ trùng unique với dữ liệu cũ.
- Môi trường dev: thiếu `apps/api/.env` và API của phiên khác chiếm cổng 3000 làm web báo "Hệ thống đang gặp sự cố". Kiểm `curl localhost:3000/api/v1/health` và tiến trình ở cổng 3000 trước khi nghĩ là lỗi code.
