# Danh sách task và kế hoạch phát triển 3 sprint

**Dự án vCraft – làng quạt Chàng Sơn · Nhóm 7**

## 1. Document control

| Mục | Nội dung |
|---|---|
| Mã tài liệu | `docs/06-tasks.md` |
| Phiên bản | 1.2 |
| Ngày phát hành | 19/11/2026 |
| Trạng thái | **Đã hoàn tất** (23/12/2026). Nhóm dùng bản 1.2 làm kế hoạch cho Sprint 0–3 (20/11–12/12); không còn cập nhật. Việc sau Sprint 3 (các đợt UX, seed, CI) theo dõi qua PR và `context.md` §8 |
| Tài liệu nguồn | `docs/04-design.md` v1.2 · `docs/contracts/openapi.yaml` v1.2.0 (102 operation) · `apps/api/prisma/schema.prisma` (26 model). Truy vết tới `docs/03-SRS.md` v1.2 khi cần |
| Phạm vi | Toàn bộ **112 FR còn hiệu lực** (89 Must + 23 Should). Không cắt Should: cả 3 dev có AI hỗ trợ |

**Lịch sử thay đổi**

| Phiên bản | Ngày | Nội dung |
|---|---|---|
| 1.0 | 19/11/2026 | Bản đầu tiên: rà soát đầu vào, lịch 3 sprint, Sprint 0 và Sprint 1 chi tiết, Sprint 2–3 ở mức task |
| 1.1 | 19/11/2026 | Đối chiếu với khung đã dựng (TASK-SYS-01 … 03): thêm §6.5 "Đã có trong khung"; §4.2 sửa hạn `loginAs` và các dòng đã có bản thật; §7 thêm cột "Cần trước", "Xong khi" (đủ cho task ưu tiên 1); thêm §10 "Giao task cho AI". Không đổi ID task |
| 1.2 | 19/11/2026 | Cân lại tải: (1) tách bàn bạc khỏi TASK-BID-02 sang TASK-BID-06 (ưu tiên 2) vì K3 không cần, giảm tải cho Huy trước M2; (2) SCR-20 vào TASK-RFQ-06 (trước đó không task nào có); (3) hạn `withdrawAllForLockedArtisan` 01/12 → 04/12 cho khớp ưu tiên 3; (4) TASK-MEDIA-01 chia 2 đợt, `Logo`, `FanPattern` và bố cục màn hình dời sang TASK-MEDIA-05; (5) thêm TASK-SYS-09 deploy thử trong Sprint 2. Mục (1) và (4) đổi phạm vi việc của Huy và Trí: cần hai người xác nhận khi duyệt |

**Quy ước:** `TASK-<MOD>-xx` cố định, không đánh số lại; task bỏ thì ghi "Đã hủy". Đơn vị ước lượng là ngày-người (có AI hỗ trợ). D1 … D7 là ngày thứ 1 … 7 của sprint.

---

## 2. Kết quả rà soát đầu vào (19/11/2026)

**Kết luận: BRD v1.3 và SRS v1.2 đủ tốt để làm nguồn cho code.** Không có mâu thuẫn nghiệp vụ, không có ID treo, truy vết đầy đủ. Chỉ còn lỗi hình thức (bảng dưới), sửa trong TASK-SYS-00, không ảnh hưởng hợp đồng.

| Kiểm tra (script trên toàn văn) | Kết quả |
|---|---|
| BR | 71 ID: 48 Must · 14 Should · 0 Could · 9 Đã hủy. Phân bổ Must 15 / 16 / 17 (Thắng / Trí / Huy) khớp §14.3 |
| BR → SRS | 71/71 BR được SRS tham chiếu; 48/48 BR Must có ít nhất 1 FR Must |
| FR | 124 ID: 89 Must · 23 Should · 12 Đã hủy. Must theo người 26 / 33 / 30 (Thắng có FR-SHOW-11), khớp §11.3 |
| ID treo | Chỉ FR-RFQ-27 và ERR-AUTH-90, đều cố ý (dự phòng / ID cũ trong Open Issues) |
| Mã lỗi, màn hình, thông báo | 121 ERR (115 hiệu lực) · 46 SCR (44 hiệu lực) · 18 NTF · 22 ST · 57 BRULE, không ID nào dùng mà thiếu định nghĩa |
| Hợp đồng | `openapi.yaml` 1.2.0, 102 operation; schema 26 model; `prisma validate` và `redocly lint` đã qua (OI-DES-04). 86/89 FR Must có operation, 3 FR còn lại là web / seed |
| Open Issues | BRD 11/11, SRS 13/13 đã đóng. Design còn OI-DES-01, 02, 03, 06, 07, 08, 09: đều đã có phương án, không chặn code |

**Lỗi hình thức cần sửa (TASK-SYS-00)**

| # | Vị trí | Vấn đề | Sửa |
|---|---|---|---|
| R1 | BRD §2 | Bảng tóm tắt còn "71 BR (50 Must · 14 Should · 7 Could)" và "56 BRULE" | 48 Must · 14 Should · 0 Could · 9 Đã hủy; 57 BRULE |
| R2 | BRD §12.3 DEP-05 | Ghi dịch vụ thông báo do Huy giao cho Thắng; từ v1.2 NTF thuộc Thắng | Đổi thành "Thắng → Trí, Huy" |
| R3 | BRD BR-03 (Must) | AC (2) khóa tạm sau 5 lần sai, trong khi FR-AUTH-03 là Should | Không sửa tài liệu: làm FR-AUTH-03 ngay ở Sprint 1 (TASK-AUTH-02, nửa ngày) nên AC của BR-03 vẫn đạt |
| R4 | BRD §10, §14.2, §15.1 | Còn "trạng thái đã đọc" của tin nhắn, "chế độ hiển thị" của tin, mục glossary "Ghi chú đính chính" | Ghi "(đã hủy v1.3)" |
| R5 | BRD §16 | Tiêu đề cột "Quyết định (v1.1)"; OI-11 ghi "Còn 50 Must" (nay 48) | Sửa lời (đã nêu ở rà soát 16/11, mục B3) |
| R6 | SRS UC-32, FR-MEDIA-01 (bảng ngữ cảnh), SCR-09, SCR-42, ERR-NEWS-02 | Còn nhắc "chế độ hiển thị" của tin (FR-NEWS-07 đã hủy) | Bỏ phần đó |
| R7 | SRS SCR-25, SCR-26, SCR-33 | Còn FR-BATCH-08, FR-BATCH-09, FR-RFQ-26 và "khôi phục nháp" | Bỏ tham chiếu tới FR đã hủy |
| R8 | SRS §8 NTF-06, NTF-16 | Kênh "App, Email" | Chỉ "App" |
| R9 | Design §1, §13.1 | Changelog ghi v1.0 ngày 19/11 nhưng v1.1 ngày 16/11; nhật ký hợp đồng chưa có dòng 1.1.0 | Sửa ngày; thêm dòng 1.1.0 |
| R10 | BRD, SRS, Design | Cả ba đang Draft, chưa có bảng ký duyệt (rà soát 16/11, mục B2) | Thêm bảng duyệt 3 người, chuyển Approved trước 21/11 |
| R11 | `docs/05-ui-spec.md` | Chưa có, nhưng design §17 dẫn tới để chốt màu, font, route | Viết trong TASK-MEDIA-01 (route do Thắng chốt ở TASK-SYS-03) |

**Trạng thái (19/11/2026):** R1, R2, R4 … R9 đã sửa (thêm ngày thật cho changelog của BRD v1.2, SRS v1.0 / v1.1; sửa luôn design §7.5 và ADR-05 về ảnh tin tức). R3 xử lý bằng TASK-AUTH-02. R10: đã thêm bảng duyệt vào cả ba tài liệu, **chờ 3 người ký** trước 21/11. R11 thuộc TASK-MEDIA-01. Kiểm tra lại sau khi sửa: ID và truy vết không đổi.

---

## 3. Lịch tổng thể

| Giai đoạn | Thời gian | Mục tiêu |
|---|---|---|
| Sprint 0 | T5 20/11 – T7 21/11 | Duyệt tài liệu, đóng băng hợp đồng, dựng khung chạy được để D1 của Sprint 1 cả 3 người code ngay |
| **Sprint 1** | CN 22/11 – T7 28/11 | **Nền móng + luồng lõi qua API**: phiên, duyệt hộ, ảnh, showroom, sản phẩm, lô, trang QR, đăng yêu cầu, báo giá kín |
| Sprint 2 | CN 29/11 – T7 05/12 | **Đủ 112 FR**: chốt có khóa bản ghi, phần việc → Delivered, bàn bạc, hết hạn, bản đồ, tin tức, trang chủ, toàn bộ Should, toàn bộ màn hình |
| Sprint 3 | CN 06/12 – T7 12/12 | **Ổn định để demo**: seed đầy đủ, kiểm thử NFR (ST, đồng thời, phân quyền), hoàn thiện giao diện, triển khai VPS, quét QR thật |
| Dự phòng | CN 13/12 – T2 14/12 | 13/12 đóng băng code (chỉ sửa lỗi chặn demo). 14/12 nộp sản phẩm |

**Mốc kiểm tra**

| Mốc | Ngày | Tiêu chí |
|---|---|---|
| M0 | 21/11 | Hợp đồng đóng băng (tag `contract-v1.2.0`); `npm run dev` chạy cả api và web; CI xanh |
| M1 | 28/11 | Đạt danh sách nghiệm thu Sprint 1 (§6.4) |
| M2 | 02/12 | Kịch bản K3 "5.000 quạt in logo" chạy trọn Draft → Delivered trên giao diện, chia cho 2 hộ |
| M3 | 05/12 | 112 FR xong; test ST-01 … ST-22 qua; mọi màn hình hiệu lực có route |
| M4 | 10/12 | Chạy trên VPS qua HTTPS; quét QR bằng 2 điện thoại thật; seed đầy đủ (design §12.1) |
| M5 | 12/12 | Diễn tập demo K1 … K8 đúng thiết bị, mỗi người tự giải thích phần code của mình |

---

## 4. Nguyên tắc chia việc và chống nghẽn

### 4.1. Chia việc

- **Module dọc theo `CLAUDE.md`**: mỗi người làm module của mình từ DB → API → UI. Riêng FR-SHOW-11 (trang chủ, `modules/home/`) do Thắng làm.
- **Không ai chờ ai:** mọi hàm giao tiếp giữa module (design §3.3) có **stub chạy được** từ 21/11, trả dữ liệu giả đúng kiểu. Người dùng code theo stub; người cung cấp thay bằng bản thật theo hạn ở §4.2, không đổi chữ ký.
- **Dữ liệu giả cục bộ:** mỗi người viết `prisma/seed/<mod>.seed.ts` tối thiểu ngay khi tạo bảng, để người khác chạy `npm run seed` là có dữ liệu.
- **Test không cần UI đăng nhập:** helper `loginAs(role, overrides)` (TASK-SYS-04) tạo phiên trực tiếp, nên API của Trí và Huy test được từ D1.

### 4.2. Bảng giao nhận giữa các người (hạn bản thật)

| Giao | Người giao | Người nhận | Stub | Bản thật |
|---|---|---|---|---|
| Khung repo, Docker, CI, migration đầu, `shared/http`, `validate`, `pagination` | Thắng | Cả nhóm | – | 21/11 |
| File `index.ts` của 13 module với chữ ký §3.3 | Thắng tạo file, chủ module giữ | Cả nhóm | 21/11 | – |
| `types.gen.ts`, `shared/api/client.ts`, `router.tsx` | Thắng | Cả nhóm | – | 21/11 |
| `loginAs` (test), middleware `authenticate`, `requireRole`, `requireApprovedArtisan` | Thắng | Trí, Huy | Middleware: bản khung đã có (19/11) | `loginAs`: 22/11 (D1, TASK-SYS-04) · middleware đủ Redis: 24/11 |
| `ntf.notify / notifyMany`, `adm.audit` | Thắng | Trí, Huy | – | Đã có (19/11) |
| `withTx`, `lockRow`, `withRequestLock` (`shared/db/tx.ts`) | Huy (khung đã viết sẵn) | Cả nhóm | Bản chạy được đã có (19/11) | 23/11: gọi `applyExpiryIfDue` sau khi khóa |
| Design token trong `tailwind.config.ts` + `shared/ui` cơ bản | Trí | Thắng, Huy | 22/11 (token) | 23/11 (đợt 1: `Button`, `Card`, `FormField`, `ErrorBanner`) · 25/11 (đợt 2) |
| `uploadMedia`, `media.attach / detachAll / claim / release / listFor / toImageRef` | Trí | Thắng (hồ sơ), Huy (ảnh mẫu, tin nhắn, tệp đính kèm) | 21/11 | 24/11 |
| `show.createDraftShowroom`, `getShowroomRefs` | Trí | Thắng (duyệt hồ sơ), Huy | `createDraftShowroom` đã ghi được showroom Nháp (19/11) · `getShowroomRefs`: 21/11 | 24/11 |
| `show.findMatchingArtisanIds`, `isMatch` | Trí | Huy (FR-RFQ-05) | 21/11 (trả rỗng) | 26/11 |
| `prod.getPublicProductRef`, `listLatestPublic` | Trí | Huy (FR-RFQ-03), Thắng (trang chủ) | 21/11 | 30/11 |
| `batch.lockOwnedBatch`, `getBatchRefs` | Trí | Huy (FR-RFQ-17) | 21/11 | 30/11 |
| `rfq.listOpenSummaries`, `countByStatus` | Huy | Thắng (trang chủ, bảng làm việc Admin) | 21/11 | 30/11 |
| `bid.withdrawAllForLockedArtisan` | Huy | Thắng (FR-ADM-09) | 21/11 | 04/12 (ADM-05 cũng ưu tiên 3) |
| `auth.revokeSessions`, `invalidateUserSnapshot` | Thắng | Thắng (adm) | – | 24/11 |

`loginAs` có ở D1 không làm ai phải chờ: các task D1 của Trí và Huy (MEDIA-01, PROD-01, RFQ-01) không cần đăng nhập. Task đầu tiên cần route có đăng nhập là MEDIA-02 (D2) và RFQ-03 (D3).

### 4.3. Definition of Done (mọi task code)

1. Handler và hàm gọi API trùng `operationId`; request / response khớp `openapi.yaml`; Zod schema khớp ràng buộc trong bảng trường của FR.
2. Đúng 4 lớp route → controller → service → repository; trường trả về chỉ do `<mod>.mapper.ts` quyết định.
3. Lỗi trả đúng `ERR-<MOD>-xx` và mã HTTP ở design §10.2, thông điệp tiếng Việt trong `<mod>.errors.ts`.
4. Test: unit cho mỗi nhánh luật trong phần "Xử lý" của FR; integration (Supertest) ≥ 1 ca thành công + ≥ 1 ca bị từ chối cho mỗi operation.
5. UI (nếu có): dùng token và `shared/ui`, không ghi cứng màu; có trạng thái đang tải / trống / lỗi; dùng được ở 360 px; kiểm tra form tại trường (NFR-20.1); URL theo route table.
6. PR có ID task và FR trong tiêu đề, CI xanh, 1 người review. Sửa hợp đồng: PR riêng, 2 người duyệt (design §13).

### 4.4. Quy trình Git

- Nhánh `feat/<mod>-<task-id>` (vd. `feat/rfq-TASK-RFQ-07`), sống ≤ 3 ngày, merge vào `main` qua PR, rebase hằng ngày.
- Commit: `feat(rfq): accept bids with request lock [TASK-RFQ-07, FR-RFQ-13]`.
- Mỗi tối cập nhật cột trạng thái ở §6.3 (hoặc issue GitHub tương ứng) và mục "Nhật ký tiến độ" trong `context.md`.

---

## 5. Sprint 0 (20–21/11): chuẩn bị

| ID | Việc | Người | Ước lượng | Xong khi |
|---|---|---|---|---|
| TASK-SYS-00 | Sửa R1 … R10 ở §2; cả nhóm duyệt BRD v1.3, SRS v1.2, design v1.2, tài liệu này; đóng băng hợp đồng; thêm `CODEOWNERS` (3 người cho 2 file hợp đồng) | Thắng (cả nhóm duyệt) | 0,5 | Ba tài liệu ở trạng thái Approved, có bảng ký duyệt; tag `contract-v1.2.0` |
| TASK-SYS-01 | Monorepo npm workspaces (`apps/api`, `apps/web`); TypeScript, ESLint, Prettier; `docker-compose.yml` (db, redis) và `docker-compose.test.yml`; migration đầu từ `schema.prisma` + trigger chặn UPDATE / DELETE cho `AuditLog`, `StatusHistory`; GitHub Actions: lint, typecheck, test, `prisma validate`, `redocly lint` | Thắng | 1 | `docker compose up -d db redis && npm run dev` chạy; CI xanh trên `main` |
| TASK-SYS-02 | `apps/api` theo design §3.1: `config/env.ts`, `shared/` (prisma, redis, cache, rateLimit, errors + bảng ERR → HTTP, errorHandler, validate, pagination, asyncHandler, `time/vn.ts`); thư mục mẫu `modules/_template`; 13 module có `index.ts` stub với chữ ký §3.3; `jobs/scheduler.ts` khung | Thắng | 1 | `GET /api/v1/health` trả 200; mỗi module có route rỗng gắn vào `app.ts` |
| TASK-SYS-03 | `apps/web` theo design §3.2: Vite + React 18 + Tailwind + React Router; `shared/api/client.ts` (fetch, Bearer, tự refresh khi 401); script sinh `types.gen.ts` (openapi-typescript); `router.tsx` gộp `routes.tsx` từng feature; layout và trang 404; **bảng route** theo sitemap SRS §7.6 ghi vào `05-ui-spec.md` §Route | Thắng | 0,5 | Mở được mọi route (trang trống có tiêu đề); dán URL sâu vào tab mới vẫn mở đúng |

Trí và Huy có thể bắt đầu sớm TASK-MEDIA-01 và TASK-RFQ-01 trên nhánh riêng từ 20/11 (không phụ thuộc khung).

**Trạng thái (19/11/2026):**

| ID | Trạng thái | Ghi chú |
|---|---|---|
| TASK-SYS-00 | Đang | R1 … R9 đã sửa; còn chờ 3 người ký bảng duyệt, tag `contract-v1.2.0`. `CODEOWNERS` đã thêm (19/11); còn bật branch protection cho `main` (cần quyền admin: Trí) |
| TASK-SYS-01 | Review | Monorepo, ESLint / Prettier, 2 file compose, CI, migration `init` + `immutable_logs`. Máy dev chưa có Docker nên **chưa chạy migration trên DB thật**: lần chạy CI đầu tiên là phép thử |
| TASK-SYS-02 | Review | `shared/` đủ theo design §3.1; 13 module có `index.ts` (stub §3.3; `ntf.notify`, `adm.audit`, `show.createDraftShowroom` đã là bản thật), router rỗng, `<mod>.errors.ts` sinh từ SRS §10 (115 mã, test đối chiếu bảng HTTP); middleware xác thực bản khung (JWT + bảng Session, chưa có Redis); module mẫu `_template` |
| TASK-SYS-03 | Review | Web: router 49 route theo sitemap (trang giữ chỗ), API client tự refresh, `AuthProvider`, `RequireRole`, layout, trang 404; bảng route ở `05-ui-spec.md` §1 |

---

## 6. Sprint 1 (22–28/11): nền móng và luồng lõi

### 6.1. Mục tiêu

Hết Sprint 1, mọi luồng chính của từng module chạy được **qua API có test**, phần lớn đã có giao diện cơ bản dùng design system. Các module dùng chung (phiên, ảnh, thông báo, audit, khóa giao dịch) là **bản thật**, không còn stub.

### 6.2. Task theo người

**Trước khi làm một task, đọc dòng của task đó ở §6.5**: nhiều phần đã có sẵn trong khung, không viết lại.

**Nguyễn Đình Thắng – AUTH, ADM, NTF, SYS**

| ID | Việc | FR / operation | Ngày | Cần trước | Xong khi |
|---|---|---|---|---|---|
| TASK-SYS-04 | Hạ tầng test: DB test theo schema riêng mỗi file, `TRUNCATE` giữa các ca; factory (user, showroom, product, quoteRequest…); `loginAs(role, overrides)`; `runSeed()` | – | D1 | SYS-01 | Trí, Huy viết được integration test cho route cần đăng nhập |
| TASK-AUTH-01 | Đăng ký Buyer, đăng nhập, refresh xoay vòng, đăng xuất, `getMe`; bảng `Session`, cookie `vc_rt`, khóa Redis `auth:session:*`, `auth:user:*`; middleware `authenticate`, `optionalAuth`, `requireRole`, `requireApprovedArtisan`; `auth.revokeSessions`; seed Admin | FR-AUTH-01, 02, 04, 05, 10 · `registerBuyer`, `login`, `refreshSession`, `logout`, `getMe` | D1–D3 | SYS-02 | Test: đăng xuất làm phiên mất hiệu lực ngay; Admin gọi route Buyer nhận ERR-AUTH-03; mật khẩu chỉ lưu bcrypt |
| TASK-AUTH-02 | Khóa tạm đăng nhập: 5 lần sai / 15 phút theo email, 20 lần / 15 phút theo IP (Redis) | FR-AUTH-03 (Should) · `login` | D3 | AUTH-01 | 3 AC của FR-AUTH-03 có test |
| TASK-ADM-01 | `adm.audit(tx, …)` bản thật, cùng transaction của thao tác | FR-ADM-12 (phần ghi) | D2 | SYS-02 | Thao tác lỗi → 0 bản ghi; thành công → đúng 1 |
| TASK-NTF-01 | `ntf.notify / notifyMany` bản thật (bỏ người thao tác); `listNotifications`, `getUnreadNotificationCount`, `markNotificationRead` | FR-NTF-01, 02, 03 | D2 | SYS-02 | Integration test cho 3 operation; module khác gọi được trong `tx` |
| TASK-AUTH-03 | Web: `AuthProvider` (refresh khi tải trang, giữ access token trong bộ nhớ), `RequireRole`, `returnTo`; SCR-12 Đăng nhập, SCR-13 Đăng ký Buyer; điều hướng theo vai trò sau đăng nhập | FR-AUTH-06; UI của FR-AUTH-01, 02, 03 | D3–D4 | AUTH-01, MEDIA-01 (token) | Guest bấm "Đăng yêu cầu" → đăng nhập → quay lại đúng trang; F5 không mất phiên |
| TASK-ADM-02 | Đăng ký Artisan kèm hồ sơ và ảnh trong một thao tác; trang trạng thái hồ sơ. Web: SCR-14 (form nhiều bước), SCR-19 | FR-ADM-01, 02 · `registerArtisan`, `getMyArtisanProfile` | D4–D5 | AUTH-01, MEDIA-02 | CCCD trùng / trùng Admin bị từ chối; NTF-18 tới mọi Admin; Artisan chưa duyệt chỉ vào được SCR-19 |
| TASK-ADM-03 | Hàng chờ, chi tiết hồ sơ (CCCD đầy đủ chỉ ở đây), duyệt (tạo showroom Nháp qua `show.createDraftShowroom`), từ chối kèm lý do. Web: SCR-36, SCR-37, SCR-38 | FR-ADM-03, 04, 05, 06 · `listArtisanProfiles`, `getArtisanProfile`, `approveArtisanProfile`, `rejectArtisanProfile` | D5–D7 | ADM-01, NTF-01, SHOW-01 (`createDraftShowroom`) | Test A3, A4 (thành công + bị từ chối); audit log có bản ghi; NTF-16 / 17; hai Admin duyệt cùng lúc chỉ 1 có hiệu lực |
| TASK-NTF-02 | Web: chuông thông báo trên thanh điều hướng (polling 30 giây, ADR-09), danh sách thả xuống, trang SCR-17; bấm thông báo mở đúng màn hình đích | FR-NTF-02, 03 (UI) | D6–D7 | NTF-01, SYS-03 | Duyệt hồ sơ → Artisan thấy thông báo ≤ 60 giây, bấm vào mở SCR-21 |

**Phạm Vinh Trí – SHOW, PROD, BATCH, QR, MEDIA, design system**

| ID | Việc | FR / operation | Ngày | Cần trước | Xong khi |
|---|---|---|---|---|---|
| TASK-MEDIA-01 | Design system: token màu (tre, giấy dó, sơn son), font hỗ trợ tiếng Việt, bo góc, bóng; `shared/ui` đợt 1: `Button`, `Card`, `FormField`, `ErrorBanner`; đợt 2: `Skeleton`, `EmptyState`, `StatusBadge`, `Pagination`, `PageHeader`; viết `docs/05-ui-spec.md` phần token và thành phần (`Logo`, `FanPattern`, bố cục màn hình: TASK-MEDIA-05) | FR-MEDIA-09; NFR-18.1, 18.2 | D1–D2 (bắt đầu từ 20/11), đợt 2 D4 | SYS-03 | Token có trong `tailwind.config.ts` từ D1; Thắng và Huy dùng được đợt 1 từ D2 (23/11), đợt 2 từ D4 (25/11) |
| TASK-PROD-01 | Dữ liệu tham chiếu: seed 6 danh mục, 9 công đoạn mẫu đúng thứ tự; `listCategories`, `listProcessStages` | FR-PROD-01 | D1 | SYS-02 | Cả hai operation có test; seed chạy lại được nhiều lần |
| TASK-MEDIA-02 | Pipeline ảnh: Multer nhận ≤ 10 tệp, kiểm tra loại theo nội dung và cỡ, từ chối riêng lẻ; Sharp tạo 3 bản WebP 300 / 800 / 1.600, bỏ siêu dữ liệu; lưu theo design §7.3; `uploadMedia`, `deleteUnattachedMedia`; hàm `media.attach / detachAll / claim / release / listFor / toImageRef`; `cleanupMedia` bỏ qua ảnh còn được tham chiếu bằng khóa ngoại (design §7.2); phục vụ `/media` tĩnh | FR-MEDIA-01, 02, 03, 04 (API) | D2–D3 | SYS-02 | 1 ảnh 10 MB xử lý ≤ 5 giây; tệp `.gif` / 12 MB bị từ chối riêng, tệp hợp lệ vẫn nhận; Thắng và Huy gọi được `attach` từ 24/11 |
| TASK-MEDIA-03 | Web: `ImageUploader` (chọn nhiều, xem trước, xóa, kéo đổi thứ tự, mô tả thay thế, tiến trình), `ImageFrame` tải lười giữ tỉ lệ, `ProtectedImage` khung | FR-MEDIA-04, 05 (UI) | D3–D4 | MEDIA-01, MEDIA-02 | Dùng được trong form sản phẩm và form đăng ký Artisan |
| TASK-SHOW-01 | API quản lý showroom: hồ sơ xưởng, chứng nhận, thư viện ảnh, chuyên môn, vị trí (bán kính 5 km), giờ mở cửa 7 ngày, công khai (BRULE-09) + slug cố định; hàm `createDraftShowroom`, `getShowroomRefs`, `findMatchingArtisanIds`, `isMatch` | FR-SHOW-01 … 07 · `getMyShowroom`, `updateMyShowroom`, `add/update/deleteShowroomCertificate`, `setShowroomGallery`, `setShowroomSpecialties`, `setShowroomLocation`, `setShowroomOpeningHours`, `publishShowroom` | D3–D5 | MEDIA-02, PROD-01 | Thiếu thông tin tối thiểu thì không công khai được; đổi tên hộ sau công khai không đổi slug; Huy dùng được `findMatchingArtisanIds` từ 26/11 |
| TASK-PROD-02 | API sản phẩm của tôi (tạo, sửa, đổi trạng thái Nháp → Công khai ⇄ Ẩn, xóa khi chưa có lô) + web SCR-22, SCR-23 | FR-PROD-02, 03, 04, 05 · `createProduct`, `updateProduct`, `deleteProduct`, `listMyProducts`, `getMyProduct` | D5–D6 | SHOW-01, MEDIA-03 | Công khai khi không có ảnh bị từ chối; sản phẩm đã có lô chỉ Ẩn được |
| TASK-BATCH-01 | API lô: tạo lô (mã ngẫu nhiên do máy chủ cấp, `publicUrl` theo `PUBLIC_BASE_URL`), sửa, xóa (chưa có mốc và chưa gắn phần việc), thêm / sửa / xóa mốc (1–10 ảnh, ngày không ở tương lai), gợi ý công đoạn, đánh dấu Hoàn thành | FR-BATCH-01 … 07, FR-QR-01 · `createBatch`, `listMyBatches`, `getMyBatch`, `updateBatch`, `deleteBatch`, `add/update/deleteBatchMilestone`, `completeBatch` | D6–D7 | PROD-02, MEDIA-02 | Test L1, L2, L3, L5 (thành công + bị từ chối); lô Hoàn thành không sửa được mốc |
| TASK-QR-01 | API `getBatchTrace` + web SCR-06 trang QR `/lo/:code` (ưu tiên di động: tóm tắt hộ, thẻ sản phẩm và lô, dòng thời gian dọc có ảnh, nhãn trạng thái đặc biệt) | FR-QR-03, 04 | D7 | BATCH-01, MEDIA-01 | Mở trên điện thoại 360 px không cuộn ngang; lô chưa có mốc hiện "Lô đang được chuẩn bị"; sản phẩm Ẩn vẫn xem được |

**Bùi Công Huy – RFQ, BID, khóa bản ghi**

| ID | Việc | FR / operation | Ngày | Cần trước | Xong khi |
|---|---|---|---|---|---|
| TASK-RFQ-01 | `shared/db/tx.ts`: `withTx`, `lockRow` (`SELECT … FOR UPDATE`), `withRequestLock(requestId)` theo ADR-03 và design §5.1; harness test đồng thời `race(n, opA, opB)` chạy 2 request song song và kiểm bất biến. Phần gọi `applyExpiryIfDue` sau khi khóa thuộc TASK-RFQ-02 vì phụ thuộc lõi state machine | FR-RFQ-14 (nền) | D1–D2 (bắt đầu từ 20/11) | SYS-01 | Test mẫu: 2 giao dịch cùng khóa 1 yêu cầu chạy tuần tự, 20/20 lần |
| TASK-RFQ-02 | Lõi state machine: bảng chuyển hợp lệ của yêu cầu / báo giá / phần việc (ST-01 … ST-22) và hàm `transition()` duy nhất ghi `StatusHistory`; `applyExpiryIfDue` (kiểm tra hạn khi có thao tác); hàm ngày theo giờ Việt Nam (`bidClosesAt`, hạn 23:59:59) | FR-RFQ-21, FR-RFQ-11 (phần kiểm tra khi truy cập) | D2–D3 | RFQ-01 | Unit test: chuyển không có trong bảng bị từ chối; mỗi lần chuyển ghi đúng 1 dòng lịch sử |
| TASK-RFQ-03 | Soạn nháp, sửa, xóa nháp, đăng lên sàn (BRULE-19), sửa khi Sent chưa có báo giá; phát NTF-01 tới hộ phù hợp qua `show.findMatchingArtisanIds` | FR-RFQ-01, 02, 04, 08 · `createQuoteRequest`, `updateQuoteRequest`, `deleteQuoteRequest`, `publishQuoteRequest` | D3–D4 | RFQ-02, NTF-01 (stub được) | Test ST-01, ST-02 + các ca bị từ chối của BRULE-19 (hạn quá khứ, hạn giao trước hạn nhận báo giá…) |
| TASK-RFQ-04 | Sàn và chi tiết theo lớp người xem: `resolveViewerClass` (V1 … V8) và mapper theo nhóm D1 … D14; nhãn "Phù hợp" và xếp ưu tiên; cache 60 giây chỉ cho V8; hàm `listOpenSummaries`, `countByStatus` | FR-RFQ-05, 06, 07, FR-BID-08 (phần yêu cầu) · `listQuoteRequests`, `getQuoteRequest` | D4–D5 | RFQ-03, SHOW-01 (`isMatch`) | Unit test mapper cho cả 8 lớp; Guest không có mô tả, hạn giao; Buyer khác không có tệp, ngân sách |
| TASK-RFQ-05 | Buyer hủy yêu cầu (Sent / Bidding, báo giá → Void, NTF-08); trang "Yêu cầu của tôi" | FR-RFQ-09, 12 · `cancelQuoteRequest`, `listMyQuoteRequests` | D5 | RFQ-02 | Test ST-04, ST-05; yêu cầu Accepted hủy bị từ chối |
| TASK-BID-01 | Gửi báo giá kín (ST-12, kích hoạt ST-03 đúng 1 lần), sửa tạo phiên bản mới (ST-13), rút (ST-14); `listRequestBids` (Buyer chủ, mặc định theo thời điểm gửi), `getBid`, `listMyBids`; `bidCount` = số báo giá Submitted | FR-BID-01, 02, 03, 06, 07, FR-BID-08 · `submitBid`, `reviseBid`, `withdrawBid`, `listRequestBids`, `getBid`, `listMyBids` | D5–D7 | RFQ-04, MEDIA-02 (ảnh mẫu) | Test ST-12, 13, 14 + cặp xung đột số 9 (2 báo giá đầu tiên cùng lúc); Artisan khác và Admin không đọc được nội dung báo giá |
| TASK-RFQ-06 | Web: SCR-10 sàn (lọc trạng thái, danh mục, nhãn "Phù hợp" / "Bạn đã báo giá"), SCR-11 chi tiết theo lớp người xem, SCR-32 "Yêu cầu của tôi", SCR-33 form yêu cầu (lưu nháp, đăng, tệp đính kèm ảnh); SCR-20 bảng làm việc Artisan `/xuong` (trạng thái showroom, yêu cầu phù hợp mới, báo giá đang chờ; khối "phần việc đang làm" thêm ở RFQ-08) | UI của FR-RFQ-01 … 09, 12; FR-BID-07 (SCR-20) | D6–D7 | RFQ-03, 04, 05, AUTH-03, MEDIA-03 | Buyer tạo nháp → đăng → thấy trên sàn trên giao diện, không tải lại trang |

### 6.3. Bảng theo dõi Sprint 1

Cập nhật mỗi tối: `Chưa` · `Đang` · `Review` · `Xong`.

| Ngày | Thắng | Trí | Huy |
|---|---|---|---|
| D1 22/11 | SYS-04, AUTH-01 | MEDIA-01, PROD-01 | RFQ-01 |
| D2 23/11 | AUTH-01, ADM-01, NTF-01 | MEDIA-01, MEDIA-02 | RFQ-01, RFQ-02 |
| D3 24/11 | AUTH-01, AUTH-02, AUTH-03 | MEDIA-02, MEDIA-03, SHOW-01 | RFQ-02, RFQ-03 |
| D4 25/11 | AUTH-03, ADM-02 | MEDIA-01 (đợt 2), MEDIA-03, SHOW-01 | RFQ-03, RFQ-04 |
| D5 26/11 | ADM-02, ADM-03 | SHOW-01, PROD-02 | RFQ-04, RFQ-05, BID-01 |
| D6 27/11 | ADM-03, NTF-02 | PROD-02, BATCH-01 | BID-01, RFQ-06 |
| D7 28/11 | ADM-03, NTF-02 · sprint review | BATCH-01, QR-01 · sprint review | BID-01, RFQ-06 · sprint review |

### 6.4. Nghiệm thu Sprint 1 (M1, 28/11)

1. CI xanh trên `main`; `npm run seed` tạo được Admin, danh mục, công đoạn và dữ liệu tối thiểu của từng module.
2. Buyer đăng ký, đăng nhập, đăng xuất trên giao diện; F5 không mất phiên; sai 5 lần bị khóa tạm.
3. Artisan đăng ký kèm ảnh → Admin duyệt hoặc từ chối trên giao diện → Artisan thấy thông báo ở chuông; audit log có bản ghi.
4. Artisan đã duyệt (qua API hoặc Postman): dựng và công khai showroom; tạo sản phẩm có ảnh 3 cỡ WebP trên giao diện; tạo lô và mốc; mở trang QR `/lo/:code` trên điện thoại.
5. Buyer tạo nháp và đăng yêu cầu trên giao diện; hộ phù hợp nhận NTF-01; Guest chỉ thấy danh sách rút gọn; Artisan gửi, sửa, rút báo giá (API); số báo giá trên sàn đúng.
6. Test xanh: ST-01 … ST-05, ST-12 … ST-14, L1 … L3, L5, A1, A3, A4, cặp xung đột số 9.

### 6.5. Đã có trong khung (19/11/2026)

Khung (TASK-SYS-01 … 03) đã viết sẵn một phần của các task dưới đây. **Không viết lại, không đổi chữ ký hàm** trong `index.ts` (module khác đang gọi). Task không có trong bảng thì làm từ đầu.

| Task | Đã có (dùng luôn) | Còn phải làm |
|---|---|---|
| Mọi task API | Router rỗng `modules/<mod>/<mod>.routes.ts` đã gắn vào `app.ts`; `<mod>.errors.ts` sinh từ SRS §10 (không sửa tay, sinh lại bằng `tools/gen-errors.py`); mẫu 4 lớp `modules/_template`; `shared/http` (`validate`, phân trang, lỗi, `errorHandler`); `shared/redis` (`cached`, `invalidate`, `rateLimit`); `shared/time/vn.ts` | Controller, service, repository, mapper, schemas theo mẫu `_template` |
| Mọi task web | Route giữ chỗ trong `features/<mod>/routes.tsx`, đúng URL ở `05-ui-spec.md` §1; `shared/api/client.ts`; `types.gen.ts` | Thay `PlaceholderPage` bằng trang thật. Không đổi URL; muốn đổi thì sửa cả bảng route |
| TASK-SYS-04 | Chỉ có `apps/api/test/setup-env.ts` | Toàn bộ |
| TASK-AUTH-01 | `shared/auth/authenticate.ts`: `authenticate`, `optionalAuth`, `requireRole`, `requireApprovedArtisan` bản khung (JWT + bảng `Session`, chưa có Redis); `auth.revokeSessions` xóa phiên trong DB; job `cleanupSessions` | 5 operation; khóa Redis `auth:session:*`, `auth:user:*`; `invalidateUserSnapshot` (đang là hàm rỗng); seed Admin |
| TASK-AUTH-02 | `shared/redis/rateLimit.ts` (`hit`, `rateLimit`) | Luật 5 lần / email, 20 lần / IP |
| TASK-ADM-01 | `adm.audit(tx, …)` là bản thật; trigger chặn sửa / xóa `AuditLog` có trong migration | Chỉ còn test: thao tác lỗi → 0 bản ghi, thành công → đúng 1 |
| TASK-NTF-01 | `ntf.notify`, `notifyMany` là bản thật | 3 operation `listNotifications`, `getUnreadNotificationCount`, `markNotificationRead` và test |
| TASK-AUTH-03 | `AuthProvider` (gọi refresh khi tải trang), `RequireRole` (Guest → `/dang-nhap?returnTo=…`), client tự refresh khi gặp 401 | `login()`, `registerBuyer()`, `logout()` gọi API thật (TODO trong `AuthProvider.tsx`); SCR-12, SCR-13; điều hướng theo vai trò và theo `returnTo` |
| TASK-MEDIA-01 | `tailwind.config.ts` có 4 nhóm màu tạm (`brand`, `accent`, `paper`, `ink`); `05-ui-spec.md` v0.1 mới có bảng route | Token thật (đổi tên nhóm màu thì sửa luôn các file trong `web/src/shared` đang dùng); `shared/ui`; phần token và thành phần của `05-ui-spec.md` |
| TASK-MEDIA-02 | `media/index.ts` đã chốt chữ ký `attach`, `detachAll`, `claim`, `release`, `listFor`, `toImageRef`, `registerAccessResolver` (`attach`, `detachAll`, `claim`, `release`, `listFor` đang là stub); job `cleanupMedia` khung | Pipeline Multer + Sharp, `uploadMedia`, `deleteUnattachedMedia`; thay stub bằng bản thật; nội dung job dọn ảnh |
| TASK-SHOW-01 | `show.createDraftShowroom` ghi được showroom Nháp (tên, điện thoại, địa chỉ); `getShowroomRefs`, `findMatchingArtisanIds` (trả rỗng), `isMatch` là stub | 10 operation; bản thật 3 hàm còn lại; thêm 7 dòng giờ mở cửa vào `createDraftShowroom` nếu FR-SHOW-06 cần |
| TASK-RFQ-01 | `shared/db/tx.ts`: `withTx`, `lockRow` (`SELECT … FOR UPDATE`), `withRequestLock` đã chạy được; tích hợp hết hạn được hoãn rõ sang TASK-RFQ-02 | Gọi `applyExpiryIfDue` ngay sau khi khóa (TODO trong `tx.ts`, cần RFQ-02); harness `race(n, opA, opB)`; test 20/20 lần |
| TASK-RFQ-02 | `shared/time/vn.ts`: `bidClosesAt`, `vnDate`, `addDays`, `diffDays`, … (có test); trigger chỉ thêm của `StatusHistory` có trong migration | Bảng chuyển, `transition()`, `applyExpiryIfDue`. Trigger đang cho xóa dây chuyền khi xóa nháp: kiểm tra trên DB thật ở RFQ-03 |
| TASK-RFQ-04 | `rfq.listOpenSummaries`, `countByStatus` là stub; `shared/redis/cache.ts` (`cached`, TTL 60 giây) | Bản thật 2 hàm; mapper theo lớp người xem; cache chỉ cho V8 |
| TASK-RFQ-09 (Sprint 2) | `jobs/expireQuoteRequests.ts` khung; lịch 5 phút có khóa Redis trong `jobs/scheduler.ts` | Nội dung job (TODO trong file) |

---

## 7. Sprint 2 (29/11 – 05/12): đủ tính năng

Ngày cụ thể chốt ở sprint review 28/11. Thứ tự trong cột "Ưu tiên": 1 = làm trước (phục vụ M2 ngày 02/12).

**Thắng**

| ID | Việc | FR | Ưu tiên | Cần trước | Xong khi |
|---|---|---|---|---|---|
| TASK-MAP-01 | `listMapWorkshops`, `getMapConfig`; `shared/lib/openingHours.ts` (`isOpenNow`, tính lại mỗi 60 giây); SCR-07 bản đồ react-leaflet: pin 2 trạng thái, popup 7 thông tin, bộ lọc | FR-MAP-01 … 04 | 1 | SHOW-01 (vị trí, giờ mở cửa) | Chỉ xưởng đã duyệt, không bị khóa, showroom công khai mới có pin; popup đủ 7 thông tin, link mở đúng showroom; `isOpenNow` đúng lúc 08:00 và 17:00 giờ Việt Nam kể cả khi máy đặt múi giờ khác; bật "Đang mở cửa" + "Có trải nghiệm" còn đúng số pin; kéo, chụm được ở 360 px |
| TASK-SHOW-05 | Trang chủ `getHome` + SCR-01: ảnh lớn, 5 lối vào, hộ tiêu biểu xoay vòng, sản phẩm mới, tin mới, yêu cầu đang nhận báo giá (người làm: Thắng) | FR-SHOW-11 | 1 | PROD-03 (`listLatestPublic`), RFQ-04 (`listOpenSummaries`), NEWS-01: đều dùng stub được đến 30/11 | Guest mở trang chủ không bị chuyển tới đăng nhập; đủ các khối, mỗi khối có link tới trang danh sách tương ứng; chạy không lỗi cả khi các hàm còn là stub |
| TASK-NEWS-01 | Tin tức: tạo / sửa / xóa / ghim (≤ 3), Nháp / Đã đăng, danh sách lọc theo loại, chi tiết; SCR-08, 09, 41, 42; audit log | FR-NEWS-01 … 06 | 2 | MEDIA-02, ADM-01 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-AUTH-04 | Hồ sơ cá nhân, đổi mật khẩu (kể cả bắt buộc lần đầu, thu hồi phiên khác); SCR-16 | FR-AUTH-07, 08 | 2 | AUTH-01 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-ADM-04 | Nộp lại hồ sơ bị từ chối, giữ lịch sử các lần nộp | FR-ADM-07 | 2 | ADM-03 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-ADM-05 | Danh sách tài khoản, khóa (hủy phiên, ẩn showroom / sản phẩm / pin, gọi `bid.withdrawAllForLockedArtisan` trong cùng transaction), mở khóa; SCR-39 | FR-ADM-08, 09, 10 | 3 | AUTH-01, BID-04 (stub được) | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-ADM-06 | Admin tạo tài khoản Artisan trực tiếp, mật khẩu ban đầu hiện 1 lần; SCR-40 | FR-ADM-11 | 3 | AUTH-01 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-ADM-07 | Rà đủ mọi loại `AuditAction`; `listAuditLogs` có lọc; SCR-45 | FR-ADM-12, 13 | 3 | ADM-01 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-SYS-09 | Deploy thử lên VPS: `docker-compose.prod.yml`, nginx, HTTPS, seed tối thiểu; chốt tên miền demo (`PUBLIC_BASE_URL`, RISK-08) | – | 2 | SYS-01 | Web và API chạy trên VPS qua HTTPS; tên miền demo đã chốt trước 05/12; các bước deploy ghi vào README |
| TASK-NTF-03 | "Đánh dấu tất cả đã đọc"; kiểm đủ NTF-01 … NTF-18 và quy tắc gộp AS-SRS-10 với Huy, Trí | FR-NTF-01, 04 | 3 | NTF-01; Trí, Huy đã gọi `notify` ở chỗ của mình | Theo AC của các FR; chốt chi tiết ở review 28/11 |

**Trí**

| ID | Việc | FR | Ưu tiên | Cần trước | Xong khi |
|---|---|---|---|---|---|
| TASK-SHOW-02 | Web SCR-21 quản lý showroom: các thẻ hồ sơ, chứng nhận, thư viện ảnh, chuyên môn, vị trí (bấm trên bản đồ), giờ mở cửa; danh sách mục còn thiếu; nút Công khai, xem trước slug | UI của FR-SHOW-01 … 07 | 1 | SHOW-01, MEDIA-03 | Artisan dựng đủ showroom và bấm Công khai trên giao diện; thiếu thông tin tối thiểu thì thấy danh sách mục còn thiếu và không công khai được; xem trước được slug |
| TASK-BATCH-02 | Web SCR-24, 25, 26: lô của tôi, chi tiết lô (ảnh QR dựng bằng `qrcode` + nút tải PNG), form mốc có gợi ý công đoạn; hàm `batch.lockOwnedBatch`, `getBatchRefs` | FR-BATCH-01 … 07 (UI), FR-QR-02 | 1 | BATCH-01 | Ảnh QR tải về, in cỡ 2 × 2 cm, quét bằng 2 điện thoại khác nhau đều mở đúng URL lô; `batch.lockOwnedBatch`, `getBatchRefs` là bản thật **trước 30/11** (Huy cần cho RFQ-08) |
| TASK-SHOW-03 | Showroom công khai `/showroom/:slug` (11 khối, khối trống thì ẩn) và danh bạ hộ (lọc danh mục, công đoạn); sản phẩm nổi bật (≤ 6) và thứ tự bộ sưu tập; SCR-02, SCR-03 | FR-SHOW-08, 09, 10 | 1 | SHOW-01, PROD-02 | Showroom đủ dữ liệu hiện đủ 11 khối; chưa có nghệ nhân, chứng nhận thì 2 khối đó ẩn, trang không lỗi; URL không tồn tại hoặc hộ bị khóa → SCR-15; danh bạ lọc theo danh mục đúng; chọn sản phẩm nổi bật thứ 7 → ERR-SHOW-05 |
| TASK-PROD-03 | Danh sách sản phẩm công khai theo Hộ / Phân loại (24 / trang), tìm kiếm và sắp xếp, chi tiết sản phẩm (không có nút mua); `prod.getPublicProductRef`, `listLatestPublic`; SCR-04, SCR-05 | FR-PROD-06, 07, 08 | 1 | PROD-02 | 24 sản phẩm / trang, lọc theo phân loại và theo hộ đúng; chi tiết có ảnh cỡ lớn, nhãn "Giá tham khảo", link showroom và link lô; không có nút mua; tìm "lua sen" ra "Quạt lụa vẽ sen"; `getPublicProductRef`, `listLatestPublic` là bản thật trước 30/11 |
| TASK-QR-02 | Khối "Lô gần đây" ở showroom và chi tiết sản phẩm | FR-QR-05 | 2 | QR-01, SHOW-03, PROD-03 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-MEDIA-04 | Tệp kín: `getProtectedMedia` + `registerAccessResolver` cho từng ngữ cảnh (hồ sơ, đính kèm yêu cầu, ảnh mẫu báo giá, tin nhắn); tệp PDF đính kèm yêu cầu | FR-MEDIA-08, 06 | 2 | MEDIA-02, RFQ-03, BID-01 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-MEDIA-05 | `Logo`, `FanPattern` (từ MEDIA-01); rà mọi danh sách chỉ dùng thumbnail + tải lười; mọi danh sách có khung xương / trống / lỗi; bố cục màn hình trong `05-ui-spec.md` | FR-MEDIA-05, 09 | 3 | – | Theo AC của các FR; chốt chi tiết ở review 28/11 |

**Huy**

| ID | Việc | FR | Ưu tiên | Cần trước | Xong khi |
|---|---|---|---|---|---|
| TASK-RFQ-07 | Chốt báo giá trong `withRequestLock`: kiểm phiên bản đã thấy, nguyên tử ST-09 + ST-16 / 17 / 19, cố định số báo giá, mở liên hệ Buyer; SCR-34 bảng so sánh có ô chọn, thanh tổng số lượng, hộp xác nhận | FR-RFQ-13, 14, FR-BID-06 (UI), FR-BID-13 | 1 | RFQ-01, RFQ-02, BID-01 | Integration test cho AC của FR-RFQ-13: A 3.000 + B 2.000 → yêu cầu Accepted, C Rejected, 2 phần việc; chỉ chọn A → ERR-RFQ-10, không gì thay đổi; chọn báo giá Withdrawn → ERR-RFQ-12; Admin hoặc Buyer khác bị từ chối. FR-RFQ-14: phiên bản đã thấy bị lệch → ERR-RFQ-11; chốt và sửa giá cùng lúc chỉ 1 thao tác thành công; bấm Chốt 2 lần → 1 bộ phần việc. FR-BID-13: chỉ hộ được chọn thấy email, điện thoại của Buyer |
| TASK-RFQ-08 | Phần việc: bắt đầu sản xuất (ST-20 → ST-10 một lần), tiến độ, gắn / gỡ lô (qua `batch.lockOwnedBatch`), báo bàn giao, Buyer xác nhận (ST-22 → ST-11); SCR-30, SCR-31, thẻ phần việc trong SCR-34, khối "phần việc đang làm" ở SCR-20 | FR-RFQ-15 … 20, 25 | 1 | RFQ-07, BATCH-02 (`lockOwnedBatch`, 30/11) | **M2:** kịch bản K3 chạy Draft → Delivered trên giao diện, chia cho 2 hộ. Test: 2 hộ bắt đầu sản xuất cùng lúc → yêu cầu chuyển In Production đúng 1 lần; tiến độ 120% → ERR-RFQ-20; gắn lô của hộ khác → ERR-RFQ-19; báo bàn giao khi chưa gắn lô → ERR-RFQ-18; xác nhận 2 lần → ghi 1 lần, 1 thông báo; hộ A không thấy phần việc của B |
| TASK-BID-02 | Web SCR-28 form báo giá (thành tiền tự tính, cảnh báo trễ hạn giao), SCR-27 báo giá của tôi. Bàn bạc tách sang TASK-BID-06 | FR-BID-01 … 03, 07 (UI) | 1 | BID-01, MEDIA-03 | Artisan gửi, sửa, rút báo giá trên giao diện (phần báo giá của K3); thành tiền tự tính; hạn giao trễ hơn yêu cầu thì có cảnh báo; SCR-27 liệt kê đúng báo giá của mình |
| TASK-BID-06 | Bàn bạc: `sendBidMessage`, `listBidMessages`; SCR-29 (Artisan), SCR-35 (Buyer) | FR-BID-09, 10 | 2 | BID-01, MEDIA-03; MEDIA-04 cho ảnh trong tin nhắn | Tin nhắn ở báo giá Rejected / Withdrawn / Void → ERR-BID-11; 2.001 ký tự hoặc 4 ảnh → ERR-BID-12; Artisan khác không thấy kênh bàn bạc; người nhận có NTF-05 |
| TASK-RFQ-09 | Job `expireQuoteRequests` mỗi 5 phút có khóa Redis (ADR-04), ST-07, ST-08, NTF-10 | FR-RFQ-11 | 2 | RFQ-02 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-BID-03 | Gửi lại báo giá đã rút (ST-15); lịch sử phiên bản | FR-BID-04, 05 | 2 | BID-01 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-RFQ-10 | Admin: bảng điều phối chỉ đọc (SCR-43), hủy yêu cầu vi phạm (ST-06, audit log), chi tiết yêu cầu đã đóng có audit trước khi đọc (SCR-44), lịch sử trạng thái | FR-RFQ-23, 10, 24, 22 | 2 | RFQ-07, ADM-01 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-RFQ-11 | Tạo nhanh yêu cầu từ sản phẩm ("Yêu cầu báo giá theo mẫu này") | FR-RFQ-03 | 3 | PROD-03 | Theo AC của các FR; chốt chi tiết ở review 28/11 |
| TASK-BID-04 | `bid.withdrawAllForLockedArtisan` (ST-14 biến thể, cặp xung đột số 7) | FR-BID-12 | 3 | BID-01 | Theo AC của các FR; chốt chi tiết ở review 28/11 |

---

## 8. Sprint 3 (06 – 12/12): ổn định và demo

| ID | Việc | Người | Căn cứ |
|---|---|---|---|
| TASK-SYS-05 | Hoàn thiện triển khai từ bản deploy thử (SYS-09): `docker-compose.prod.yml`, nginx (SPA fallback, `/media`, `/api/v1`), HTTPS, `COOKIE_SECURE`; dự phòng Cloudflare Tunnel; lệnh khôi phục dữ liệu demo ≤ 5 phút | Thắng | AS-21, NFR-11, M4 |
| TASK-SYS-06 | Seed tổng (`prisma/seed/index.ts`): gọi seed từng module theo thứ tự; seed Admin, Buyer, Artisan các trạng thái, tin tức | Thắng | Design §12.1 |
| TASK-SYS-07 | Bộ test phân quyền P01 … P36 (≥ 1 ca bị từ chối mỗi dòng), CCCD (R8); test audit log và NTF-01 … 18 | Thắng (mỗi người điền phần module mình) | NFR-07.1, NFR-08.3, NFR-15.1, 15.2 |
| TASK-ADM-08 | Test đủ A1 … A7 | Thắng | NFR-16.1 |
| TASK-SYS-08 | Kịch bản demo K1 … K8, quét QR bằng 2 điện thoại thật (trước 10/12), diễn tập 12/12 | Thắng chủ trì, cả nhóm | RISK-08, M5 |
| TASK-SHOW-04 | Seed 50 showroom công khai có tọa độ, giờ mở cửa đa dạng, chứng nhận, ảnh xưởng | Trí | Design §12.1 |
| TASK-PROD-04 | Seed 500 sản phẩm và 60 lô (lô 9 mốc × 2 ảnh, lô chưa có mốc, lô Hoàn thành, lô của sản phẩm Ẩn, lô của hộ bị khóa); ảnh đi qua đúng pipeline | Trí | Design §12.1, RISK-12 |
| TASK-BATCH-04 | Test L1 … L5 đủ ca bị từ chối; cặp xung đột số 12 × 20 lần | Trí | NFR-16.1, NFR-10.1 |
| TASK-MEDIA-06 | Đo NFR-01.1, 01.2, 02.x, 03.1 trên 4G giả lập với dữ liệu seed; tối ưu nếu chưa đạt | Trí | NFR-01, NFR-02, NFR-03 |
| TASK-MEDIA-07 | Rà giao diện toàn bộ màn hình: 360 – 1.920 px, vùng chạm ≥ 44 px, tương phản ≥ 4,5:1, hiệu ứng chuyển tiếp, bản sắc thống nhất | Trí (cả nhóm sửa màn hình của mình) | NFR-04, 14, 18; tiêu chí chấm điểm 3 (hệ số 0,2) |
| TASK-RFQ-12 | Seed 26 yêu cầu ở đủ trạng thái, ≈ 45 báo giá / 70 phiên bản, ≈ 12 phần việc, gọi đúng service để lịch sử là thật; dữ liệu cho K3, K4, K6, K7, K8 | Huy | Design §12.1, 12.2 |
| TASK-RFQ-13 | Test ST-01 … ST-22: mỗi dòng ≥ 1 ca thành công + ≥ 1 ca bị từ chối đúng mã ERR; kiểm số bản ghi `StatusHistory`, `Notification` | Huy | NFR-16.1 |
| TASK-RFQ-14 | Test đồng thời cặp 1 … 11 × 20 lần với bất biến (số phần việc = số báo giá Accepted, `bidCount` = số Submitted); script K4 cho demo | Huy | NFR-10.1, BO-03 (b) |
| TASK-BID-05 | Test dữ liệu kín trên khóa JSON của phản hồi: D5 … D9 cho 8 lớp người xem; cache V8 không lẫn dữ liệu lớp khác | Huy | NFR-08.1, 08.2 |

---

## 9. Độ phủ FR → TASK

| Module | FR hiệu lực | Task |
|---|---|---|
| AUTH | 01, 02, 04, 05, 10 · 03 · 06 · 07, 08 | AUTH-01 · AUTH-02 · AUTH-03 · AUTH-04 |
| ADM | 01, 02 · 03 … 06 · 07 · 08 … 10 · 11 · 12, 13 | ADM-02 · ADM-03 · ADM-04 · ADM-05 · ADM-06 · ADM-01, ADM-07 |
| NEWS | 01 … 06 | NEWS-01 |
| MAP | 01 … 04 | MAP-01 |
| NTF | 01, 02, 03 · 04 | NTF-01, NTF-02 · NTF-03 |
| SHOW | 01 … 07 · 08 … 10 · 11 | SHOW-01, SHOW-02 · SHOW-03 · SHOW-05 (Thắng) |
| PROD | 01 · 02 … 05 · 06 … 08 | PROD-01 · PROD-02 · PROD-03 |
| BATCH | 01 … 07 | BATCH-01, BATCH-02 |
| QR | 01 · 02 · 03, 04 · 05 | BATCH-01 · BATCH-02 · QR-01 · QR-02 |
| MEDIA | 01 … 04 · 04, 05 · 06, 08 · 05, 09 | MEDIA-02 · MEDIA-03 · MEDIA-04 · MEDIA-01, MEDIA-05 |
| RFQ | 01, 02, 04, 08 · 05 … 07 · 09, 12 · 11, 21 · 13, 14 · 15 … 20, 25 · 10, 22 … 24 · 03 | RFQ-03 · RFQ-04 · RFQ-05 · RFQ-02, RFQ-09 · RFQ-01, RFQ-07 · RFQ-08 · RFQ-10 · RFQ-11 |
| BID | 01 … 03, 06 … 08 · 09, 10 · 04, 05 · 12 · 13 | BID-01, BID-02 · BID-06 · BID-03 · BID-04 · RFQ-07 |

Tổng: 112/112 FR còn hiệu lực có task. Không task nào làm FR đã hủy.

---

## 10. Giao task cho AI

### 10.1. Chọn công cụ

- **Nên dùng AI đọc được repo** (Claude Code, Cursor, Copilot agent…). Claude Code tự nạp `CLAUDE.md`, và `CLAUDE.md` dẫn tới `context.md`, nên chỉ cần dán prompt ở §10.2.
- **Chatbot trên web** (ChatGPT, Claude.ai…) không đọc được repo. Phải tự dán đủ: `CLAUDE.md`, `context.md` §5, dòng task ở §6.2 / §7 và dòng tương ứng ở §6.5, toàn văn các FR, đoạn operation trong `openapi.yaml`, các model trong `schema.prisma`, `modules/_template` và `index.ts` của module mình. Thiếu phần nào thì AI tự bịa phần đó.

### 10.2. Prompt mẫu

Thay `TASK-RFQ-03`, FR và operation bằng của task mình.

```text
Làm TASK-RFQ-03 trong docs/06-tasks.md.

Đọc theo thứ tự, chỉ đọc phần liên quan:
1. context.md: §5 (quy ước) và §6 (chỉ mục dòng của tài liệu).
2. docs/06-tasks.md: dòng TASK-RFQ-03 ở §6.2 và ở §6.5 (phần khung đã có, không viết lại).
3. Các FR ghi trong task, trong docs/03-SRS.md (grep "^#### FR-RFQ-01"). Đọc cả các ST, BRULE, ERR mà FR nhắc tới.
4. Các operation ghi trong task, trong docs/contracts/openapi.yaml (grep "operationId: createQuoteRequest").
5. Các model liên quan trong apps/api/prisma/schema.prisma.
6. Mẫu 4 lớp ở apps/api/src/modules/_template; hàm của module khác chỉ gọi qua modules/<mod>/index.ts.

Không được sửa: openapi.yaml, schema.prisma, prisma/migrations, *.gen.ts, <mod>.errors.ts,
index.ts của module người khác, tài liệu trong docs/ (trừ khi task yêu cầu).
Nếu thấy hợp đồng sai hoặc thiếu: dừng lại, báo cho tôi, không tự sửa.

Làm xong:
- Chạy npm run lint, npm run typecheck, npm test; tất cả phải qua.
- Đối chiếu Definition of Done ở docs/06-tasks.md §4.3.
- Commit trên nhánh feat/rfq-TASK-RFQ-03, message dạng: feat(rfq): ... [TASK-RFQ-03, FR-RFQ-01].
- Báo lại: file đã sửa, AC nào đã có test, AC nào chưa và vì sao.
```

### 10.3. Lưu ý

- **Mỗi task một phiên AI.** Task lớn (SHOW-01, BID-01, RFQ-07, RFQ-08) thì chia theo operation, mỗi phiên vài operation.
- AI không được đổi chữ ký hàm trong `index.ts`, kể cả của module mình, vì người khác đang gọi. Muốn đổi thì báo người dùng hàm đó trước.
- Người review đọc test trước, so với AC của FR, rồi mới đọc code.
- Nhật ký `context.md` §8: thêm dòng mới ngay dưới tiêu đề bảng. Nếu bị conflict khi rebase thì giữ cả hai dòng.
