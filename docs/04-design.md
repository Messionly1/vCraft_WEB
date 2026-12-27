# Thiết kế kỹ thuật (Technical Design)

**Dự án vCraft – "Triển lãm số" làng quạt Chàng Sơn**

---

## 1. Document control

| Mục | Nội dung |
|---|---|
| Tên tài liệu | Technical Design – vCraft |
| Mã tài liệu | `docs/04-design.md` |
| Phiên bản | 1.12 |
| Ngày phát hành | 23/12/2026 |
| Trạng thái | **Approved v1.3** (đủ 3 chữ ký 19–20/11/2026, cùng đóng băng hợp đồng 21/11/2026). Các bản 1.4 … 1.11 là thay đổi sau đóng băng, mỗi bản đã được duyệt qua PR theo §13; thay đổi hợp đồng ghi ở §13.1 |
| Đơn vị soạn | Nhóm 7 (INT3306, Fall 2026) |
| Tài liệu nguồn (bước liền trước) | `docs/03-SRS.md` v1.3 (Approved v1.2, bản 1.3 đồng bộ §6.1 với hợp đồng) |
| Hợp đồng đi kèm | `docs/contracts/openapi.yaml` v1.5.0 (102 operation) · `apps/api/prisma/schema.prisma` (26 model) |
| Tài liệu kế tiếp | `docs/05-ui-spec.md`, `docs/06-tasks.md` |

**Bảng duyệt** (mỗi người tự điền khi đã đọc và đồng ý; đủ 3 dòng thì đổi Trạng thái sang Approved)

| Thành viên | Vai trò | Phiên bản duyệt | Ngày | Ghi chú |
|---|---|---|---|---|
| Nguyễn Đình Thắng | Tech lead | 1.3 (hợp đồng 1.3.0) | 19/11/2026 | Đã rà phần AUTH, ADM, NEWS, MAP, NTF, SYS; thêm `FR-NTF-01` vào `x-fr` của 7 operation phát thông báo |
| Phạm Vinh Trí | Dev | 1.3 (hợp đồng 1.3.0) | 20/11/2026 | Đồng ý sau khi thêm `media.claim` / `release` và `BatchTrace.showroom`; đã xác nhận bản 1.3 không đổi phần SHOW, PROD, BATCH, QR, MEDIA |
| Bùi Công Huy | Dev | 1.3 (hợp đồng 1.3.0) | 19/11/2026 | Đã rà phần RFQ, BID, state machine và các sửa đổi sau review PR #1 |

**Lịch sử thay đổi**

| Phiên bản | Ngày | Người sửa | Nội dung |
|---|---|---|---|
| 1.0 | 16/11/2026 | Nhóm 7 | Bản đầu tiên: kiến trúc, 15 ADR, hợp đồng API và lược đồ dữ liệu |
| 1.1 | 16/11/2026 | Nhóm 7 | Đồng bộ với SRS v1.2: bỏ 8 operation (`requestPasswordReset`, `confirmPasswordReset`, `getAdminStats`, `listCategoriesAdmin`, `createCategory`, `updateCategory`, `deleteCategory`, `addBatchCorrection`), model `BatchCorrection`, enum `NewsVisibility`, `Message.readAt`, `unreadMessageCount`, rate-limit tải tệp và đặt lại mật khẩu, biến thể cache "artisan" của tin tức. Cập nhật §15 theo MoSCoW mới; đóng OI-DES-05. Thêm §17 đáp ứng tiêu chí chấm điểm (NFR-18 … NFR-20) · **19/11/2026 (sửa lời, không đổi version):** sửa lỗi hình thức R1 … R10 theo `06-tasks.md` §2, không đổi nghiệp vụ hay ID; thêm bảng duyệt; ảnh tin tức kín theo trạng thái Nháp / Đã đăng (§7.5, ADR-05) |
| 1.2 | 19/11/2026 | Nhóm 7 | Theo review PR #1 (Trí): thêm `media.claim` / `media.release` cho 3 cột ảnh gắn bằng khóa ngoại (`Showroom.coverImageId`, `ShowroomArtisan.portraitImageId`, `Certificate.imageId`) và cho `cleanupMedia` bỏ qua ảnh còn được 3 cột này tham chiếu (§3.3, §7.2); `BatchTrace.showroom` thêm `id`, `latitude`, `longitude` cho khối "Lối đi tiếp" của FR-QR-03 (§8, hợp đồng 1.2.0) |
| 1.3 | 19/11/2026 | Nhóm 7 | Theo review PR #1 và PR #2 (Huy): (1) C8 (§4.3) ghi rõ ngoại lệ xóa nháp làm xóa dòng lịch sử ST-01 (khớp FR-RFQ-21, NFR-15.3 của SRS); (2) hợp đồng 1.3.0 tách `QuoteRequestInput` thành `QuoteRequestCreateInput` / `QuoteRequestUpdateInput`; (3) §5.1, §6: `withRequestLock` có tùy chọn `{ skipLocked: true }` cho job hết hạn; (4) đóng OI-DES-01, ADR-15 được nhóm xác nhận · **20/11/2026 (bổ sung giao diện module, không đổi `openapi.yaml` / schema):** §3.3 thêm `media.prepareProfileImages` theo đề nghị ở PR #13 (ADM đăng ký Artisan kèm ảnh khi chưa đăng nhập) |
| 1.4 | 21/11/2026 | Trí | Hợp đồng 1.4.0 (cộng thêm, sau đóng băng, theo §13): thêm `MyShowroom.collectionProductIds` để màn hình Tùy biến (FR-SHOW-10) đọc được thứ tự bộ sưu tập đã lưu. Ghi ở §13.1 |
| 1.6 | 22/11/2026 | Thắng | §9.1, §9.2, ADR-10: TTL Redis của cache công khai (`cache:*`) 60 → **30 giây**. Lý do: trình duyệt / proxy được giữ thêm `max-age=30` (§9.2 quy tắc 6), nên tổng độ trễ cũ là 90 giây, vượt NFR-01.4 và R5 (≤ 60 giây). `cache:categories`, `cache:stages` 300 → 30 giây cho khớp code. `auth:user:*` giữ 60 giây (không phải cache công khai). Không đổi hợp đồng |
| 1.5 | 21/11/2026 | Trí | Theo review PR #18 (Thắng): §5.1 bổ sung `Showroom`, `Product`, `MediaAsset` vào thứ tự lấy khóa cố định, khớp với code đã có của SHOW, PROD, BATCH, MEDIA, ADM. Chỉ ghi lại cách đang làm, không đổi hợp đồng hay code |
| 1.7 | 24/11/2026 | Trí | §12.1: seed tách 2 chế độ. `npm run seed` (demo) chỉ hiện các xưởng thật của làng (dữ liệu và ảnh ở `prisma/seed/assets/workshops/`, hiện có Quạt Chàng Sơn – Cô Tuấn và Xưởng Quạt Từ Tâm), tên sản phẩm khớp với ảnh. `npm run seed -- --perf` giữ nguyên số lượng của bảng §12.1 để đo NFR-01.1. Ảnh demo là ảnh thật của làng (nguồn ở `prisma/seed/assets/CREDITS.md`). Đóng OI-DES-06: `VILLAGE_CENTER_*` = 21.0346, 105.6054 (Đình Chàng Sơn). Không đổi hợp đồng |
| 1.8 | 29/11/2026 | Huy | §12: ghi rõ ngoại lệ reseed `StatusHistory` chỉ cho fixture RFQ-12 ở database demo/test; AuditLog và trigger bất biến được giữ. Không đổi hợp đồng |
| 1.9 | 03/12/2026 | Huy | §12.1: làm rõ profile perf gồm số lượng trong bảng cộng các xưởng thật; không đổi hợp đồng |
| 1.10 | 10/12/2026 | Trí | Thêm ADR-16 (three.js cho khối "Cấu tạo chiếc quạt" ở trang chủ, và bản 3D tùy chọn trên máy tính ở SCR-06; PR #133). Thư viện lớn ngoài stack đã chốt nên cần cả nhóm duyệt: Thắng và Huy đã duyệt trong review PR #133. Không đổi hợp đồng |
| 1.11 | 10/12/2026 | Huy | Bổ sung hợp đồng 1.5.0: `cancelQuoteRequest` khai báo `ERR-RFQ-06` cho trạng thái ngoài Sent / Bidding; làm rõ lỗi sai trạng thái ở ST-04 / ST-05 và ma trận FR-RFQ-09 (§5.2, §15.3, §13.1) · **23/12/2026 (không đổi version):** đổi Trạng thái sang Approved vì bảng duyệt đã đủ 3 chữ ký |
| 1.12 | 23/12/2026 | Trí | §13.1 thêm mục 13.1.1 "Lệch đã biết, chưa sửa": 2 chỗ mô tả hợp đồng không khớp code (`unlinkAllotmentBatch` thiếu `ERR-RFQ-19`; mô tả `listRequestBids` ghi ERR-RFQ-15 cho người không phải Buyer chủ, trong khi `x-roles: [BUYER]` cho ERR-AUTH-03). Hợp đồng đóng băng nên chỉ ghi nhận. Không đổi hợp đồng hay code |

**Quy ước ID của tài liệu này:** `ADR-xx` (quyết định kiến trúc), `OI-DES-xx` (vấn đề mở). Các ID `FR`, `ERR`, `ST`, `NTF`, `SCR`, `AS-SRS`, `NFR` là của SRS; `BRULE`, `BR` là của BRD. Tên field, tên bảng, đường dẫn API trong tài liệu này viết đúng như trong hai file hợp đồng.

---

## 2. Kiến trúc tổng thể

Một ứng dụng nguyên khối chia module (modular monolith, ADR-01): một SPA React, một tiến trình API Express, PostgreSQL, Redis và một thư mục lưu ảnh dùng chung.

```mermaid
flowchart LR
    B["Trình duyệt<br/>React SPA"]
    OSM["OpenStreetMap<br/>(nền bản đồ)"]
    subgraph DC["Docker Compose"]
        W["web<br/>nginx: SPA tĩnh + reverse proxy"]
        A["api<br/>Node 20, Express, Prisma<br/>+ job định kỳ"]
        D[("db<br/>PostgreSQL 16")]
        R[("redis<br/>Redis 7")]
        U[/"volume uploads<br/>public · private · original"/]
    end
    B -- "HTTP(S)" --> W
    W -- "/api/v1/*" --> A
    W -- "/media/* (chỉ đọc, thư mục public)" --> U
    A -- "Prisma, transaction, FOR UPDATE" --> D
    A -- "phiên, cache, rate-limit, khóa job" --> R
    A -- "ghi 3 bản WebP, đọc tệp kín" --> U
    B -. "tải ô bản đồ" .-> OSM
```

**Service trong `docker-compose.yml`**

| Service | Image | Cổng | Volume | Vai trò |
|---|---|---|---|---|
| `web` | `nginx:alpine` + bản build của `apps/web` | 80 (public) | `uploads` (chỉ đọc) | Phục vụ SPA; proxy `/api/v1` sang `api`; phục vụ tĩnh `/media/` từ `uploads/public` kèm cache header |
| `api` | `node:20-alpine` + `apps/api` | 3000 (nội bộ) | `uploads` (đọc ghi) | REST API, xử lý ảnh, job định kỳ (hết hạn yêu cầu, dọn ảnh mồ côi, dọn phiên) |
| `db` | `postgres:16-alpine` | 5432 (nội bộ) | `pgdata` | Dữ liệu nghiệp vụ |
| `redis` | `redis:7-alpine` | 6379 (nội bộ) | – | Phiên, cache trang công khai, rate-limit, khóa job |

Khi phát triển: `web` chạy Vite dev server (proxy `/api/v1` và `/media` sang `api`), `api` tự phục vụ `/media` bằng `express.static`. Bản demo chỉ chạy **một** bản `api`; thiết kế khóa bằng PostgreSQL và Redis vẫn đúng nếu chạy nhiều bản.

**Biến môi trường chính** (kiểm tra bằng Zod khi khởi động): `DATABASE_URL`, `REDIS_URL`, `PUBLIC_BASE_URL` (địa chỉ gốc công khai, dùng sinh URL trong QR), `JWT_ACCESS_SECRET`, `UPLOAD_DIR`, `VILLAGE_CENTER_LAT`, `VILLAGE_CENTER_LNG`, `VILLAGE_RADIUS_KM=5`, `MAP_TILE_URL`, `COOKIE_SECURE`, `EMAIL_ENABLED=false`, `TRUST_PROXY` (số proxy tin cậy: 0 khi dev, 1 sau nginx; tránh lách rate-limit bằng `X-Forwarded-For`).

---

## 3. Cấu trúc thư mục

Nguyên tắc: **mỗi module là một thư mục, mỗi thư mục có đúng một người phụ trách** (bảng module ở `CLAUDE.md`). Module chỉ gọi module khác qua `index.ts` của module đó (mục 3.3). File dùng chung do Thắng dựng trong tuần 1; sau đó muốn sửa phải báo nhóm.

### 3.1. `apps/api`

```
apps/api/
  prisma/
    schema.prisma            # HỢP ĐỒNG, đóng băng sau 21/11
    migrations/
    seed/                    # index.ts gọi seed của từng module: auth.seed.ts, show.seed.ts, rfq.seed.ts ...
  src/
    server.ts                # khởi động HTTP + scheduler
    app.ts                   # gắn middleware chung và router của từng module (Thắng)
    config/env.ts            # đọc và kiểm tra biến môi trường
    shared/                  # (Thắng) không chứa nghiệp vụ
      db/prisma.ts           # PrismaClient
      db/tx.ts               # withTx(), lockRow(), withRequestLock() – mục 5.1
      redis/client.ts  cache.ts  rateLimit.ts
      http/errors.ts         # AppError(code, details) + bảng ERR → HTTP (mục 10.2)
      http/errorHandler.ts  validate.ts (Zod)  pagination.ts  asyncHandler.ts
      auth/authenticate.ts  optionalAuth.ts  requireRole.ts  requireApprovedArtisan.ts
      time/vn.ts             # "hôm nay" theo Asia/Ho_Chi_Minh, đổi ngày lịch ↔ thời điểm
    modules/
      auth/  adm/  news/  map/  ntf/  home/          # Thắng
      show/  prod/  batch/  qr/  media/              # Trí
      rfq/   bid/                                    # Huy
    jobs/
      scheduler.ts           # setInterval + khóa Redis (Thắng)
      expireQuoteRequests.ts # Huy
      cleanupMedia.ts        # Trí
      cleanupSessions.ts     # Thắng
  test/                      # helper tích hợp: tạo DB test, factory, đăng nhập theo vai trò
```

Mỗi thư mục `modules/<mod>/` có cùng bộ file, theo đúng các lớp **route → controller → service → repository**:

| File | Lớp | Trách nhiệm | Không được làm |
|---|---|---|---|
| `<mod>.routes.ts` | Route | Khai báo đường dẫn, gắn `authenticate`, `requireRole`, `validate(schema)`; tên handler trùng `operationId` | Viết nghiệp vụ |
| `<mod>.controller.ts` | Controller | Đọc `req`, gọi service, chọn mã HTTP, trả DTO | Gọi Prisma |
| `<mod>.service.ts` | Service | Luật nghiệp vụ, kiểm tra quyền sở hữu, mở transaction, khóa bản ghi, gọi module khác, phát thông báo / audit | Đọc `req`, `res` |
| `<mod>.repository.ts` | Repository | Mọi truy vấn Prisma / SQL thô của module; nhận `tx` làm tham số | Kiểm tra quyền |
| `<mod>.schemas.ts` | – | Zod schema cho body / query, khớp `openapi.yaml` | – |
| `<mod>.mapper.ts` | – | Chuyển entity → DTO; **nơi duy nhất quyết định trường nào có mặt trong phản hồi** | – |
| `<mod>.errors.ts` | – | Thông điệp tiếng Việt của các `ERR-<MOD>-xx` | – |
| `index.ts` | – | API công khai của module cho module khác | – |
| `__tests__/` | – | Unit test của service, integration test của route | – |

### 3.2. `apps/web`

```
apps/web/src/
  main.tsx  App.tsx
  router.tsx                 # gộp mảng route của từng feature (Thắng)
  shared/                    # (Thắng dựng khung; thành phần UI dùng chung theo FR-MEDIA-09)
    api/client.ts            # fetch + Bearer + tự refresh khi 401 (ERR-AUTH-01 / 02)
    api/types.gen.ts         # sinh từ openapi.yaml (ADR-12), không sửa tay
    auth/AuthProvider.tsx  RequireRole.tsx
    ui/                      # Button, Card, StatusBadge, ImageFrame (lazy-load, giữ tỉ lệ), ProtectedImage,
                             # Pagination, FormField, ErrorBanner, ImageUploader
    lib/                     # format VND, ngày giờ Việt Nam, openingHours.ts (FR-MAP-03)
    layout/                  # thanh điều hướng, chuông thông báo
  features/
    auth/  adm/  news/  map/  ntf/  home/            # Thắng
    show/  prod/  batch/  qr/  media/                # Trí
    rfq/   bid/                                      # Huy
```

Mỗi `features/<mod>/` gồm `routes.tsx` (xuất mảng route, tải lười), `pages/`, `components/`, `api.ts` (hàm gọi API, tên trùng `operationId`). Không dùng thư viện quản lý state toàn cục: `AuthProvider` + state cục bộ là đủ.

### 3.3. Giao diện giữa các module (phần của hợp đồng nội bộ)

Các hàm dưới đây là điểm chạm duy nhất giữa module của ba người. Chữ ký được chốt cùng hợp đồng; tuần 1 mỗi người viết bản giả (stub) cho hàm mình cung cấp để người khác không bị chặn.

| Module cung cấp | Hàm trong `index.ts` | Người dùng | Ghi chú |
|---|---|---|---|
| `ntf` (Thắng) | `notify(tx, {recipientId, type, summary, targetType, targetId, quoteRequestId?})`, `notifyMany(tx, items[])` | adm, rfq, bid | Chèn `Notification` trong transaction của người gọi; tự bỏ người thực hiện thao tác; gộp theo AS-SRS-10 do người gọi quyết định |
| `adm` (Thắng) | `audit(tx, {actorId, action, targetType, targetId, targetLabel, reason?})` | news, prod, rfq, auth | Chèn `AuditLog` trong cùng transaction (NFR-15.2) |
| `auth` (Thắng) | `revokeSessions(userId, exceptSessionId?)`, `invalidateUserSnapshot(userId)`, `hashPassword(password)`, `startSession(tx, userId, client)` → `{finish()}` | adm | `revokeSessions`, `invalidateUserSnapshot`: gọi sau khi transaction commit. `hashPassword` gọi trước transaction. `startSession` tạo dòng `Session` trong transaction tạo tài khoản của module khác (`registerArtisan`); `finish()` gọi **sau** commit để ghi `auth:session:{sid}` và trả `{cookie, body: AuthSession}` |
| `media` (Trí) | `attach(tx, ownerType, ownerId, items[], {context, uploaderId, max})`, `detachAll(tx, ownerType, ownerId)`, `claim(tx, mediaId, {context, uploaderId})`, `release(tx, mediaId)`, `listFor(ownerType, ownerIds[])`, `toImageRef(asset)`, `registerAccessResolver(ownerType, fn)`, `prepareProfileImages({workshopImages, certificateImages})` → `{attach(tx, uploaderId, ownerId), discard()}` | mọi module có ảnh; `claim` / `release`: show; `prepareProfileImages`: adm | `attach` kiểm tra ERR-MEDIA-10 / 07; resolver quyết định quyền xem tệp kín (mục 7.5). `claim` dùng cho ảnh gắn bằng khóa ngoại thay vì `MediaAttachment` (ảnh bìa, chân dung nghệ nhân, ảnh chứng nhận): kiểm tra ERR-MEDIA-10, đặt `attachedAt = now`. Khi thay hoặc xóa ảnh đó, service gọi `release` với ảnh cũ: đặt lại `attachedAt = NULL` nếu ảnh không còn được tham chiếu ở đâu. `prepareProfileImages` cho ảnh hồ sơ gửi cùng form đăng ký Artisan khi **chưa đăng nhập** (FR-ADM-01, AS-SRS-20): kiểm tra + xử lý cả lô **trước** transaction (một tệp không đạt → dọn cả lô, ném lỗi của tệp đó; > 5 ảnh mỗi nhóm → ERR-MEDIA-07); `attach` ghi `MediaAsset` (PROFILE, kín) và `MediaAttachment` `PROFILE_WORKSHOP` / `PROFILE_CERTIFICATE` trong transaction đăng ký; transaction lỗi thì gọi `discard()` |
| `show` (Trí) | `createDraftShowroom(tx, userId, {name, contactPhone, address})`, `getShowroomRefs(userIds[])`, `findMatchingArtisanIds(tx, {categoryId, stageIds, referenceProductId})`, `isMatch(artisanId, request)` | adm, rfq, bid, home | Ghép hộ theo FR-RFQ-05 |
| `prod` (Trí) | `getPublicProductRef(productId)`, `listLatestPublic(n)` | rfq, home | ERR-RFQ-23 khi không còn công khai |
| `batch` (Trí) | `lockOwnedBatch(tx, batchId, showroomId)`, `getBatchRefs(batchIds[])` | rfq | Dùng khi gắn lô vào phần việc |
| `bid` (Huy) | `withdrawAllForLockedArtisan(tx, artisanId)` | adm | FR-BID-12, chạy trong transaction của `lockUser` |
| `rfq` (Huy) | `listOpenSummaries(n)`, `countByStatus()` | home, adm | Dạng rút gọn BRULE-57 |

---

## 4. Xác thực và phân quyền

### 4.1. Phiên đăng nhập (ADR-02)

| Thành phần | Thiết kế |
|---|---|
| Access token | JWT ký HS256, sống **15 phút**. Claim: `sub` (userId), `sid` (sessionId), `role`. Web giữ **trong bộ nhớ**, gửi qua header `Authorization: Bearer`. Không lưu `localStorage` (NFR-06.5) |
| Refresh token | Chuỗi ngẫu nhiên 256 bit, **không phải JWT**. DB chỉ lưu SHA-256 (`Session.tokenHash`). Gửi qua cookie `vc_rt`: `HttpOnly; Secure; SameSite=Strict; Path=/api/v1/auth` |
| Hết hạn trượt 7 ngày | Mỗi lần `refreshSession`: đổi token mới (xoay vòng), đặt `Session.expiresAt = now + 7 ngày`, cập nhật `lastUsedAt`. Web đang hoạt động sẽ refresh ít nhất 15 phút một lần, nên "7 ngày không hoạt động" được đo với sai số ≤ 15 phút (OI-DES-02). Quá hạn → ERR-AUTH-02 |
| Tải lại trang | Web gọi `refreshSession` khi khởi động để lấy access token mới từ cookie |
| Mật khẩu | bcrypt cost 10, muối riêng từng tài khoản (NFR-06.1). Mật khẩu ban đầu do Admin tạo: sinh 12 ký tự, chỉ trả một lần trong phản hồi `createArtisanByAdmin` |

**Thu hồi phiên.** Middleware `authenticate` không chỉ tin chữ ký JWT; mỗi request kiểm tra hai khóa Redis (DB là nguồn dự phòng khi Redis trống):

| Bước | Kiểm tra | Lỗi |
|---|---|---|
| 1 | Chữ ký và hạn của JWT | ERR-AUTH-01 |
| 2 | `auth:session:{sid}` còn tồn tại (đặt khi đăng nhập / refresh, TTL 7 ngày) | ERR-AUTH-01 |
| 3 | `auth:user:{userId}` (ảnh chụp `{role, status, lockReason, profileStatus, mustChangePassword, showroomId}`, TTL 60 giây, nạp lại từ DB khi hết) có `status = ACTIVE` | ERR-AUTH-08 |
| 4 | `mustChangePassword = false`, trừ `changePassword`, `logout`, `getMe` | ERR-AUTH-10 |

| Sự kiện | Hành động thu hồi | Hiệu lực |
|---|---|---|
| Đăng xuất | Xóa dòng `Session`, xóa `auth:session:{sid}`, xóa cookie | Ngay |
| Khóa tài khoản (FR-ADM-09) | Xóa mọi `Session` của tài khoản trong transaction; sau commit xóa mọi `auth:session:*` của tài khoản và `auth:user:{userId}` | Ngay (yêu cầu ≤ 1 phút) |
| Đổi mật khẩu (FR-AUTH-08) | Như trên, trừ phiên hiện tại | Ngay |
| Duyệt / từ chối / nộp lại hồ sơ, mở khóa | Xóa `auth:user:{userId}` để quyền mới có hiệu lực | Ngay (tệ nhất 60 giây) |

### 4.2. Chuỗi middleware và phân quyền

```
rateLimit → authenticate | optionalAuth → requireRole(...) → requireApprovedArtisan → validate(Zod) → controller → service (sở hữu + trạng thái)
```

| Tầng | Kiểm tra | Tương ứng "Kiểm tra chung" SRS §4.0 |
|---|---|---|
| `authenticate` | Phiên, tài khoản khóa, cờ đổi mật khẩu (mục 4.1) | Bước 1–3 |
| `requireRole(BUYER \| ARTISAN \| ADMIN)` | Vai trò đúng `x-roles` của operation. Admin gọi operation của Buyer / Artisan → ERR-AUTH-03 (FR-AUTH-10) | Bước 4 |
| `requireApprovedArtisan` | Artisan phải có `profileStatus = APPROVED`. Artisan Chờ duyệt / Từ chối chỉ qua được các route gắn nhãn `ARTISAN_UNAPPROVED` | Bước 4 |
| Service: `assertVisible` | Đối tượng kín mà người gọi không được biết tới → mã "không tìm thấy" của module (ERR-RFQ-15, ERR-BID-10, ERR-BATCH-09 …), **không** dùng 403 | Bước 5 |
| Service: `assertOwner` | Thấy được nhưng không sở hữu → ERR-AUTH-03 hoặc mã riêng (ERR-RFQ-17) | Bước 6 |
| `validate` | Zod trả **tất cả** trường lỗi trong `details.fields` | Bước 7 |

**Quyền sở hữu** được suy từ phía máy chủ, không nhận từ client: `Showroom.ownerId`, `Product.showroomId`, `Batch.showroomId`, `QuoteRequest.buyerId`, `Bid.artisanId`, `Allotment.artisanId`, `Notification.recipientId`, `MediaAsset.uploaderId`. Route của chủ sở hữu dùng tiền tố `/me/...` nên không nhận id của người khác trên URL.

**Lớp người xem của yêu cầu báo giá.** `rfq.service.resolveViewerClass(user, request)` trả đúng một giá trị V1 … V8 (SRS mục 6.2), xét từ trên xuống. `rfq.mapper` có một hàm dựng DTO cho từng nhóm dữ liệu D1 … D14 và chỉ gọi hàm tương ứng với lớp đó, nên trường ngoài quyền **không tồn tại** trong đối tượng trả về (R1). Không có đường nào trả entity thô ra ngoài controller.

### 4.3. Nguyên tắc công bằng của Admin được thực thi ở tầng nào

| Kiểm soát (SRS mục 6.3) | Tầng thực thi | Cách làm |
|---|---|---|
| C1, C2, C3, C9 Admin không báo giá, không sở hữu showroom / sản phẩm / lô, không chốt, không phân bổ | **Route** | Mọi route ghi của SHOW, PROD, BATCH, BID và route chốt chỉ khai `requireRole(ARTISAN)` hoặc `requireRole(BUYER)`. Trong `openapi.yaml`, ADMIN chỉ có đúng **một** operation ghi ở tag RFQ / BID: `adminCancelQuoteRequest`. Không tồn tại route sửa `Allotment` cho Admin |
| C3 Chỉ chốt mới sinh phần việc | **Service + repository** | `Allotment` chỉ được tạo trong `rfq.service.acceptBids`; repository không xuất hàm tạo phần việc nào khác |
| C4 Một người không vừa là Admin vừa là Artisan | **Service + DB** | Đăng ký, nộp lại, Admin tạo hộ đều so `nationalId` với `User.adminNationalId` (ERR-ADM-04); cột này `@unique` |
| C5, C6 Admin chỉ thấy số báo giá khi yêu cầu còn mở | **Service + mapper** | Lớp V5 không có hàm dựng D7 … D12; `adminGetClosedRequestBids` và `adminListBidMessages` kiểm tra trạng thái trước khi đọc dữ liệu (ERR-RFQ-24) |
| C7 Mọi thao tác của Admin trên sàn có dấu vết | **Service, cùng transaction** | `adm.audit(tx, …)` nằm trong transaction của thao tác; với thao tác xem dữ liệu kín, chèn audit log **trước** rồi mới truy vấn dữ liệu, cùng một transaction: không ghi được log thì không có phản hồi |
| C8 Audit log và lịch sử không sửa, không xóa | **Route + repository + DB** | Không có route, không có hàm repository `update` / `delete` cho `AuditLog`, `StatusHistory`. Migration thêm trigger chặn `UPDATE` / `DELETE` trên hai bảng (lệnh đặt lại toàn bộ dữ liệu demo tắt trigger có chủ đích, NFR-15.5). Ngoại lệ duy nhất (NFR-15.3): xóa nháp xóa dòng ST-01 theo `onDelete: Cascade`; trigger chỉ cho xóa khi dòng `QuoteRequest` cha đã bị xóa. Trigger cũng cho đổi `actorId` thành NULL theo `onDelete: SetNull` |
| C10 Không thiên vị hộ | **Repository** | Thứ tự cố định trong truy vấn: danh bạ theo tên; bảng báo giá theo `firstSubmittedAt`; sàn chỉ ưu tiên theo tiêu chí ghép; "Hộ tiêu biểu" sắp theo `md5(id ‖ ngày hiện tại)` |
| C11 Bản ghi đã khóa bất biến | **Service + DB** | Mọi thao tác ghi kiểm tra trạng thái sau khi đã khóa dòng (mục 5); `BidVersion` không có hàm cập nhật; khóa ngoại `Restrict` chặn xóa |
| Kiểm chứng | **Test** | Bộ kiểm thử phân quyền chạy đủ ma trận P01 … P36 × 5 lớp và 14 × 8 ô của mục 6.2 trên nội dung phản hồi (mục 12.3) |

---

## 5. Đồng thời và khóa bản ghi

### 5.1. Cơ chế chung (ADR-03)

| Cơ chế | Dùng cho | Cách làm |
|---|---|---|
| **Khóa bi quan theo yêu cầu** | Mọi thao tác ghi của RFQ, BID và phần việc (Q1 của FR-RFQ-14) | Dòng `QuoteRequest` là "mutex" của cả cụm yêu cầu – báo giá – phần việc. `withRequestLock(requestId, fn, opts?)` mở transaction `READ COMMITTED`, chạy `SELECT … FROM "QuoteRequest" WHERE id = $1 FOR UPDATE`, rồi mới đọc và kiểm tra điều kiện (Q2). Tùy chọn `{ skipLocked: true }` (chỉ job hết hạn dùng, mục 6) thêm `SKIP LOCKED`: dòng đang bị khóa thì trả `{ found: false }` ngay, không chờ. `withTx(fn, { conflictCode? })` đổi lock timeout ngoài luồng RFQ/BID thành `ERR-SYS-04` theo mặc định; `withRequestLock` tự đổi sang mã domain và trả trạng thái hiện tại |
| **Khóa bi quan theo dòng** | Lô (L2 … L5), hồ sơ Artisan (A3 … A5), tài khoản (A6, A7), showroom khi công khai | `SELECT … FOR UPDATE` trên đúng dòng đó trong transaction |
| **Optimistic `version`** | Form sửa nội dung không thuộc luồng báo giá: `Showroom`, `Product`, `News`, `Batch` (thông tin lô), và `QuoteRequest` khi Buyer sửa | Client gửi lại `version` đã đọc; `UPDATE … WHERE id = $1 AND version = $2` rồi `version + 1`. 0 dòng → ERR-SYS-04 (riêng yêu cầu báo giá → ERR-RFQ-13) |
| **Ràng buộc duy nhất** | Chống lặp và chống trùng khi tạo đồng thời | `User.email`, `ArtisanProfile.activeNationalId`, `Bid(quoteRequestId, artisanId)`, `BidVersion(bidId, versionNo)`, `Allotment.bidId`, `Batch.code`, `Showroom.slug`, khóa chính kép `AllotmentBatch`. Lỗi `P2002` được đổi sang mã ERR tương ứng |
| **Khóa ngoại `Restrict`** | Lưới an toàn cho luật "không xóa được" | Sản phẩm có lô, lô có mốc, lô đã gắn phần việc |

**Thứ tự lấy khóa cố định** (tránh deadlock): `User` → `ArtisanProfile` → `Showroom` → `Product` → `QuoteRequest` (nhiều dòng thì theo `id` tăng dần) → `Bid` (theo `id`) → `Allotment` → `Batch` → `MediaAsset` (khóa ảnh và khóa chủ sở hữu tệp đính kèm của `media.attach` / `claim` / `release` luôn lấy **cuối cùng**). Ví dụ: tạo sản phẩm khóa `Showroom` rồi mới gắn ảnh; tạo lô khóa `Product` (`FOR KEY SHARE`, chỉ chặn xóa) rồi ghi `Batch`; thêm mốc khóa `Batch` rồi gắn ảnh; duyệt hồ sơ khóa `ArtisanProfile` rồi tạo `Showroom` nháp. Mỗi transaction đặt `lock_timeout = 3s`, `statement_timeout = 5s`. Hết thời gian chờ khóa (`55P03`) → ERR-RFQ-13 / ERR-BID-15 / ERR-SYS-04 tùy module. Deadlock (`40P01`, hoặc Prisma `P2034`) được thử lại tối đa 2 lần. Vì toàn bộ callback có thể chạy lại, callback của `withTx` / `withRequestLock` phải idempotent và chỉ tạo side effect qua transaction; Redis, tệp và HTTP chỉ xử lý sau commit.

**Không có khóa idempotency riêng** (Q5): thao tác lặp được chặn tự nhiên vì lần thứ hai chạy sau khi lần đầu commit và thấy trạng thái đã đổi, nên nhận mã lỗi trạng thái. Thông báo, lịch sử, audit log nằm trong cùng transaction nên không bao giờ phát lần hai.

**Hết hạn trong `withRequestLock`.** Ngay sau khi khóa dòng, hàm gọi `applyExpiryIfDue(tx, request)` (mục 6). Nếu yêu cầu vừa được chuyển Expired thì transaction **commit việc hết hạn trước**, không chạy `fn`, rồi mới ném ERR-RFQ-08 / ERR-BID-08. Request đã Expired từ trước được chuyển tiếp cho `fn` để operation trả mã trạng thái riêng. Job dùng `{ skipLocked: true, continueAfterExpiry: true }` để tiếp tục callback trong cùng transaction sau khi vừa expire. Mọi chuyển trạng thái `QuoteRequest`, gồm hết hạn, tăng `version` để vô hiệu form cũ.

### 5.2. Yêu cầu báo giá (ST-01 … ST-11)

"Khóa R" = `withRequestLock` trên dòng `QuoteRequest`. Mọi dòng đều ghi `StatusHistory` trong cùng transaction.

| ST | Operation | Transaction và khóa | Kiểm tra lại sau khi khóa | Xung đột / lặp → mã lỗi |
|---|---|---|---|---|
| ST-01 | `createQuoteRequest` | Một transaction chèn `QuoteRequest` + lịch sử; không cần khóa | – | – |
| (sửa nháp, sửa khi Sent) | `updateQuoteRequest` | Khóa R | `status ∈ {DRAFT, SENT}`; `version` khớp | Đã Bidding (thua ST-03) → ERR-RFQ-05; `version` lệch → ERR-RFQ-13; trạng thái khác → ERR-RFQ-06 |
| (xóa nháp) | `deleteQuoteRequest` | Khóa R, xóa dòng (lịch sử xóa theo `Cascade`), `media.detachAll` | `status = DRAFT` | ERR-RFQ-25 |
| ST-02 | `publishQuoteRequest` | Khóa R; cập nhật `status`, `postedAt`, `bidClosesAt`; chèn NTF-01 cho hộ phù hợp | `status = DRAFT`; BRULE-19 theo ngày hiện tại | Bấm lặp: lần hai thấy SENT → ERR-RFQ-06, không phát lại thông báo |
| ST-03 | (trong `submitBid`) | Cùng transaction và cùng khóa R với ST-12 | `status = SENT` thì chuyển BIDDING | Hai báo giá đầu tiên: người sau thấy BIDDING, chỉ chèn báo giá ⇒ chuyển đúng 1 lần |
| ST-04, ST-05 | `cancelQuoteRequest` | Khóa R; `UPDATE Bid SET status = VOID WHERE status = SUBMITTED` (ST-18); chèn NTF-08 | `status ∈ {SENT, BIDDING}` | Trạng thái khác → ERR-RFQ-06; đã chốt → ERR-RFQ-07; đã hết hạn → ERR-RFQ-08; đã hủy → ERR-RFQ-09 |
| ST-06 | `adminCancelQuoteRequest` | Như ST-05, thêm `cancelledBy = ADMIN`, `adm.audit`, NTF-09 | Như ST-05; lý do ≥ 10 ký tự (ERR-RFQ-14, kiểm tra trước khi khóa) | Như ST-05 |
| ST-07 | job `expireQuoteRequests` hoặc `applyExpiryIfDue` | Khóa R (job dùng `FOR UPDATE SKIP LOCKED`) | `status ∈ {SENT, BIDDING}`, `now ≥ bidClosesAt`, đếm lại `Bid SUBMITTED = 0` | Không đạt thì bỏ qua, không lỗi |
| ST-08 | Như ST-07 | Khóa R; báo giá Submitted → VOID (ST-18); NTF-10 | `status = BIDDING`, `now ≥ bidClosesAt + 7 ngày` | Thua ST-09: thấy ACCEPTED, bỏ qua. Thắng ST-09: thao tác chốt nhận ERR-RFQ-08 |
| ST-09 | `acceptBids` | Khóa R → `SELECT … FROM "Bid" WHERE "quoteRequestId" = R ORDER BY id FOR UPDATE` → cập nhật yêu cầu, báo giá, chèn `Allotment`, lịch sử, NTF-06 / NTF-07. **Một transaction, tất cả hoặc không** | Theo thứ tự: `status = BIDDING` → mọi báo giá chọn đang SUBMITTED → `currentVersion = seenVersion` → tổng `quantity` ≥ số lượng yêu cầu | ERR-RFQ-07 / 08 / 09 theo trạng thái; ERR-RFQ-12; ERR-RFQ-11; ERR-RFQ-10. Lỗi 10 … 13: rollback toàn bộ, `details.bids` trả bảng mới nhất. Bấm lặp: ERR-RFQ-07, chỉ 1 bộ phần việc |
| ST-10 | (trong `startAllotment`) | Cùng transaction và cùng khóa R với ST-20 | `status = ACCEPTED` thì chuyển IN_PRODUCTION | Hai hộ bắt đầu cùng lúc: người sau thấy IN_PRODUCTION ⇒ chuyển đúng 1 lần |
| ST-11 | (trong `confirmAllotmentDelivery`) | Cùng transaction và cùng khóa R với ST-22 | Đếm `Allotment` của R có `status ≠ DELIVERED` = 0 | Chuyển đúng 1 lần |

### 5.3. Báo giá (ST-12 … ST-18)

| ST | Operation | Transaction và khóa | Kiểm tra lại sau khi khóa | Xung đột / lặp → mã lỗi |
|---|---|---|---|---|
| ST-12 | `submitBid` | `SELECT … FROM "User" WHERE id = artisan FOR SHARE` → khóa R → chèn `Bid` + `BidVersion` 1; `bidCount + 1`; ST-03 nếu cần; NTF-02 | Tài khoản còn ACTIVE; `status ∈ {SENT, BIDDING}`; `now < bidClosesAt`; chưa có báo giá | Đã chốt → ERR-BID-07; hủy / hết hạn → ERR-BID-08; quá hạn → ERR-BID-06; đã có báo giá hoặc bấm lặp (`P2002`) → ERR-BID-05 |
| ST-13 | `reviseBid` | Khóa R → khóa dòng `Bid` → chèn `BidVersion` (`currentVersion + 1`), cập nhật `currentVersion`; NTF-03 | Yêu cầu BIDDING; báo giá SUBMITTED; `baseVersion = currentVersion`; có thay đổi | Thua ST-09 → ERR-BID-07; trạng thái báo giá sai → ERR-BID-09; `baseVersion` lệch (2 tab) → ERR-BID-15; không đổi gì → ERR-BID-14 |
| ST-14 | `withdrawBid` | Khóa R → khóa `Bid` → WITHDRAWN; `bidCount − 1`; NTF-04 | Yêu cầu BIDDING; báo giá SUBMITTED | Thua ST-09 → ERR-BID-07; lặp → ERR-BID-09 |
| ST-14 (biến thể) | `lockUser` gọi `bid.withdrawAllForLockedArtisan` | Trong transaction của A6: đã giữ `User FOR UPDATE` → đọc id các yêu cầu có báo giá SUBMITTED của hộ → khóa các R theo `id` tăng dần → đọc lại và cập nhật từng báo giá; lịch sử tác nhân "Hệ thống"; NTF-04 | Báo giá vẫn SUBMITTED sau khi khóa R | Thua ST-09: báo giá đã ACCEPTED, giữ nguyên. Thắng ST-09: thao tác chốt nhận ERR-RFQ-12 |
| ST-15 | `resubmitBid` | `User FOR SHARE` → khóa R → khóa `Bid` → chèn `BidVersion` mới; SUBMITTED; `bidCount + 1`; NTF-03 | Yêu cầu BIDDING; `now < bidClosesAt`; báo giá WITHDRAWN | ERR-BID-07 / 08 / 06 / 09 |
| ST-16, ST-17 | (trong `acceptBids`) | Cùng transaction với ST-09; các dòng `Bid` đã bị khóa | – | Sau commit, mọi thao tác sửa / rút nhận ERR-BID-07 |
| ST-18 | (trong hủy / hết hạn) | Cùng transaction với ST-05, 06, 08 | – | Sau commit: ERR-BID-08 |
| (tin nhắn) | `sendBidMessage` | Transaction thường, **không** khóa R: đọc `Bid`, yêu cầu, phần việc rồi chèn `Message` + NTF-05 | Kênh đang mở (FR-BID-09) | Kênh chỉ đọc → ERR-BID-11. Tin nhắn không đổi trạng thái nên chấp nhận một tin lọt qua trong vài mili giây quanh thời điểm kênh đóng |

`submitBid` và `resubmitBid` lấy `FOR SHARE` trên dòng `User` của hộ để loại trừ với `lockUser` (giữ `FOR UPDATE`): hoặc báo giá được tạo trước rồi bị `lockUser` rút, hoặc `lockUser` xong trước và thao tác gửi thấy tài khoản LOCKED → ERR-AUTH-08. Không có khe hở để tài khoản bị khóa còn báo giá Submitted.

### 5.4. Phần việc (ST-19 … ST-22)

Mọi thao tác: khóa R (lấy `quoteRequestId` từ dòng `Allotment`, trường này bất biến) → khóa dòng `Allotment`.

| ST | Operation | Thêm trong transaction | Kiểm tra lại sau khi khóa | Xung đột / lặp → mã lỗi |
|---|---|---|---|---|
| ST-19 | (trong `acceptBids`) | Chèn `Allotment` với `quantity`, `unitPrice`, `committedDate`, `bidVersionNo` chép từ phiên bản được chốt | `Allotment.bidId` là duy nhất | – |
| ST-20 | `startAllotment` | `startedAt`; ST-10 nếu cần; NTF-11 (gộp NTF-14) | Của chính hộ; `status = AWARDED` | Lặp hoặc sai trạng thái → ERR-RFQ-17 |
| – | `addAllotmentProgress` | Chèn `AllotmentProgress`, cập nhật `progressPercent` | `status = IN_PRODUCTION` | Đã bàn giao → ERR-RFQ-21; chưa bắt đầu → ERR-RFQ-17 |
| – | `linkAllotmentBatch`, `unlinkAllotmentBatch` | `batch.lockOwnedBatch` (khóa dòng `Batch`), chèn / xóa `AllotmentBatch` | `status = IN_PRODUCTION`; lô thuộc hộ | Lô của hộ khác → ERR-RFQ-19; lô không tồn tại (thua L5) → ERR-BATCH-09; đã bàn giao → ERR-RFQ-21; gắn lặp: không tạo dòng mới |
| ST-21 | `handOverAllotment` | `handedOverAt`, `progressPercent = 100`, chèn bản ghi tiến độ 100; NTF-12 | `status = IN_PRODUCTION`; đếm `AllotmentBatch ≥ 1` | ERR-RFQ-17; ERR-RFQ-18 |
| ST-22 | `confirmAllotmentDelivery` | `deliveredAt`; ST-11 nếu cần; NTF-13 (gộp NTF-15) | Yêu cầu của chính Buyer; `status = HANDED_OVER` | Chưa bàn giao → ERR-RFQ-22; lặp (đã DELIVERED) → ERR-RFQ-17 |

### 5.5. Lô, tài khoản Artisan và các ràng buộc khác

| Nhãn | Operation | Transaction và khóa | Xung đột / lặp → mã lỗi |
|---|---|---|---|
| L1 | `createBatch` | Chèn `Batch` với mã ngẫu nhiên; trùng `code` (`P2002`) thì sinh lại, tối đa 5 lần | Sản phẩm vừa bị xóa (khóa ngoại) → ERR-BATCH-11 |
| L2 | `updateBatch`, `addBatchMilestone`, `updateBatchMilestone`, `deleteBatchMilestone` | `SELECT … FROM "Batch" WHERE id FOR UPDATE` → kiểm tra `status = IN_PRODUCTION` → ghi. `updateBatch` thêm kiểm tra `version` | Thua L3 → ERR-BATCH-06; `version` lệch → ERR-SYS-04 |
| L3 | `completeBatch` | Khóa dòng `Batch` → đếm mốc ≥ 1 → `status = COMPLETED`, `completedDate` | Mốc cuối vừa bị xóa → ERR-BATCH-07; lặp → ERR-BATCH-06 |
| L5 | `deleteBatch` | Khóa dòng `Batch` → đếm mốc = 0 và `AllotmentBatch` = 0 → xóa | ERR-BATCH-08. Đua với gắn lô: cả hai khóa dòng `Batch` nên đúng một bên thắng |
| A1, A2 | `registerArtisan`, `createArtisanByAdmin` | Một transaction chèn `User` + `ArtisanProfile` + `ArtisanProfileSubmission` (A2 thêm `Showroom`, audit) | Trùng email → ERR-AUTH-04; trùng `activeNationalId` → ERR-ADM-03 |
| A3, A4 | `approveArtisanProfile`, `rejectArtisanProfile` | `User FOR SHARE` → `ArtisanProfile FOR UPDATE` → cập nhật hồ sơ + lần nộp; A3 tạo `Showroom` DRAFT; A4 đặt `activeNationalId = NULL`; audit; thông báo | Hai Admin cùng xử lý: người sau thấy `status ≠ PENDING` → ERR-ADM-07; tài khoản bị khóa → ERR-ADM-12 |
| A5 | `resubmitArtisanProfile` | `ArtisanProfile FOR UPDATE` → đặt lại `activeNationalId`, `submissionCount + 1`, chèn lần nộp mới | Không ở REJECTED → ERR-ADM-08; CCCD đã bị hồ sơ khác dùng → ERR-ADM-03 |
| A6 | `lockUser` | `User FOR UPDATE` → LOCKED, xóa `Session` → (Artisan) ST-14 biến thể → audit. Sau commit: xóa khóa Redis của phiên và cache công khai của hộ | Đã khóa → ERR-ADM-09; đích là Admin → ERR-ADM-10 |
| A7 | `unlockUser` | `User FOR UPDATE` → ACTIVE, xóa `lockReason` → audit | Không ở LOCKED → ERR-ADM-09 |
| – | `publishShowroom` | `Showroom FOR UPDATE` → kiểm tra 5 mục tối thiểu → sinh `slug`; trùng (`P2002`) thì thêm hậu tố `-2`, `-3` … | Thiếu mục → ERR-SHOW-02 |
| – | `setNewsPin` | `pg_advisory_xact_lock(<hằng số NEWS_PIN>)` → đếm tin đang ghim < 3 → cập nhật | Tin thứ 4 → ERR-NEWS-03, kể cả khi hai Admin ghim cùng lúc |
| – | `registerBuyer` | Chèn `User`; `email` unique | Hai đăng ký cùng email → ERR-AUTH-04 cho người sau |

### 5.6. Sequence diagram: Buyer chốt đúng lúc Artisan sửa báo giá (cặp xung đột số 1)

```mermaid
sequenceDiagram
    autonumber
    participant Bu as Buyer (web)
    participant Ar as Artisan A (web)
    participant API as api
    participant DB as PostgreSQL

    Note over Bu,Ar: Buyer đang xem báo giá A ở phiên bản 1. Yêu cầu R đang Bidding.
    par Hai request tới gần như cùng lúc
        Bu->>API: POST /quote-requests/R/accept (bidId A, seenVersion 1)
    and
        Ar->>API: POST /bids/A/versions (baseVersion 1, đơn giá mới)
    end

    alt T1 (chốt) lấy được khóa dòng R trước
        API->>DB: T1 BEGIN, SELECT QuoteRequest R FOR UPDATE
        API->>DB: T2 BEGIN, SELECT QuoteRequest R FOR UPDATE (phải chờ T1)
        API->>DB: T1 khóa các Bid của R, kiểm tra Submitted, currentVersion = 1, tổng số lượng
        API->>DB: T1 R thành ACCEPTED, A thành ACCEPTED (acceptedVersion 1), tạo Allotment mang giá phiên bản 1, lịch sử, thông báo
        API->>DB: T1 COMMIT
        API-->>Bu: 200 AcceptBidsResult
        DB-->>API: T2 được cấp khóa, đọc lại thấy R = ACCEPTED
        API->>DB: T2 ROLLBACK
        API-->>Ar: 409 ERR-BID-07 (currentStatus ACCEPTED)
    else T2 (sửa giá) lấy được khóa dòng R trước
        API->>DB: T2 BEGIN, SELECT QuoteRequest R FOR UPDATE
        API->>DB: T1 BEGIN, SELECT QuoteRequest R FOR UPDATE (phải chờ T2)
        API->>DB: T2 kiểm tra R = BIDDING, A = SUBMITTED, baseVersion khớp
        API->>DB: T2 thêm BidVersion 2, currentVersion = 2, lịch sử ST-13, NTF-03
        API->>DB: T2 COMMIT
        API-->>Ar: 201 BidDetail (phiên bản 2)
        DB-->>API: T1 được cấp khóa, đọc lại thấy currentVersion = 2, khác seenVersion 1
        API->>DB: T1 ROLLBACK
        API-->>Bu: 409 ERR-RFQ-11 (details.bids chứa bảng báo giá mới nhất)
    end
    Note over Bu,Ar: Cả hai nhánh: đúng một thao tác thành công, không có trạng thái dở dang.
```

---

## 6. Chuyển trạng thái theo thời gian (Expired)

**Quyết định (ADR-04): dùng cả hai cơ chế**, đúng yêu cầu FR-RFQ-11.

| Cơ chế | Cách làm | Bảo đảm |
|---|---|---|
| **Job định kỳ** `expireQuoteRequests` | Chạy trong tiến trình `api` bằng `setInterval` **5 phút** một lần (yêu cầu ≤ 15 phút). Lấy khóa Redis `lock:job:expire-rfq` (`SET NX EX 240`) để chỉ một bản chạy. Truy vấn ứng viên bằng index `(status, bidClosesAt)`: `status IN (SENT, BIDDING) AND bidClosesAt <= now()`. Mỗi ứng viên xử lý trong **transaction riêng** qua `withRequestLock(id, fn, { skipLocked: true, continueAfterExpiry: true })`: dòng đang bị thao tác khác khóa thì bỏ qua, lượt chạy sau xử lý (thao tác kia cũng gọi `applyExpiryIfDue` nên không lỡ hạn) | Yêu cầu không ai mở vẫn hết hạn; Buyer và Artisan nhận NTF-10 trong ≤ 5 phút |
| **Kiểm tra khi truy cập** `applyExpiryIfDue` | Gọi ở đầu mọi `withRequestLock` (gửi / sửa / rút / gửi lại báo giá, chốt, hủy) và trong `getQuoteRequest` (khi thấy ứng viên thì mở transaction ngắn) | Không bao giờ có thao tác thành công trên yêu cầu đã quá hạn dù job chưa chạy (AC 4 của FR-RFQ-11) |

Cả hai đường dùng chung một hàm `rfq.service.expire(tx, request)`: kiểm tra lại điều kiện ST-07 / ST-08 sau khi khóa, chuyển trạng thái, Void báo giá, ghi lịch sử với tác nhân "Hệ thống" (`actorId = NULL`), phát NTF-10.

| Lý do chọn | Phương án bị loại |
|---|---|
| Chỉ dùng job thì có cửa sổ tới 5 phút mà Artisan vẫn gửi được báo giá sau hạn | Chỉ job định kỳ |
| Chỉ kiểm tra khi truy cập thì yêu cầu không ai mở sẽ không bao giờ Expired, không phát NTF-10, thống kê sai | Chỉ kiểm tra khi truy cập |
| Hàng đợi hẹn giờ (BullMQ delayed job) cần thêm thư viện và worker, không đáng cho ≤ 100 yêu cầu | Hàng đợi hẹn giờ |

**Mốc thời gian.** `bidDeadline` là ngày lịch giờ Việt Nam (AS-SRS-04). Khi đăng, service tính `bidClosesAt` = 00:00 giờ Việt Nam của ngày kế tiếp (tức `bidDeadline 17:00 UTC`). "Còn nhận báo giá" ⇔ `now < bidClosesAt`. ST-08 ⇔ `now ≥ bidClosesAt + 7 ngày`. Danh sách sàn **không** phụ thuộc job: bộ lọc "Đang nhận báo giá" tính trực tiếp bằng `status IN (SENT, BIDDING) AND bidClosesAt > now()`.

---

## 7. Pipeline ảnh

### 7.1. Luồng xử lý

```mermaid
flowchart LR
    C["Web: chọn 1–10 tệp<br/>+ context"] --> U["POST /api/v1/media<br/>Multer ghi tệp tạm"]
    U --> V["Kiểm tra từng tệp<br/>loại theo nội dung, ≤ 10 MB,<br/>giải mã được, cạnh dài ≤ 12.000 px"]
    V -- không đạt --> E2["results[i].ok = false<br/>ERR-MEDIA-01 / 02 / 05 / 09"]
    V -- đạt --> S["Sharp: rotate theo EXIF, bỏ metadata,<br/>resize inside, không phóng to<br/>→ thumb 300 · medium 800 · large 1600 (WebP)"]
    S --> F["Ghi tệp vào volume<br/>public/ hoặc private/ + original/"]
    F --> DB["Chèn MediaAsset<br/>attachedAt = NULL"]
    DB --> RES["200: kết quả theo từng tệp<br/>(id + URL xem trước)"]
    RES --> AT["Lưu form: service của module gọi<br/>media.attach() → MediaAttachment,<br/>attachedAt = now"]
```

### 7.2. Tham số

| Bước | Thiết kế |
|---|---|
| Nhận tệp | Multer `diskStorage` vào thư mục tạm; `limits.files = 10` (vượt → ERR-MEDIA-03, không tệp nào được lưu); trần cứng `limits.fileSize = 25 MB` (vượt → 413 cho cả lần tải). Ngưỡng nghiệp vụ 10 MB được kiểm tra **theo từng tệp** để tệp hợp lệ khác vẫn được nhận (FR-MEDIA-02) |
| Xác định loại | Theo nội dung: `sharp(file).metadata().format ∈ {jpeg, png, webp}`; PDF nhận diện bằng 5 byte đầu `%PDF-` và chỉ ở context `RFQ_ATTACHMENT` (khác → ERR-MEDIA-09). Phần mở rộng tên tệp không được dùng |
| Tạo phiên bản | `sharp().rotate().resize({width: N, height: N, fit: 'inside', withoutEnlargement: true}).webp({quality})` với N / quality = 300 / 78, 800 / 80, 1600 / 80. Sharp mặc định loại bỏ metadata (gồm GPS). Nếu trung bình dung lượng trên bộ ảnh demo vượt NFR-02.3 thì hạ quality từng nấc 5 |
| Song song | Tối đa 3 tệp cùng lúc trong một request (`sharp.concurrency` theo số nhân CPU). Mục tiêu NFR-03.1: 1 ảnh 10 MB ≤ 5 giây, 10 ảnh ≤ 30 giây |
| Lỗi xử lý | Một tệp lỗi hoặc quá 10 giây → `ERR-MEDIA-08` cho riêng tệp đó; tệp tạm và phần đã ghi được dọn |
| PDF | Lưu nguyên, không tạo phiên bản ảnh |
| Dọn rác | Job `cleanupMedia` mỗi giờ: xóa `MediaAsset` có `attachedAt IS NULL` quá 24 giờ cùng tệp trên đĩa (index `(attachedAt, createdAt)`), **trừ** ảnh còn được tham chiếu từ `Showroom.coverImageId`, `ShowroomArtisan.portraitImageId` hoặc `Certificate.imageId` (lớp bảo vệ thứ hai, phòng khi service quên `media.claim`). Khi đối tượng bị xóa (sản phẩm, mốc, nháp yêu cầu, tin), service gọi `media.detachAll`; tài sản không còn chỗ gắn nào được job dọn ở vòng sau |

### 7.3. Quy ước đường dẫn lưu

`MediaAsset.storageKey = "{yyyy}/{mm}/{id}"` (theo tháng tạo, `id` là UUID).

| Loại | Đường dẫn trong `UPLOAD_DIR` | Được phục vụ qua |
|---|---|---|
| Ảnh gốc | `original/{storageKey}.{ext}` | **Không bao giờ** (FR-MEDIA-03, NFR-03.2); thư mục không nằm trong vùng nginx đọc |
| Ảnh công khai (context SHOWROOM, PRODUCT, MILESTONE) | `public/{storageKey}/{thumb\|medium\|large}.webp` | Tĩnh: `/media/{storageKey}/{variant}.webp` |
| Ảnh / tệp kín (PROFILE, BID_SAMPLE, MESSAGE, RFQ_ATTACHMENT, NEWS) | `private/{storageKey}/{variant}.webp` hoặc `private/{storageKey}/file.pdf` | `GET /api/v1/media/{mediaId}/{variant}` (`getProtectedMedia`) |

### 7.4. Cách phục vụ

| Loại | Thành phần phục vụ | Header |
|---|---|---|
| Ảnh công khai | nginx (`location /media/ { alias …/public/; }`), dev thì `express.static` | `Cache-Control: public, max-age=31536000, immutable` (tên tệp chứa UUID, nội dung không bao giờ đổi), `X-Content-Type-Options: nosniff` |
| Ảnh / tệp kín | Express đọc tệp sau khi kiểm tra quyền | `Cache-Control: private, no-store` (FR-MEDIA-08 (2)); PDF thêm `Content-Disposition: attachment; filename*=UTF-8''<tên gốc>` |
| Ảnh của tin công khai đã đăng | Express, không cần token | `Cache-Control: public, max-age=300` |

Web hiển thị ảnh kín bằng thành phần `ProtectedImage`: `fetch` kèm Bearer → `blob` → `URL.createObjectURL`. Trường `ImageRef.isPrivate` cho web biết cần dùng cách nào. Ảnh trong danh sách luôn dùng `urls.thumb`, trang chi tiết `urls.medium`, ảnh bìa và xem phóng to `urls.large` (FR-MEDIA-05); `ImageRef.width / height` giúp giữ chỗ đúng tỉ lệ.

### 7.5. Kiểm tra quyền tệp kín

`getProtectedMedia` tra `MediaAttachment` của tệp rồi gọi resolver do module sở hữu đăng ký (`media.registerAccessResolver`), nhờ vậy module MEDIA không cần biết luật của RFQ / BID:

| `ownerType` | Resolver thuộc | Người được xem |
|---|---|---|
| `PROFILE_WORKSHOP`, `PROFILE_CERTIFICATE` | adm | Chủ hồ sơ, Admin |
| `QUOTE_REQUEST` | rfq | Buyer chủ, Artisan Đã duyệt, Admin (lớp V1 … V6) |
| `BID_VERSION` | bid | Artisan chủ báo giá, Buyer chủ yêu cầu, Admin sau khi yêu cầu đóng |
| `MESSAGE` | bid | Hai bên của kênh, Admin sau khi yêu cầu đóng |
| `NEWS` | news | Theo trạng thái của tin: Nháp chỉ Admin; Đã đăng mọi người |
| (chưa gắn) | media | Người tải |

Không đủ quyền hoặc tệp không tồn tại đều trả `ERR-MEDIA-06`.

### 7.6. Đồng bộ hay bất đồng bộ (ADR-05)

**Chọn xử lý đồng bộ trong chính request tải lên.**

| Tiêu chí | Đồng bộ (chọn) | Bất đồng bộ qua hàng đợi (loại) |
|---|---|---|
| Trải nghiệm | Phản hồi có ngay id và ảnh xem trước; form lưu được ngay (FR-MEDIA-01 (2), FR-MEDIA-04) | Phải thêm trạng thái "đang xử lý", polling, và xử lý trường hợp form được lưu khi ảnh chưa xong |
| Hạ tầng | Không thêm gì | Thêm worker, thư viện hàng đợi (cần ADR mới), thêm một service trong Compose |
| Hiệu năng | Sharp chạy trên thread pool của libvips, không chặn event loop; đạt NFR-03.1 với 20 người dùng đồng thời (NFR-17) | Tốt hơn khi tải rất lớn, quy mô này không cần |
| Rủi ro | Request dài tới 30 giây: đặt timeout proxy 60 giây cho riêng `/api/v1/media` | – |

Chỉ báo tiến trình theo từng tệp: web dùng `XMLHttpRequest.upload.onprogress` của request, chia theo dung lượng cộng dồn của từng tệp; sau khi gửi xong hiển thị "đang xử lý" tới khi có phản hồi.

---

## 8. QR

| Hạng mục | Quyết định (ADR-06) |
|---|---|
| Mã lô (`Batch.code`) | Dạng `CS-XXXXX-XXXXX` (14 ký tự): tiền tố `CS` + 10 ký tự ngẫu nhiên từ bảng 31 ký tự `23456789ABCDEFGHJKMNPQRSTUVWXYZ` (bỏ `0 O 1 I L` để đọc và gõ lại không nhầm). Khoảng 8 × 10¹⁴ giá trị nên **không đoán hay dò tuần tự được**; sinh bằng `crypto.randomInt` |
| URL công khai | `{PUBLIC_BASE_URL}/lo/{code}`, ví dụ `https://vcraft.example.vn/lo/CS-7K3MX-Q9RTD`. Route `/lo/:code` của web gọi `GET /api/v1/trace/{batchCode}` (`getBatchTrace`). Không cần đăng nhập |
| Thời điểm sinh | Mã lô và URL được cấp **trong transaction tạo lô** (`createBatch`), lưu ở `Batch.code` với ràng buộc unique; không bao giờ đổi. Không có cột hay API nào sửa `code` |
| Phía sinh mã và URL | **Máy chủ.** `publicUrl` do API dựng từ `PUBLIC_BASE_URL` và trả trong `MyBatchDetail`, `RecentBatch`; web không tự ghép URL |
| Phía dựng ảnh QR | **Web**, bằng thư viện `qrcode` (đã có trong tech stack frontend). Ảnh QR là hàm thuần của `publicUrl` nên không cần lưu: cùng URL luôn cho cùng mã (FR-QR-01 (2)) |
| Ảnh QR tải về (FR-QR-02) | Web vẽ lên `canvas` 1.200 × 1.320 px: mã QR mức sửa lỗi **M**, viền trắng 4 module, in `code` bên dưới; xuất PNG tên `vcraft-{code}.png`. URL khoảng 45 ký tự cho QR phiên bản 3–4 (≤ 33 module), in ở 2 × 2 cm vẫn ≥ 0,45 mm mỗi module. Lỗi khi vẽ → web hiện ERR-QR-02 |
| Trạng thái đặc biệt (FR-QR-04) | `getBatchTrace` không lọc theo trạng thái sản phẩm hay tài khoản: sản phẩm Ẩn → thiếu `product.id`; hộ bị khóa → `showroom.isSuspended = true`, thiếu `showroom.slug`, `showroom.id`, `showroom.latitude`, `showroom.longitude` (web ẩn khối "Lối đi tiếp"); không có lô → 404 ERR-QR-01 và web hiện trang "Không tìm thấy lô" |
| Đổi địa chỉ gốc | Đổi `PUBLIC_BASE_URL` làm QR đã in hết dùng được (RISK-08): chốt tên miền demo trước khi in QR cho buổi bảo vệ |

---

## 9. Redis

Redis giữ ba loại dữ liệu: phiên, bộ đệm (cache) của nội dung công khai, và bộ đếm giới hạn tần suất. Redis **không** là nguồn sự thật: mất Redis thì phiên đọc lại từ bảng `Session`, cache bị bỏ qua, rate-limit tạm ngừng (ghi cảnh báo vào log).

### 9.1. Danh sách key

| Key | Giá trị | TTL | Khi nào xóa chủ động |
|---|---|---|---|
| `auth:session:{sid}` | `userId` | 7 ngày, đặt lại mỗi lần refresh | Đăng xuất; khóa tài khoản; đổi / đặt lại mật khẩu |
| `auth:user:{userId}` | JSON ảnh chụp quyền (mục 4.1) | 60 giây | Khóa, mở khóa, duyệt, từ chối, nộp lại hồ sơ, đổi mật khẩu, công khai showroom |
| `cache:categories`, `cache:stages` | Danh sách tham chiếu | 30 giây | – (chỉ nạp bằng seed) |
| `cache:home:{public\|artisan}` | `HomeData` | 30 giây | – |
| `cache:showrooms:{hash(query)}` | Một trang danh bạ hộ | 30 giây | – |
| `cache:showroom:{slug}` | `ShowroomPublic` | 30 giây | Chủ hộ sửa showroom; khóa / mở khóa hộ |
| `cache:products:{hash(query)}` | Một trang sản phẩm | 30 giây | – |
| `cache:product:{id}` | `ProductPublic` | 30 giây | Chủ hộ sửa / ẩn / xóa sản phẩm |
| `cache:map:pins` | Toàn bộ pin (bộ lọc áp trong bộ nhớ) | 30 giây | Khóa / mở khóa hộ; đổi vị trí |
| `cache:news:{public\|artisan}:{hash(query)}` | Một trang tin | 30 giây | Admin tạo / sửa / xóa / ghim tin (xóa theo tiền tố) |
| `cache:trace:{code}` | `BatchTrace` | 30 giây | Thêm / sửa mốc, hoàn thành, xóa lô |
| `cache:rfq:guest:list:{hash(query)}`, `cache:rfq:guest:{id}` | Phản hồi lớp V8 (D1 + D3) | 30 giây | – |
| `lock:job:{tên job}` | Khóa chạy đơn | Bằng 80% chu kỳ job | Job kết thúc |
| `rl:*`, `lock:login:*` | Bộ đếm / cờ khóa tạm (mục 9.3) | Theo cửa sổ | Đăng nhập đúng xóa bộ đếm của email |

### 9.2. Quy tắc cache

| # | Quy tắc | Căn cứ |
|---|---|---|
| 1 | Chỉ cache phản hồi **giống nhau cho mọi người xem**. Phản hồi phụ thuộc người xem (lớp V1 … V7, mọi route `/me`, `/admin`, tệp kín) không bao giờ vào Redis và mang `Cache-Control: private, no-store` | NFR-08.2, R5 |
| 2 | TTL Redis tối đa **30 giây** là cơ chế chính bảo đảm "thay đổi hiện ra trong ≤ 1 phút" (NFR-01.4) và "hộ bị khóa biến mất trong ≤ 1 phút" (FR-ADM-09): cộng `max-age=30` ở quy tắc 6, người xem thấy dữ liệu cũ tối đa 60 giây. Xóa chủ động chỉ để nhanh hơn, không phải để đúng | NFR-01.4, R5 |
| 3 | *(Bỏ ở v1.1)* Mọi tin đã đăng đều công khai nên trang chủ và tin tức chỉ có một biến thể cache | SRS v1.2 |
| 4 | Sàn yêu cầu chỉ cache cho Guest. Người đã đăng nhập luôn truy vấn DB (20 dòng mỗi trang, có index) | R5 |
| 5 | Xóa cache thực hiện **sau khi transaction commit**; lỗi khi xóa chỉ ghi log vì TTL sẽ tự sửa | – |
| 6 | Trình duyệt và proxy: API công khai trả `Cache-Control: public, max-age=30`; phần còn lại `no-store`. Tổng `max-age` + TTL Redis không vượt 60 giây | NFR-08.2, NFR-01.4 |

### 9.3. Cấu hình rate-limit

Thuật toán cửa sổ cố định bằng `INCR` + `EXPIRE`. Vượt ngưỡng trả 429 kèm `Retry-After` và `details.retryAfterSeconds`.

| Mục đích | Key | Ngưỡng | Lỗi | Căn cứ |
|---|---|---|---|---|
| Sai mật khẩu theo email | `rl:login:email:{sha256(email)}` → đặt `lock:login:email:{…}` | 5 lần sai liên tiếp / 15 phút → khóa tạm 15 phút; đăng nhập đúng đưa bộ đếm về 0 | ERR-AUTH-07 | FR-AUTH-03 |
| Sai mật khẩu theo địa chỉ mạng | `rl:login:ip:{ip}` → `lock:login:ip:{ip}` | 20 lần sai / 15 phút → từ chối 15 phút | ERR-AUTH-07 | FR-AUTH-03 |
| Đăng ký (Buyer, Artisan) | `rl:register:ip:{ip}` | 5 lần / giờ | ERR-SYS-02 | FR-ADM-01 |
| Tin nhắn | `rl:msg:user:{userId}` | 30 tin / 10 phút | ERR-SYS-02 | FR-BID-09 |
| Bảo vệ chung | `rl:api:ip:{ip}` | 600 request / phút | ERR-SYS-02 | NFR-09 |

`api` chạy sau nginx nên bật `trust proxy` và lấy địa chỉ mạng từ `X-Forwarded-For`.

---

## 10. Quy ước API

### 10.1. Quy ước chung

| Hạng mục | Quy ước |
|---|---|
| Tiền tố | `/api/v1`. Ảnh công khai nằm ngoài tiền tố tại `/media/…` |
| Định dạng | JSON UTF-8, tên trường `camelCase` trùng tên field trong `schema.prisma`. Trường suy diễn (không có cột) được liệt kê ở ADR-11 |
| Đường dẫn | Danh từ số nhiều, `kebab-case`. Tài nguyên của chính người gọi: `/me/...`. Chức năng quản trị: `/admin/...`. Chuyển trạng thái là `POST /{tài nguyên}/{id}/{động từ}` (`publish`, `cancel`, `accept`, `withdraw`, `start`, `hand-over` …), mỗi dòng ST có đúng một operation |
| Tên handler | Trùng `operationId`, ở cả controller của `api` và `api.ts` của `web` |
| Định dạng lỗi | Luôn là `{ "code": "ERR-<MOD>-xx", "message": "…", "details": { … } }` (schema `Error`). `code` lấy từ SRS mục 10; `message` tiếng Việt đã thay tham số. Lỗi không lường trước → 500 `ERR-SYS-03`, không lộ stack trace (NFR-12.1) |
| Lỗi dữ liệu vào | 400, `details.fields[] = {field, code, message}` chứa **tất cả** trường lỗi; `code` cấp cao nhất là mã kiểm tra dữ liệu của module (ERR-RFQ-01, ERR-PROD-01 …) |
| Lỗi xung đột | 409, `details.currentStatus` và / hoặc `details.currentVersion` để web làm mới; `acceptBids` thêm `details.bids` |
| Phân trang | Query `page` (từ 1). Kích thước trang **cố định ở máy chủ** theo AS-SRS-18 (24 sản phẩm, 12 hộ, 20 yêu cầu, 10 tin, 20 thông báo, 20 dòng quản trị, 50 dòng audit). Phản hồi `{ "items": [...], "meta": {page, pageSize, total} }`. Kênh bàn bạc dùng con trỏ `before` (lô 50 tin) |
| Sắp xếp | Query `sort` nhận giá trị liệt kê sẵn (`newest`, `price_asc`, `price_desc`, `first_submitted` …); không nhận tên cột tùy ý. Thứ tự mặc định ghi trong mô tả response |
| Lọc | Mỗi tiêu chí một query riêng (`categoryId`, `showroomId`, `status`, `state`, `q` …), kết hợp bằng VÀ. Giá trị sai → 400 |
| Tải tệp | `multipart/form-data`, trường `context` + `files[]` (operation `uploadMedia`); riêng `registerArtisan` gửi ảnh cùng form. Mọi form khác gửi JSON tham chiếu `mediaId` |
| Ngày giờ | Thời điểm: ISO 8601 **UTC** có mili giây (`2026-11-19T03:00:00.000Z`), cột `timestamptz`. Ngày lịch (hạn nhận báo giá, hạn giao, ngày của mốc …): `YYYY-MM-DD` hiểu theo giờ Việt Nam, cột `date`. Web định dạng `dd/mm/yyyy HH:mm` theo `Asia/Ho_Chi_Minh` |
| Tiền | Số nguyên VND. `budget`, `totalAmount` là `int64` (tối đa 10¹⁵, vẫn an toàn với số của JavaScript) |
| Optimistic lock | Đối tượng có `version`: thao tác sửa gửi lại `version` trong body |
| Trường ngoài quyền | Vắng mặt hẳn trong JSON, không trả `null`. `x-visible-to` trong `openapi.yaml` nêu lớp người xem của từng trường |
| Bảo mật khác | `helmet`; CORS chỉ cho origin của `web`; body JSON tối đa 1 MB; mọi nội dung người dùng nhập được React hiển thị dạng văn bản (NFR-09.3) |

### 10.2. Bảng ERR → mã HTTP

Chỉ dùng 8 mã HTTP. `shared/http/errors.ts` giữ bảng này; service chỉ ném `AppError(code)`.

| HTTP | Ý nghĩa | Mã ERR |
|---|---|---|
| 400 | Dữ liệu vào sai | AUTH-05, 09, 11, 13 · ADM-01, 02, 05, 06, 11 · NEWS-01, 02 · MAP-02 · SHOW-01, 03, 04, 05, 07, 08, 09, 10 · PROD-01, 02, 05, 06 · BATCH-01, 02, 03, 04, 05, 11 · MEDIA-01, 02, 03, 05, 07, 09, 10 · RFQ-01, 02, 03, 04, 14, 16, 19, 20, 23 · BID-01, 02, 03, 04, 12, 13 |
| 401 | Chưa xác thực | AUTH-01, 02, 06 |
| 403 | Không đủ quyền | AUTH-03, 08, 10 · ADM-10 · MEDIA-06 · RFQ-24 |
| 404 | Không tìm thấy / không được biết tới | SYS-01 · NEWS-04 · SHOW-06 · PROD-04 · BATCH-09 · QR-01 · RFQ-15 · BID-10 · NTF-01 |
| 409 | Trạng thái không cho phép, trùng duy nhất, thua xung đột | SYS-04 · AUTH-04 · ADM-03, 04, 07, 08, 09, 12 · NEWS-03, 05 · SHOW-02 · PROD-03, 09 · BATCH-06, 07, 08 · RFQ-05, 06, 07, 08, 09, 10, 11, 12, 13, 17, 18, 21, 22, 25 · BID-05, 06, 07, 08, 09, 11, 14, 15 |
| 413 | Tệp vượt trần cứng 25 MB | MEDIA-02 (cả lần tải) |
| 429 | Quá tần suất | SYS-02 · AUTH-07 |
| 500 | Lỗi hệ thống | SYS-03 · MEDIA-08 (trong `results[]` của `uploadMedia`) |

Ba mã chỉ phát sinh ở **web**, không có trong phản hồi API: ERR-MAP-01 (không tải được nền bản đồ), ERR-QR-02 (không dựng được ảnh QR), ERR-NTF-02 (màn hình đích của thông báo trả 404). Các mã ERR-MEDIA-01, 02, 05, 08, 09 của từng tệp nằm trong `results[i].error` của phản hồi 200.

---

## 11. Audit log và thông báo trong ứng dụng

### 11.1. Audit log

| Hạng mục | Thiết kế |
|---|---|
| Ghi | Chỉ qua `adm.audit(tx, …)`, luôn trong transaction của thao tác: thao tác thất bại thì không có bản ghi, thành công thì đúng một bản ghi (NFR-15.2) |
| Thao tác xem dữ liệu kín | `adminGetClosedRequestBids`, `adminListBidMessages`: kiểm tra trạng thái yêu cầu → chèn `AuditLog` → đọc dữ liệu → commit → trả phản hồi. Mỗi lần gọi một bản ghi; chèn lỗi thì trả ERR-SYS-03 và không có dữ liệu |
| Nội dung | `actorId`, `createdAt`, `action` (14 giá trị của enum `AuditAction`), `targetType` + `targetId` + `targetLabel` (nhãn đọc được tại thời điểm ghi: email, tiêu đề), `reason`. Không bao giờ có mật khẩu, CCCD đầy đủ, nội dung báo giá |
| Loại ngoài thao tác của Admin | `ARTISAN_INITIAL_PASSWORD_CHANGE`: ghi khi hộ do Admin tạo đổi mật khẩu lần đầu, `actorId` là chính tài khoản hộ (FR-ADM-11) |
| Bất biến | Không có route, không có hàm repository sửa / xóa; trigger ở DB chặn `UPDATE` / `DELETE` (mục 4.3) |
| Đọc | `listAuditLogs`: lọc theo khoảng ngày (giờ Việt Nam, mặc định 7 ngày gần nhất), `action`, `actorId`; 50 dòng mỗi trang; ba index theo `createdAt` |
| Lịch sử trạng thái | Bảng riêng `StatusHistory` (FR-RFQ-21), cùng nguyên tắc: chèn trong transaction của dòng chuyển, chỉ thêm. Không trộn với audit log vì người đọc và quyền đọc khác nhau |

### 11.2. Thông báo trong ứng dụng (ADR-09)

| Hạng mục | Thiết kế |
|---|---|
| Tạo | `ntf.notify(tx, …)` chèn `Notification` **trong transaction của sự kiện nghiệp vụ** ⇒ có thông báo khi và chỉ khi sự kiện thành công; thao tác lặp không phát lần hai (FR-NTF-01 (1), Q5) |
| Người nhận và gộp | Service của sự kiện tính danh sách người nhận theo SRS mục 8, loại người thực hiện thao tác, gộp theo AS-SRS-10 (một thao tác – tối đa một thông báo mỗi người nhận) trước khi gọi `notifyMany` |
| Nội dung | `summary` ≤ 200 ký tự, dựng sẵn bằng tiếng Việt tại thời điểm sự kiện; **không chứa giá**; với người nhận là Artisan không chứa tên hộ khác. Hàm dựng nội dung nằm ở `ntf/templates.ts`, có unit test cho từng NTF-01 … NTF-18 |
| Điều hướng | Lưu `targetType` + `targetId` (+ `quoteRequestId`). Web ánh xạ `type` + vai trò → màn hình đích theo bảng ở SRS mục 8; đích trả 404 thì hiện ERR-NTF-02 và vẫn đánh dấu đã đọc |
| Cơ chế nhận | **Polling.** Web gọi `getUnreadNotificationCount` mỗi **30 giây** khi tab đang hiển thị (dừng khi tab ẩn) và mỗi lần chuyển trang ⇒ người nhận thấy thông báo trong ≤ 60 giây (NFR-01.5). Danh sách chỉ tải khi mở chuông |
| Chi phí | Một truy vấn đếm trên index `(recipientId, readAt)`; 20 người dùng đồng thời ≈ 40 request / phút |
| Đã đọc | `markNotificationRead` đặt `readAt`; `markAllNotificationsRead` cập nhật mọi dòng `readAt IS NULL` của người gọi. Không có thao tác xóa hay đánh dấu chưa đọc |
| Tin nhắn bàn bạc | Không realtime (FR-BID-09 (5)): tin mới hiện khi mở kênh hoặc tải lại; không theo dõi tin đã đọc (SRS v1.2); NTF-05 báo có tin mới |

---

## 12. Seed dữ liệu demo và chiến lược kiểm thử

### 12.1. Dữ liệu seed

Lệnh `npm run seed` (trong `apps/api`) chạy được nhiều lần (xóa và tạo lại dữ liệu demo; audit log chỉ bị xóa khi thêm cờ `--reset-all`, NFR-15.5). Mỗi module có file seed riêng do người phụ trách viết; ảnh demo (55 ảnh thật của làng trong `prisma/seed/assets/`) được đưa qua đúng pipeline ở mục 7 để số liệu dung lượng là thật. Mọi số CCCD là số giả (NFR-08.3). Mật khẩu demo ghi trong `README` của `apps/api`.

Ngoại lệ seed RFQ-12: các yêu cầu fixture có trạng thái khác Nháp cũng được xóa/tạo lại theo ID cố định để khôi phục dữ liệu demo. Thao tác này xóa các dòng `StatusHistory` của chính các yêu cầu fixture qua cascade FK; không xóa lịch sử ngoài fixture hoặc `AuditLog`, và chỉ dùng cho database demo/test. Quy tắc này không phải ngoại lệ nghiệp vụ cho thao tác người dùng và không được áp dụng lên database production.

Hai chế độ (v1.7):
- **Demo** (`npm run seed`, mặc định): dùng khi trình bày. Chỉ hiện các xưởng thật trong `prisma/seed/assets/workshops/<slug>/workshop.json` (thông tin xưởng, sản phẩm kèm đúng ảnh, lô và mốc). Lô đầu tiên là lô 9 mốc × 2 ảnh của xưởng thật (K2); có lô chưa có mốc, lô Hoàn thành, lô của sản phẩm Ẩn. Giữ thêm 2 hộ sinh tự động không công khai: 1 hộ Nháp và 1 hộ bị khóa có lô (K7). Nếu DB từng seed chế độ perf, các hộ sinh tự động khác chuyển về Nháp và sản phẩm seed thừa chuyển sang Ẩn.
- **Perf** (`npm run seed -- --perf` hoặc `SEED_PROFILE=perf`): gồm số lượng ở bảng dưới cộng các xưởng thật (với sản phẩm và lô tương ứng), dùng để đo NFR-01.1. Bảng dưới là số lượng nền của chế độ này, chưa tính các xưởng thật.

| Dữ liệu | Số lượng | Ghi chú |
|---|---|---|
| Admin | 2 | Có `adminNationalId`; không gắn showroom nào (C2) |
| Buyer | 6 | 1 tài khoản bị khóa |
| Artisan Đã duyệt, showroom công khai, có tọa độ | 50 | Đủ cho NFR-01.1 (50 hộ) và bản đồ; giờ mở cửa đa dạng để thử bộ lọc "Đang mở cửa" |
| Artisan khác | 8 | 3 Chờ duyệt · 2 Từ chối (1 đã nộp lại 2 lần) · 1 bị khóa (có showroom công khai, có lô) · 1 Đã duyệt showroom còn Nháp · 1 do Admin tạo, còn cờ đổi mật khẩu |
| Danh mục / công đoạn mẫu | 6 / 9 | Đúng tên và thứ tự ở FR-PROD-01 |
| Sản phẩm | 500 | 450 Công khai · 30 Ẩn · 20 Nháp (NFR-01.1: 500 sản phẩm) |
| Lô | 60 | Gồm: 1 lô 9 mốc × 2 ảnh (NFR-01.2) · 1 lô chưa có mốc · 2 lô Hoàn thành · 1 lô của sản phẩm Ẩn · 1 lô của hộ bị khóa |
| Tin tức | 12 | Đủ 4 loại; 2 tin ghim; 1 tin Nháp |
| Yêu cầu báo giá | 22 | 2 Draft · 4 Sent · 5 Bidding (1 đã quá hạn nhận báo giá) · 2 Accepted · 3 In Production · 2 Delivered · 2 Cancelled (1 do Admin hủy) · 2 Expired |
| Báo giá / phiên bản | ≈ 45 / ≈ 70 | Đủ 5 trạng thái; có báo giá 3 phiên bản; có báo giá Withdrawn |
| Phần việc | ≈ 12 | Đủ 4 trạng thái; có yêu cầu chia 2 hộ; có phần việc trễ hạn |
| Tin nhắn, thông báo, audit log, lịch sử | Sinh theo các kịch bản trên | Lịch sử trạng thái được ghi bằng đúng service, không chèn tay |

### 12.2. Kịch bản demo có sẵn trong seed

| # | Kịch bản | Dữ liệu chuẩn bị | Chứng minh |
|---|---|---|---|
| K1 | Hộ mới lên sàn trong 15 phút | 1 hồ sơ Chờ duyệt, 1 Admin | A1 → A3 → dựng showroom → công khai (BO-01) |
| K2 | Truy xuất nguồn gốc | Lô 9 mốc, QR in sẵn | Quét QR mở trang lô ≤ 3 giây trên điện thoại |
| K3 | Chia đơn cho nhiều hộ | Yêu cầu 5.000 chiếc đang Bidding; A nhận 3.000, B 2.000, C 1.000 | Chốt A + B → 2 phần việc → sản xuất → bàn giao → xác nhận (AC của FR-RFQ-13) |
| K4 | Đồng thời | Cùng yêu cầu K3, script bắn 2 request song song | Chốt đúng lúc sửa giá: đúng một bên thắng (mục 5.6) |
| K5 | Báo giá kín | Artisan C và Buyer khác đăng nhập | Phản hồi không chứa giá, tên hộ; Guest chỉ thấy phần rút gọn |
| K6 | Công bằng của Admin | Yêu cầu Bidding và yêu cầu đã chốt | Bảng điều phối chỉ có số báo giá khi còn mở; xem chi tiết sau khi đóng sinh audit log; hủy yêu cầu vi phạm |
| K7 | Khóa hộ | Hộ có showroom công khai, 2 báo giá Submitted, 1 phần việc | Showroom và pin biến mất, báo giá tự rút, trang QR còn mở kèm nhãn |
| K8 | Hết hạn | Yêu cầu Sent có hạn là hôm qua | Gửi báo giá bị từ chối ngay; job chuyển Expired và phát NTF-10 |

### 12.3. Chiến lược kiểm thử

Công cụ: Vitest + Supertest (ADR-12). Integration test chạy trên PostgreSQL và Redis thật (service `db-test`, `redis-test` trong `docker-compose.test.yml`), mỗi file test dùng schema riêng và dọn bằng `TRUNCATE`.

| Tầng | Phạm vi | Ai viết | Tiêu chí |
|---|---|---|---|
| **Unit – service và hàm thuần** | `resolveViewerClass`, mapper theo lớp người xem, luật ngày (BRULE-19, `bidClosesAt`), `isOpenNow`, sinh slug, sinh mã lô, ghép hộ, dựng nội dung thông báo, chính sách mật khẩu, che CCCD. Repository được giả lập | Người phụ trách module | Mỗi nhánh luật nghiệp vụ trong phần "Xử lý" của FR có ít nhất 1 ca |
| **Integration – state machine** | Gọi API thật qua Supertest cho từng dòng ST-01 … ST-22, L1 … L5 (trừ L4 đã hủy), A1 … A7 | Huy (ST), Trí (L), Thắng (A) | Mỗi dòng ≥ 1 ca thành công + ≥ 1 ca bị từ chối với đúng mã ERR (NFR-16.1); sau mỗi ca kiểm tra số bản ghi `StatusHistory`, `Notification`, `AuditLog` |
| **Integration – đồng thời** | 12 cặp ở SRS mục 5.6: `Promise.all` hai request, lặp ≥ 20 lần mỗi cặp | Huy (cặp 1–11), Trí (cặp 12) | 0 lần cả hai cùng thành công, 0 trạng thái không nhất quán (NFR-10.1); kiểm tra bất biến: số phần việc = số báo giá Accepted, `bidCount` = số báo giá Submitted |
| **Integration – phân quyền** | Mỗi dòng P01 … P36 còn hiệu lực ≥ 1 ca bị từ chối; các ô ✖ của nhóm D5 … D9 và R8 (CCCD) kiểm tra trên **khóa JSON của phản hồi** (phạm vi rút gọn ở SRS v1.2) | Thắng dựng khung; mỗi người điền phần module mình | 0 trường hợp vượt quyền; 0 lần lộ (NFR-07.1, NFR-08.1) |
| **Integration – audit và thông báo** | Mỗi loại `AuditAction` và mỗi NTF-01 … NTF-18 | Thắng | Thành công → đúng 1 bản ghi; thất bại → 0 (NFR-15.1, 15.2) |
| **Hợp đồng** | Kiểm tra phản hồi của test tích hợp khớp schema trong `openapi.yaml`; CI chạy `prisma validate` và `redocly lint` | Thắng | Không có trường ngoài hợp đồng |
| **Thủ công** | NFR hiệu năng và ảnh (4G giả lập, 360 px, quét QR bằng 2 điện thoại), 8 kịch bản demo | Cả nhóm | Theo cột "Cách đo" ở SRS mục 9 |

Web: chỉ unit test cho hàm thuần dùng chung (`openingHours`, định dạng tiền / ngày); luồng giao diện kiểm thủ công theo kịch bản demo vì thời gian còn lại ngắn.

---

## 13. Quy trình thay đổi hợp đồng sau khi đóng băng (21/11/2026)

Hợp đồng gồm: `docs/contracts/openapi.yaml`, `apps/api/prisma/schema.prisma`, và bảng giao diện giữa các module ở mục 3.3.

| Bước | Việc làm | Ai |
|---|---|---|
| 1 | Phát hiện hợp đồng sai hoặc thiếu: **dừng phần việc liên quan, không tự sửa trong nhánh tính năng**; nhắn nhóm kèm FR bị ảnh hưởng | Người phát hiện |
| 2 | Mở PR riêng, tiêu đề `contract: <mô tả> [FR-…]`, chỉ chứa thay đổi hợp đồng: `openapi.yaml` và / hoặc `schema.prisma` + migration + cập nhật mục 13.1 và ma trận mục 15 của tài liệu này | Người đề xuất |
| 3 | Mô tả PR nêu: lý do, FR / ERR liên quan, thay đổi **cộng thêm** hay **phá vỡ**, module nào phải sửa theo | Người đề xuất |
| 4 | CI chạy `npx prisma validate` và `npx @redocly/cli lint docs/contracts/openapi.yaml` | Tự động |
| 5 | **Cả 2 người còn lại** duyệt (CODEOWNERS đặt cả ba người cho hai file hợp đồng). Thay đổi phá vỡ cần họp nhanh 10 phút trước khi duyệt | 2 người còn lại |
| 6 | Tăng `info.version` của `openapi.yaml`: cộng thêm → bản phụ (1.0.0 → 1.1.0); phá vỡ → bản chính (2.0.0). Tăng phiên bản tài liệu này và ghi changelog | Người đề xuất |
| 7 | Merge, báo nhóm; mọi người rebase, chạy `prisma migrate dev` và sinh lại `types.gen.ts` | Cả nhóm |

Nguyên tắc: ưu tiên thay đổi cộng thêm (thêm trường tùy chọn, thêm operation); không đổi tên hay đổi nghĩa trường, enum, `operationId` đã có; không đánh số lại ID. Sửa thông điệp lỗi, mô tả, ví dụ trong `openapi.yaml` không cần quy trình này nhưng vẫn qua PR thường.

### 13.1. Nhật ký thay đổi hợp đồng

| Ngày | Phiên bản API | PR | Thay đổi | FR | Người duyệt |
|---|---|---|---|---|---|
| 16/11/2026 | 1.0.0 | – | Bản đầu tiên | – | – |
| 16/11/2026 | 1.1.0 | – (trước khi đóng băng) | Đồng bộ SRS v1.2: bỏ 8 operation, model `BatchCorrection`, enum `NewsVisibility`, `Message.readAt`, `unreadMessageCount` | 12 FR đã hủy ở SRS v1.2 | Chờ duyệt khi đóng băng 21/11 |
| 19/11/2026 | 1.3.0 | PR #1 (trước khi đóng băng) | Tách `QuoteRequestInput` thành `QuoteRequestCreateInput` (bắt buộc `title`, không có `version`) cho `createQuoteRequest` và `QuoteRequestUpdateInput` (mọi trường nội dung tùy chọn, bắt buộc `version`) cho `updateQuoteRequest`. Thân JSON hợp lệ không đổi với tạo nháp; với sửa, `version` thành bắt buộc như design §5 đã quy định. Chưa có code nào dùng nên tăng bản phụ | FR-RFQ-01, 02, 08 | Chờ duyệt khi đóng băng 21/11 |
| 19/11/2026 | 1.2.0 | PR #1 (trước khi đóng băng) | Cộng thêm: `BatchTrace.showroom` có `id`, `latitude`, `longitude` (vắng mặt cùng điều kiện với `slug`). Sửa mô tả `ShowroomRef.id`. Thêm `FR-NTF-01` vào `x-fr` của 7 operation có phát thông báo (`registerArtisan`, `resubmitArtisanProfile`, `approveArtisanProfile`, `rejectArtisanProfile`, `lockUser`, `cancelQuoteRequest`, `adminCancelQuoteRequest`). §3.3 thêm `media.claim` / `media.release` | FR-QR-03, FR-SHOW-01 … 03, FR-NTF-01 | Chờ duyệt khi đóng băng 21/11 |
| 21/11/2026 | 1.4.0 | PR #31 (sau đóng băng) | Cộng thêm: `MyShowroom.collectionProductIds` (tùy chọn, id sản phẩm Công khai theo thứ tự bộ sưu tập). Trước đó `setShowroomCollection` bắt buộc gửi `collectionOrder` đầy đủ nhưng không operation nào trả thứ tự đã lưu, nên web không mở lại được thứ tự cũ và sẽ ghi đè nó. Chỉ module SHOW (Trí) phải sửa theo | FR-SHOW-10 | Thắng, Huy |
| 10/12/2026 | 1.5.0 | PR #155 (sau đóng băng) | Cộng thêm: `cancelQuoteRequest` khai báo `ERR-RFQ-06` (HTTP 409 đã có) khi trạng thái yêu cầu không thuộc Sent / Bidding; không đổi request/response thành công | FR-RFQ-09, ERR-RFQ-06 | Chờ duyệt: Trí, Thắng |

#### 13.1.1. Lệch đã biết, chưa sửa (ghi 23/12/2026)

Hai chỗ mô tả trong `openapi.yaml` 1.5.0 không khớp code. Hợp đồng đóng băng và cả hai không đổi hình dạng dữ liệu, nên nhóm chỉ ghi lại. Nếu có PR `contract:` sau này thì sửa luôn.

| Operation | Hợp đồng ghi | Code làm | Cách sửa ở lần đổi hợp đồng tới |
|---|---|---|---|
| `unlinkAllotmentBatch` | `x-errors: [ERR-RFQ-15, ERR-RFQ-17, ERR-RFQ-21, ERR-BATCH-09]` | Dùng chung `lockOwnedBatchForAllotment` với `linkAllotmentBatch`, nên gỡ lô của hộ khác trả `ERR-RFQ-19` (`rfq.service.ts`) | Thêm `ERR-RFQ-19` vào `x-errors` |
| `listRequestBids` | Mô tả: "Buyer khác, Artisan, Admin gọi đều nhận ERR-RFQ-15" | `x-roles: [BUYER]`, nên Artisan và Admin bị chặn ở middleware với `ERR-AUTH-03` (theo §4.2); chỉ Buyer khác nhận `ERR-RFQ-15` | Sửa mô tả: "Buyer khác nhận ERR-RFQ-15; vai trò khác nhận ERR-AUTH-03" |

---

## 14. Quyết định kiến trúc (ADR)

### ADR-01 · Nguyên khối chia module, 4 lớp trong mỗi module

| | |
|---|---|
| Bối cảnh | 3 dev code song song trong 3 tuần; tech stack đã chốt một API Express; quy mô demo khoảng 20 người dùng đồng thời |
| Quyết định | Một tiến trình API; mã chia theo 13 module trùng bảng module ở `CLAUDE.md`; mỗi module đi qua route → controller → service → repository; module chỉ gọi nhau qua `index.ts` (mục 3.3) |
| Phương án bị loại | (a) Chia theo lớp kỹ thuật (`controllers/`, `services/` chung): ba người sửa chung thư mục, dễ xung đột. (b) Microservice: thừa cho quy mô này, mất transaction xuyên module mà luồng chốt và khóa tài khoản cần |
| Hệ quả | Thao tác xuyên module (khóa tài khoản rút báo giá, chốt sinh thông báo) chạy trong một transaction. Cần giữ kỷ luật không import thẳng repository của module khác |

### ADR-02 · Access token JWT ngắn hạn + refresh token trong cookie, có bảng phiên

| | |
|---|---|
| Bối cảnh | Stack chốt JWT. SRS yêu cầu: hết hạn sau 7 ngày không hoạt động, đăng xuất hủy phiên ngay ở máy chủ, khóa tài khoản / đổi mật khẩu vô hiệu phiên trong ≤ 1 phút, thông tin phiên không đọc được bởi mã bên thứ ba (FR-AUTH-04, NFR-06.4, 06.5) |
| Quyết định | Access token JWT 15 phút giữ trong bộ nhớ web; refresh token ngẫu nhiên trong cookie HttpOnly, lưu băm ở bảng `Session`, trượt 7 ngày, xoay vòng; mỗi request kiểm tra `auth:session:{sid}` và ảnh chụp quyền `auth:user:{userId}` trong Redis (mục 4.1) |
| Phương án bị loại | (a) JWT dài hạn không trạng thái: không thu hồi được. (b) JWT trong `localStorage`: lộ khi có XSS. (c) Chỉ dùng session cookie cho mọi request: phải thêm chống CSRF cho toàn bộ API và không dùng JWT như stack đã chốt |
| Hệ quả | Mỗi request tốn 1–2 lệnh Redis. Tải lại trang phải gọi `refreshSession`. Ảnh kín không dùng được thẻ `img` thường (xem ADR-05). "7 ngày không hoạt động" có sai số ≤ 15 phút (OI-DES-02) |

### ADR-03 · Dòng `QuoteRequest` làm khóa tuần tự; optimistic `version` cho phần còn lại

| | |
|---|---|
| Bối cảnh | FR-RFQ-14 yêu cầu mọi thao tác ghi trên cùng một yêu cầu được xử lý lần lượt, kiểm tra lại điều kiện trên dữ liệu mới nhất, đúng một bên thắng trong 12 cặp xung đột |
| Quyết định | `SELECT … FOR UPDATE` trên dòng `QuoteRequest` ở đầu mọi transaction ghi của RFQ / BID / phần việc; thứ tự lấy khóa cố định; `READ COMMITTED`. Form sửa nội dung khác dùng cột `version`. Riêng thao tác chốt mang `seenVersion` của từng báo giá (BRULE-34) |
| Phương án bị loại | (a) Chỉ optimistic `version` trên yêu cầu: chốt phải kiểm tra nhiều báo giá, nhiều bên cùng thử lại, khó chứng minh Q1. (b) `SERIALIZABLE`: phải viết vòng thử lại ở mọi nơi, lỗi `40001` khó ánh xạ sang mã ERR cụ thể. (c) Khóa phân tán bằng Redis: thêm điểm hỏng, không cùng số phận với transaction. (d) Advisory lock theo id: tương đương nhưng kém hiển nhiên hơn khóa dòng |
| Hệ quả | Thao tác trên cùng một yêu cầu xếp hàng (transaction ngắn, chốt 20 báo giá ≤ 2 giây theo NFR-01.3); yêu cầu khác nhau không chặn nhau. Mọi dev phải dùng `withRequestLock`, không tự mở transaction cho luồng báo giá |

### ADR-04 · Hết hạn bằng job 5 phút kết hợp kiểm tra khi truy cập

| | |
|---|---|
| Bối cảnh | FR-RFQ-11: chu kỳ ≤ 15 phút **và** kiểm tra ngay khi có thao tác |
| Quyết định | Job `setInterval` 5 phút trong tiến trình `api` có khóa Redis; `applyExpiryIfDue` ở đầu mọi thao tác trên yêu cầu; dùng chung một hàm chuyển trạng thái (mục 6) |
| Phương án bị loại | Chỉ job; chỉ kiểm tra khi truy cập; hàng đợi hẹn giờ; `pg_cron` (thêm extension, nghiệp vụ nằm ngoài mã TypeScript) |
| Hệ quả | Không thêm thư viện. Tiến trình `api` vừa phục vụ HTTP vừa chạy job: chấp nhận được ở quy mô demo |

### ADR-05 · Xử lý ảnh đồng bộ; tệp kín phục vụ qua API có kiểm tra quyền

| | |
|---|---|
| Bối cảnh | FR-MEDIA-01 … 03 cần kết quả theo từng tệp và ảnh xem trước ngay; FR-MEDIA-08 cấm "biết địa chỉ là xem được" |
| Quyết định | Sharp chạy trong request tải lên (mục 7.6). Ảnh công khai phục vụ tĩnh, cache 1 năm. Tệp kín chỉ qua `getProtectedMedia` với Bearer token; web dùng `fetch` → blob |
| Phương án bị loại | (a) Hàng đợi + worker: thêm hạ tầng và trạng thái trung gian. (b) URL có chữ ký ngắn hạn cho tệp kín: trong thời hạn chữ ký, ai có địa chỉ cũng xem được, trái FR-MEDIA-08 (1). (c) Cookie phiên cho đường dẫn ảnh: mở rộng phạm vi cookie ra ngoài `/api/v1/auth`, kéo theo yêu cầu chống CSRF |
| Hệ quả | Request tải lên có thể dài tới 30 giây. Web cần thành phần `ProtectedImage` và phải giải phóng object URL. Ảnh của tin tức luôn đi qua API vì tin có thể chuyển Nháp → Đã đăng (hoặc bị xóa) sau khi tải ảnh |

### ADR-06 · Mã lô ngẫu nhiên do máy chủ cấp; ảnh QR do web dựng

| | |
|---|---|
| Bối cảnh | FR-BATCH-01: mã lô duy nhất, đọc và gõ lại được, ≤ 16 ký tự. FR-QR-01: QR chỉ chứa URL công khai, cố định suốt vòng đời. Thư viện `qrcode` được chốt ở phía frontend |
| Quyết định | Mã `CS-XXXXX-XXXXX` sinh ngẫu nhiên ở máy chủ trong transaction tạo lô; URL `{PUBLIC_BASE_URL}/lo/{code}`; web dựng và xuất PNG từ `publicUrl` (mục 8) |
| Phương án bị loại | (a) Mã tuần tự (`LO-000123`): đoán được, lộ sản lượng của làng. (b) Dùng UUID làm mã: không gõ lại được. (c) Máy chủ dựng và lưu ảnh QR: thêm tệp phải quản lý dù ảnh là hàm thuần của URL |
| Hệ quả | Không có endpoint tải QR: FR-QR-02 được đáp ứng bằng `getMyBatch` + mã ở web. ERR-QR-02 là lỗi phía web |

### ADR-07 · Gắn tệp kiểu đa hình bằng một bảng `MediaAttachment`

| | |
|---|---|
| Bối cảnh | 9 loại đối tượng có danh sách ảnh có thứ tự; một ảnh có thể thuộc nhiều phiên bản báo giá (phiên bản mới giữ ảnh cũ) hoặc nhiều lần nộp hồ sơ |
| Quyết định | Một bảng `MediaAttachment(mediaId, ownerType, ownerId, position, alt)`; ảnh đơn (ảnh bìa, chân dung, ảnh chứng nhận) dùng khóa ngoại trực tiếp. Module MEDIA cung cấp `attach / detachAll / listFor` |
| Phương án bị loại | 9 bảng nối riêng có khóa ngoại: toàn vẹn tham chiếu tốt hơn nhưng thêm 9 model, mỗi module phải tự viết lại logic thứ tự / giới hạn / kiểm tra ERR-MEDIA-10 |
| Hệ quả | `ownerId` không có khóa ngoại: service của module sở hữu **phải** gọi `media.detachAll` khi xóa đối tượng; không dùng được `include` của Prisma mà dùng `media.listFor` (nạp theo lô, tránh N+1) |

### ADR-08 · Ràng buộc duy nhất của CCCD bằng cột `activeNationalId`

| | |
|---|---|
| Bối cảnh | BRULE-06: CCCD duy nhất trong các hồ sơ Chờ duyệt / Đã duyệt; hồ sơ Từ chối giải phóng CCCD; hai đăng ký đồng thời chỉ một thành công. Prisma không khai báo được unique index có điều kiện |
| Quyết định | `ArtisanProfile.activeNationalId` (`@unique`, cho phép NULL) bằng `nationalId` khi PENDING / APPROVED và NULL khi REJECTED. CCCD của Admin ở `User.adminNationalId` (`@unique`) |
| Phương án bị loại | (a) Partial unique index viết tay trong migration: `schema.prisma` không thể hiện được ràng buộc, dễ lệch. (b) Kiểm tra bằng truy vấn trước khi chèn: không an toàn khi đồng thời |
| Hệ quả | Service phải cập nhật `activeNationalId` cùng lúc với `status` (A4, A5). CCCD lưu dạng rõ trong DB, chỉ `getArtisanProfile` trả đủ 12 số (OI-DES-03) |

### ADR-09 · Thông báo chèn trong transaction, web polling 30 giây

| | |
|---|---|
| Bối cảnh | FR-NTF-01: thông báo khi và chỉ khi sự kiện thành công; người nhận thấy trong ≤ 60 giây; SRS không yêu cầu realtime |
| Quyết định | Chèn `Notification` trong transaction của sự kiện; web polling bộ đếm 30 giây và khi chuyển trang (mục 11.2) |
| Phương án bị loại | WebSocket / SSE: thêm kết nối dài và xử lý xác thực riêng, lợi ích nhỏ so với ngưỡng 60 giây. Phát thông báo sau commit qua hàng đợi: có thể mất thông báo khi tiến trình dừng giữa chừng |
| Hệ quả | Trễ tối đa khoảng 30 giây. Transaction nghiệp vụ dài thêm vài lệnh `INSERT` (NTF-01 tới tối đa 50 hộ: một lệnh `createMany`) |

### ADR-10 · Cache theo TTL 30 giây, chỉ cho nội dung công khai

| | |
|---|---|
| Bối cảnh | NFR-01.1 (trang danh sách ≤ 3 giây), NFR-01.4 (trễ ≤ 60 giây), NFR-08.2 (không cache dùng chung phản hồi phụ thuộc người xem) |
| Quyết định | Cache-aside trong Redis, TTL ≤ 30 giây (cộng `max-age=30` ở trình duyệt thành ≤ 60 giây, v1.6), chỉ cho phản hồi giống nhau với mọi người xem; xóa chủ động là tối ưu thêm (mục 9.2) |
| Phương án bị loại | Cache theo từng người dùng: nguy cơ lộ dữ liệu kín khi sai key. Vô hiệu hóa chính xác theo sự kiện không có TTL: nhiều điểm phải nhớ xóa, sai một chỗ là dữ liệu cũ mãi |
| Hệ quả | Dữ liệu công khai có thể cũ tối đa 60 giây (đúng mức SRS cho phép). Mọi dữ liệu kín luôn đọc từ DB |

### ADR-11 · Quy ước dữ liệu: UUID, thời điểm UTC, ngày lịch Việt Nam, tiền số nguyên

| | |
|---|---|
| Bối cảnh | Cần một quy ước thống nhất giữa DB và API để ba người không tự chọn |
| Quyết định | Khóa chính UUID v4 (không lộ số lượng, không dò tuần tự). Thời điểm `timestamptz` / ISO 8601 UTC. Ngày lịch `date` / `YYYY-MM-DD` giờ Việt Nam; mọi phép so sánh hạn dùng đồng hồ máy chủ. Tiền `Int` (≤ 10⁹) hoặc `BigInt` (`budget`). Tên trường API trùng tên field Prisma |
| Phương án bị loại | Khóa tự tăng: lộ thứ tự và số lượng, dễ dò. Lưu ngày giờ theo giờ địa phương: sai khi máy chủ đặt múi giờ khác |
| Hệ quả | Trường chỉ có ở API (suy diễn hoặc chỉ dùng khi nhập): `totalAmount`, `isLate`, `isOverdue`, `isOpenNow`, `isAcceptingBids`, `isMatch`, `hasMyBid`, `batchCount`, `milestoneCount`, `nationalIdMasked`, `excerpt`, `publicUrl`, `viewerClass`, `allowedActions`, `missingForPublish`, `buyerName`, `buyerContact`, `artisan`, `seenVersion`, `baseVersion`, cùng các mảng `images`, `sampleImages`, `gallery`, `workshopImages`, `certificateImages`, `attachmentIds` (đều lấy từ `MediaAttachment`). `BigInt` phải đổi sang số trước khi trả JSON |

### ADR-12 · Công cụ ngoài danh sách tech stack

| | |
|---|---|
| Bối cảnh | `CLAUDE.md` yêu cầu ghi ADR khi thêm thư viện; cần công cụ kiểm thử và giữ web khớp hợp đồng |
| Quyết định | Ghim **Prisma 6.x** (cú pháp `datasource url` trong `schema.prisma`). Kiểm thử: **Vitest + Supertest**. Sinh kiểu TypeScript cho web bằng **openapi-typescript** (chỉ là devDependency, không có mã chạy). Bảo mật HTTP: `helmet`, `cookie-parser`, `cors`. Không thêm thư viện quản lý state, hàng đợi, ORM khác, thư viện realtime |
| Phương án bị loại | Jest (cấu hình TypeScript / ESM nặng hơn); viết tay kiểu ở web (lệch hợp đồng); `node-cron` (thay bằng `setInterval`); `file-type` (Sharp và 5 byte đầu là đủ) |
| Hệ quả | Sau mỗi thay đổi hợp đồng phải chạy lại lệnh sinh kiểu |

### ADR-13 · Tìm kiếm và sắp xếp tiếng Việt

| | |
|---|---|
| Bối cảnh | FR-PROD-08: tìm không phân biệt hoa thường và dấu, khớp mọi từ. FR-SHOW-09: danh bạ theo bảng chữ cái tiếng Việt |
| Quyết định | Lưu `Product.nameNormalized` (chữ thường, bỏ dấu, `đ → d`, do service tính khi ghi); tìm bằng `nameNormalized LIKE '%từ%'` cho từng từ, nối bằng VÀ. Danh bạ dùng SQL thô `ORDER BY name COLLATE "vi-x-icu"` (image `postgres:16` có ICU) |
| Phương án bị loại | Extension `unaccent` + full-text search: phải cấu hình thêm cho DB, quá mức với 500 sản phẩm. Sắp xếp ở tầng ứng dụng: phá phân trang |
| Hệ quả | Quét tuần tự khi tìm kiếm (chấp nhận ở 500 dòng). Đổi tên sản phẩm phải tính lại `nameNormalized` |

### ADR-14 · Tám mã HTTP và tiền tố `/me`, `/admin`

| | |
|---|---|
| Bối cảnh | 121 mã ERR cần ánh xạ nhất quán; SRS yêu cầu đối tượng kín trả "không tìm thấy" thay vì "không có quyền" |
| Quyết định | Bảng cố định ERR → HTTP ở mục 10.2 (400, 401, 403, 404, 409, 413, 429, 500). Tài nguyên của chính người gọi nằm dưới `/me`, chức năng quản trị dưới `/admin`, mỗi dòng chuyển trạng thái một operation `POST …/{động từ}` |
| Phương án bị loại | Thêm 422 cho luật nghiệp vụ: ranh giới với 400 / 409 gây tranh cãi, không giúp gì cho web vì web rẽ nhánh theo `code`. Một `PATCH status` chung cho mọi chuyển trạng thái: khó gắn quyền, khóa và mã lỗi riêng cho từng dòng ST |
| Hệ quả | Web xử lý lỗi theo `code`, không theo mã HTTP. Phân quyền theo tiền tố dễ rà soát |

### ADR-15 · Nhóm bộ lọc của sàn và yêu cầu Bidding đã quá hạn

| | |
|---|---|
| Trạng thái | **Đã xác nhận** (Huy, review PR #1, 19/11/2026) |
| Bối cảnh | FR-RFQ-06 có 4 lựa chọn lọc nhưng không nêu yêu cầu Bidding đã quá hạn nhận báo giá (chưa chốt, còn chờ tối đa 7 ngày) thuộc nhóm nào |
| Quyết định | Query `state`: `OPEN` = Sent / Bidding còn hạn · `IN_PROGRESS` = Accepted, In Production · `CLOSED` = Delivered, Expired, Cancelled do Buyer hủy · `ALL` = mọi yêu cầu trên sàn. Yêu cầu Bidding quá hạn chỉ xuất hiện ở `ALL` (và ở "Yêu cầu của tôi", "Báo giá của tôi") |
| Phương án bị loại | Xếp vào `OPEN` (trái định nghĩa "Đang nhận báo giá" của FR-RFQ-06 (2)); xếp vào `CLOSED` (yêu cầu chưa kết thúc) |
| Hệ quả | Nhóm đã xác nhận (đóng OI-DES-01). Web hiện nhãn "Đã hết hạn nhận báo giá – chờ Buyer chốt" cho yêu cầu này. Đổi cách xếp chỉ sửa một điều kiện trong repository, không đổi hợp đồng |

### ADR-16 · three.js cho khối "Cấu tạo chiếc quạt" ở trang chủ

| | |
|---|---|
| Trạng thái | **Đã duyệt** (Trí đề xuất; Thắng và Huy duyệt trong review PR #133, 10/12/2026) |
| Bối cảnh | Trang chủ cần một mô hình quạt 3D tự xoay, xếp nếp thật, có ánh sáng và bóng đổ để giới thiệu cấu tạo quạt Chàng Sơn (nan tre, giấy bồi, tranh vẽ, đinh chốt). Bản dựng bằng CSS 3D chỉ có các mặt phẳng chồng lên nhau, trông phẳng và không tự nhiên |
| Quyết định | Dùng **three.js 0.187** (WebGL) với `OrbitControls` và `RoomEnvironment` từ `three/examples`. Hình học nếp gấp và texture (canvas 2D) tự sinh trong code, không tải model hay ảnh ngoài. Toàn bộ nằm trong `features/home/fan3d/`; chunk chứa three.js chỉ được tải khi khối cách màn hình 400 px (`React.lazy` + `IntersectionObserver`), vòng render dừng khi khối ra khỏi màn hình. **Trang truy xuất QR (SCR-06):** "hộ chiếu chiếc quạt" mặc định là quạt SVG (`TraceFan`); bản 3D chỉ tải trên màn ≥ 1024 px có chuột (`pointer: fine`), sau sự kiện `load` và khi trình duyệt rảnh (`requestIdleCallback`). Điện thoại quét QR (K2, NFR-01.2) không tải chunk three.js |
| Phương án bị loại | CSS 3D (không có khối, ánh sáng, bóng). `@react-three/fiber` / `drei` (thêm hai thư viện nữa, không cần cho một cảnh tĩnh). Model glTF dựng sẵn (phải có công cụ 3D, khó chỉnh nếp quạt theo thanh trượt) |
| Hệ quả | Thêm khoảng 160 KB gzip (Thắng đo khi gộp thử chuỗi PR) vào một chunk riêng (`FanStudio`), không nằm trên đường tải hero nên không ảnh hưởng LCP trang chủ. Trình duyệt không có WebGL thấy dòng thông báo thay cho mô hình. Tắt hiệu ứng chuyển động trong hệ điều hành thì quạt không tự xoay, không chạy hoạt cảnh mở quạt |

---

## 15. Ma trận truy vết FR → operation → entity

Cột Operation ghi `operationId` trong `openapi.yaml`. "(web)" = hiện thực ở phía frontend, không có endpoint riêng. "(hệ thống)" = hàm nội bộ chạy bên trong các operation khác.

### 15.1. AUTH, ADM, NEWS, MAP, NTF (Thắng)

| FR | Mức | Operation | Entity chính |
|---|---|---|---|
| FR-AUTH-01 | Must | `registerBuyer` | User, Session |
| FR-AUTH-02 | Must | `login` | User, Session |
| FR-AUTH-03 | Should | `login` (bộ đếm Redis, mục 9.3) | – |
| FR-AUTH-04 | Must | `logout`, `refreshSession` | Session |
| FR-AUTH-05 | Must | (hệ thống) middleware mục 4.2 trên mọi operation; `getMe` | User, ArtisanProfile |
| FR-AUTH-06 | Must | (web) router giữ `returnTo` nội bộ rồi quay lại sau `login` / `registerBuyer`; **không có endpoint** | – |
| FR-AUTH-07 | Should | `getMe`, `updateMe` | User |
| FR-AUTH-08 | Should | `changePassword` | User, Session, AuditLog |
| FR-AUTH-09 | Đã hủy | – (SRS v1.2) | – |
| FR-AUTH-10 | Must | (seed) `prisma/seed/auth.seed.ts`; **không có endpoint** tạo Admin | User |
| FR-ADM-01 | Must | `registerArtisan` | User, ArtisanProfile, ArtisanProfileSubmission, MediaAsset, MediaAttachment, Notification |
| FR-ADM-02 | Must | `getMyArtisanProfile` | ArtisanProfile |
| FR-ADM-03 | Must | `listArtisanProfiles` | ArtisanProfile, User |
| FR-ADM-04 | Must | `getArtisanProfile` | ArtisanProfile, ArtisanProfileSubmission, MediaAttachment |
| FR-ADM-05 | Must | `approveArtisanProfile` | ArtisanProfile, ArtisanProfileSubmission, Showroom, AuditLog, Notification |
| FR-ADM-06 | Must | `rejectArtisanProfile` | ArtisanProfile, ArtisanProfileSubmission, AuditLog, Notification |
| FR-ADM-07 | Should | `resubmitArtisanProfile` | ArtisanProfile, ArtisanProfileSubmission, MediaAttachment, Notification |
| FR-ADM-08 | Should | `listUsers` | User, ArtisanProfile |
| FR-ADM-09 | Should | `lockUser` | User, Session, Bid, QuoteRequest, StatusHistory, AuditLog, Notification |
| FR-ADM-10 | Should | `unlockUser` | User, AuditLog |
| FR-ADM-11 | Should | `createArtisanByAdmin`, `changePassword` | User, ArtisanProfile, ArtisanProfileSubmission, Showroom, AuditLog |
| FR-ADM-12 | Must | (hệ thống) `adm.audit` trong mọi operation có `FR-ADM-12` ở `x-fr`; `listAuditLogs` | AuditLog |
| FR-ADM-13 | Should | `listAuditLogs` | AuditLog |
| FR-ADM-14 | Đã hủy | – (SRS v1.2) | – |
| FR-ADM-15 | Đã hủy | – (SRS v1.2) | – |
| FR-NEWS-01 | Must | `createNews`, `listNewsAdmin` | News, MediaAttachment, AuditLog |
| FR-NEWS-02 | Must | `updateNews`, `getNewsAdmin`, `listNewsAdmin` | News, MediaAttachment, AuditLog |
| FR-NEWS-03 | Must | `deleteNews` | News, AuditLog |
| FR-NEWS-04 | Must | `listNews` | News |
| FR-NEWS-05 | Must | `getNews` | News, MediaAttachment |
| FR-NEWS-06 | Should | `setNewsPin` | News, AuditLog |
| FR-NEWS-07 | Đã hủy | – (SRS v1.2) | – |
| FR-MAP-01 | Must | `listMapWorkshops`, `getMapConfig` | Showroom, User, OpeningHour, Category |
| FR-MAP-02 | Must | `listMapWorkshops` | Showroom, OpeningHour |
| FR-MAP-03 | Must | `listMapWorkshops` (`isOpenNow`) + (web) `shared/lib/openingHours.ts` tính lại mỗi 60 giây | OpeningHour |
| FR-MAP-04 | Must | `listMapWorkshops` | Showroom, Category |
| FR-MAP-05 | Đã hủy | – (SRS v1.2) | – |
| FR-SHOW-11 | Must | `getHome` | Showroom, Product, News, QuoteRequest |
| FR-NTF-01 | Must | (hệ thống) `ntf.notify` trong mọi operation có `FR-NTF-01` ở `x-fr` và job `expireQuoteRequests` (NTF-10); `listNotifications` | Notification |
| FR-NTF-02 | Must | `listNotifications`, `getUnreadNotificationCount` | Notification |
| FR-NTF-03 | Must | `markNotificationRead` | Notification |
| FR-NTF-04 | Should | `markNotificationRead`, `markAllNotificationsRead` | Notification |
| FR-NTF-05 | Đã hủy | – (SRS v1.2) | – |

### 15.2. SHOW, PROD, BATCH, QR, MEDIA (Trí)

| FR | Mức | Operation | Entity chính |
|---|---|---|---|
| FR-SHOW-01 | Must | `getMyShowroom`, `updateMyShowroom` | Showroom, ShowroomArtisan, MediaAsset |
| FR-SHOW-02 | Must | `addShowroomCertificate`, `updateShowroomCertificate`, `deleteShowroomCertificate` | Certificate |
| FR-SHOW-03 | Must | `setShowroomGallery` | MediaAttachment |
| FR-SHOW-04 | Must | `setShowroomSpecialties` | Showroom ↔ Category, ProcessStage |
| FR-SHOW-05 | Must | `setShowroomLocation`, `getMapConfig` | Showroom |
| FR-SHOW-06 | Must | `setShowroomOpeningHours` | OpeningHour, Showroom |
| FR-SHOW-07 | Must | `publishShowroom`, `getMyShowroom` | Showroom |
| FR-SHOW-08 | Must | `getShowroom` | Showroom, ShowroomArtisan, Certificate, OpeningHour, Product, Batch, MediaAttachment |
| FR-SHOW-09 | Must | `listShowrooms` | Showroom, User, Category, ProcessStage |
| FR-SHOW-10 | Should | `setShowroomCollection` | Product |
| FR-PROD-01 | Must | `listCategories`, `listProcessStages` | Category, ProcessStage |
| FR-PROD-02 | Must | `createProduct` | Product, MediaAttachment |
| FR-PROD-03 | Must | `updateProduct` | Product, MediaAttachment |
| FR-PROD-04 | Must | `deleteProduct` | Product, QuoteRequest (`referenceProductId` → NULL) |
| FR-PROD-05 | Must | `listMyProducts`, `getMyProduct` | Product, Batch |
| FR-PROD-06 | Must | `listProducts` | Product, Showroom, User, Category |
| FR-PROD-07 | Must | `getProduct` (không tồn tại operation mua hàng nào) | Product, Showroom, Batch, MediaAttachment |
| FR-PROD-08 | Should | `listProducts` (`q`, `sort`) | Product |
| FR-PROD-09 | Đã hủy | – (SRS v1.2) | – |
| FR-BATCH-01 | Must | `createBatch` | Batch, Product |
| FR-BATCH-02 | Must | `listMyBatches`, `getMyBatch` | Batch, BatchMilestone, AllotmentBatch |
| FR-BATCH-03 | Must | `updateBatch`, `deleteBatch` | Batch |
| FR-BATCH-04 | Must | `addBatchMilestone` | BatchMilestone, MediaAttachment |
| FR-BATCH-05 | Must | `updateBatchMilestone`, `deleteBatchMilestone` | BatchMilestone, MediaAttachment |
| FR-BATCH-06 | Must | `listProcessStages`, `addBatchMilestone`, `updateBatchMilestone` | ProcessStage, BatchMilestone |
| FR-BATCH-07 | Should | `completeBatch` | Batch |
| FR-BATCH-08 | Đã hủy | – (SRS v1.2) | – |
| FR-BATCH-09 | Đã hủy | – (SRS v1.2) | – |
| FR-QR-01 | Must | `createBatch` (cấp `code`), `getMyBatch` (`publicUrl`) | Batch |
| FR-QR-02 | Must | `getMyBatch` + (web) dựng và tải PNG bằng `qrcode` | Batch |
| FR-QR-03 | Must | `getBatchTrace` | Batch, BatchMilestone, Product, Showroom, Certificate, MediaAttachment |
| FR-QR-04 | Must | `getBatchTrace` | Batch, Product, Showroom, User |
| FR-QR-05 | Should | `getShowroom`, `getProduct` (`recentBatches`) | Batch |
| FR-MEDIA-01 | Must | `uploadMedia` | MediaAsset |
| FR-MEDIA-02 | Must | `uploadMedia` | MediaAsset |
| FR-MEDIA-03 | Must | `uploadMedia` | MediaAsset |
| FR-MEDIA-04 | Must | `deleteUnattachedMedia`; mọi operation lưu form nhận mảng `MediaInput` (`createProduct`, `updateProduct`, `setShowroomGallery` …) | MediaAttachment |
| FR-MEDIA-05 | Must | Schema `ImageRef` (`urls.thumb / medium / large`) trong `listProducts` và mọi danh sách + (web) `ImageFrame` tải lười | MediaAsset |
| FR-MEDIA-06 | Should | `uploadMedia` (context `RFQ_ATTACHMENT`), `createQuoteRequest`, `updateQuoteRequest` | MediaAsset, MediaAttachment |
| FR-MEDIA-07 | Đã hủy | – (SRS v1.2) | – |
| FR-MEDIA-08 | Must | `getProtectedMedia` | MediaAsset, MediaAttachment |
| FR-MEDIA-09 | Must | (web) bộ thành phần dùng chung ở `shared/ui`; **không có endpoint** | – |

### 15.3. RFQ, BID (Huy)

| FR | Mức | Operation | Entity chính |
|---|---|---|---|
| FR-RFQ-01 | Must | `createQuoteRequest` | QuoteRequest, MediaAttachment, StatusHistory |
| FR-RFQ-02 | Must | `updateQuoteRequest`, `deleteQuoteRequest` | QuoteRequest |
| FR-RFQ-03 | Should | `getProduct` + `createQuoteRequest` (`referenceProductId`) | QuoteRequest, Product |
| FR-RFQ-04 | Must | `publishQuoteRequest` | QuoteRequest, StatusHistory |
| FR-RFQ-05 | Must | `publishQuoteRequest` (NTF-01), `listQuoteRequests` (`isMatch`) | QuoteRequest, Showroom, Notification |
| FR-RFQ-06 | Must | `listQuoteRequests` | QuoteRequest |
| FR-RFQ-07 | Must | `getQuoteRequest` | QuoteRequest, Bid, MediaAttachment |
| FR-RFQ-08 | Must | `updateQuoteRequest` | QuoteRequest |
| FR-RFQ-09 | Must | `cancelQuoteRequest` (`ERR-RFQ-06` nếu trạng thái không hợp lệ) | QuoteRequest, Bid, StatusHistory, Notification |
| FR-RFQ-10 | Should | `adminCancelQuoteRequest` | QuoteRequest, Bid, StatusHistory, AuditLog, Notification |
| FR-RFQ-11 | Must | (hệ thống) job `expireQuoteRequests` + `applyExpiryIfDue` trong `getQuoteRequest` và mọi operation ghi của RFQ / BID | QuoteRequest, Bid, StatusHistory, Notification |
| FR-RFQ-12 | Must | `listMyQuoteRequests` | QuoteRequest, Message |
| FR-RFQ-13 | Must | `acceptBids` | QuoteRequest, Bid, BidVersion, Allotment, StatusHistory, Notification |
| FR-RFQ-14 | Must | (hệ thống) `withRequestLock` trong mọi operation ghi của RFQ / BID (mục 5) | QuoteRequest, Bid, Allotment |
| FR-RFQ-15 | Must | `startAllotment` | Allotment, QuoteRequest, StatusHistory, Notification |
| FR-RFQ-16 | Must | `addAllotmentProgress` | AllotmentProgress, Allotment |
| FR-RFQ-17 | Must | `linkAllotmentBatch`, `unlinkAllotmentBatch` | AllotmentBatch, Batch |
| FR-RFQ-18 | Must | `handOverAllotment` | Allotment, AllotmentProgress, StatusHistory, Notification |
| FR-RFQ-19 | Must | `confirmAllotmentDelivery` | Allotment, QuoteRequest, StatusHistory, Notification |
| FR-RFQ-20 | Must | (hệ thống) trong `startAllotment`, `confirmAllotmentDelivery` | QuoteRequest, StatusHistory |
| FR-RFQ-21 | Must | (hệ thống) trong mọi operation chuyển trạng thái; đọc qua `getQuoteRequestHistory` | StatusHistory |
| FR-RFQ-22 | Should | `getQuoteRequestHistory` | StatusHistory |
| FR-RFQ-23 | Must | `listDispatchBoard` | QuoteRequest, Allotment, AllotmentBatch |
| FR-RFQ-24 | Should | `adminGetClosedRequestBids`, `adminListBidMessages` | Bid, BidVersion, Allotment, Message, AuditLog |
| FR-RFQ-25 | Must | `listMyAllotments`, `getAllotment`, `listRequestAllotments` | Allotment, AllotmentProgress, AllotmentBatch |
| FR-RFQ-26 | Đã hủy | – (SRS v1.2) | – |
| FR-BID-01 | Must | `submitBid` | Bid, BidVersion, QuoteRequest, MediaAttachment, StatusHistory, Notification |
| FR-BID-02 | Must | `reviseBid` | BidVersion, Bid, StatusHistory, Notification |
| FR-BID-03 | Must | `withdrawBid` | Bid, QuoteRequest, StatusHistory, Notification |
| FR-BID-04 | Should | `resubmitBid` | Bid, BidVersion, QuoteRequest, StatusHistory, Notification |
| FR-BID-05 | Should | `getBid` (`versions`), `adminGetClosedRequestBids` | BidVersion, MediaAttachment |
| FR-BID-06 | Must | `listRequestBids` | Bid, BidVersion, Showroom |
| FR-BID-07 | Must | `listMyBids` | Bid, BidVersion, QuoteRequest |
| FR-BID-08 | Must | (hệ thống) `resolveViewerClass` + mapper trong `getQuoteRequest`, `getBid`, `listRequestBids`, `listBidMessages`, `getProtectedMedia` | Bid, BidVersion, Message |
| FR-BID-09 | Must | `sendBidMessage` | Message, MediaAttachment, Notification |
| FR-BID-10 | Must | `listBidMessages`, `adminListBidMessages` | Message |
| FR-BID-11 | Đã hủy | – (SRS v1.2) | – |
| FR-BID-12 | Should | `lockUser` → `bid.withdrawAllForLockedArtisan` | Bid, QuoteRequest, StatusHistory, Notification |
| FR-BID-13 | Must | `getAllotment`, `getBid`, `getQuoteRequest`, `adminGetClosedRequestBids` (`buyerContact`) | User, Bid |

### 15.4. Kết quả kiểm tra độ phủ

| Kiểm tra | Kết quả |
|---|---|
| FR mức Must có operation | 86 / 89. Ba FR còn lại không có endpoint do bản chất: FR-AUTH-06 (điều hướng ở web), FR-AUTH-10 (dữ liệu seed), FR-MEDIA-09 (quy tắc trình bày ở web) |
| FR mức Should | 23 / 23 có operation. Không còn FR mức Could; 12 FR đã hủy ở SRS v1.2 không có operation |
| Dòng chuyển trạng thái | 22 / 22 ST, 4 / 4 L (L4 đã hủy), 7 / 7 A đều có operation và có mô tả khóa ở mục 5.2 … 5.5 |
| Mã lỗi | 115 / 115 mã ERR còn hiệu lực của SRS v1.2 được ánh xạ ở mục 10.2: 112 mã do API trả, 3 mã phát sinh ở web. Mọi mã trong `x-errors` của một operation đều có mã HTTP tương ứng trong `responses` của operation đó |
| Tên trường | Tên trường API trùng tên field Prisma; danh sách trường chỉ có ở API ghi tại ADR-11 |

---

## 16. Open Issues

| ID | Loại | Vấn đề | Thiết kế hiện xử lý | Cần ai quyết | Hạn |
|---|---|---|---|---|---|
| OI-DES-01 | Diễn giải SRS | FR-RFQ-06 không nêu yêu cầu Bidding đã quá hạn nhận báo giá (chưa chốt) thuộc bộ lọc nào của sàn | **Đóng (19/11/2026):** Huy đồng ý phương án hiện tại: chỉ hiện ở "Tất cả" kèm nhãn "Đã hết hạn nhận báo giá – chờ Buyer chốt"; sau 7 ngày chưa chốt thì Expired và thuộc `CLOSED` (ADR-15) | Huy | – |
| OI-DES-02 | Diễn giải SRS | "7 ngày kể từ thao tác cuối" (FR-AUTH-04) được đo theo lần refresh gần nhất, sai số ≤ 15 phút | Chấp nhận sai số (ADR-02). Nếu cần chính xác: cập nhật `lastUsedAt` ở mỗi request (thêm 1 lệnh Redis) | Thắng | 21/11/2026 |
| OI-DES-03 | Bảo mật | Số CCCD lưu dạng rõ trong `ArtisanProfile`, `ArtisanProfileSubmission`, `User.adminNationalId` | Chấp nhận cho bản demo với số giả (NFR-08.3). Triển khai thật cần mã hóa cột và băm để so trùng | Thắng | Trước khi dùng dữ liệu thật |
| OI-DES-04 | Kiểm tra | Hai file hợp đồng cần qua `prisma validate` và `redocly lint` trước khi đóng băng | **Đóng (16/11/2026):** chạy trên Node 20.20.2: `npx prisma@6 validate` → hợp lệ; `npx @redocly/cli@1 lint` → hợp lệ, 1 cảnh báo `no-server-example.com` (server dev trỏ localhost, chấp nhận) | Thắng | – |
| OI-DES-05 | Phạm vi | Email cho FR-AUTH-09 và FR-NTF-05 cần thư viện gửi thư và máy chủ SMTP | **Đóng (v1.1):** cả hai FR đã hủy ở SRS v1.2; đã bỏ `requestPasswordReset` / `confirmPasswordReset` khỏi hợp đồng | Thắng | – |
| OI-DES-06 | Thiếu thông tin | ~~Tọa độ tâm làng Chàng Sơn (kế thừa OI-SRS-03) chưa xác minh~~ **Đã đóng 24/11/2026 (v1.7):** tâm làng là Đình Chàng Sơn 21.0346, 105.6054 (Google Maps, plus code 2JM4+V53). Giá trị cũ 21.02, 105.585 là khu chùa Tây Phương | Là biến môi trường `VILLAGE_CENTER_LAT / LNG`; `getMapConfig` trả cho web. Thắng tra trên OpenStreetMap khi seed | Thắng | 21/11/2026 |
| OI-DES-07 | Lệch nhỏ với SRS | FR-MEDIA-01 yêu cầu chỉ báo tiến trình theo từng tệp, nhưng một lần tải là một request | Tiến trình từng tệp được ước lượng từ tiến trình gửi của request (mục 7.6) | Trí | 21/11/2026 |
| OI-DES-08 | Lệch nhỏ với SRS | Với `registerArtisan`, một ảnh không đạt làm từ chối cả hồ sơ (không nhận riêng lẻ như FR-MEDIA-02) vì hồ sơ được tạo nguyên tử trong một thao tác (AS-SRS-20) | Trả 400 kèm `details.fields` chỉ đúng tệp lỗi; form giữ nguyên dữ liệu | Thắng, Trí | 21/11/2026 |
| OI-DES-09 | Khối lượng | 102 operation (v1.1): Thắng 35 · Trí 35 · Huy 32 (Huy ít operation hơn nhưng giữ toàn bộ state machine và kiểm thử đồng thời) | Bước Tasks ước lượng lại theo operation và ca kiểm thử | Cả nhóm | Bước 06 |

---

## 17. Đáp ứng tiêu chí chấm điểm (thêm ở v1.1)

Tiêu chí lấy từ `00-de-bai.md`; ánh xạ ở mức yêu cầu xem SRS §11.4. Bảng dưới chỉ ra **chỗ trong thiết kế / mã** chứng minh từng tiêu chí khi vấn đáp.

| # | Tiêu chí (hệ số) | Thiết kế đáp ứng |
|:-:|---|---|
| 1 | Chức năng (0,35) | 102 operation ở `openapi.yaml`; độ phủ FR ở §15.4 |
| 2 | Thiết kế: logic, dễ dùng (0,1) | State machine thực thi ở service (§5); `allowedActions` trong phản hồi để web chỉ hiện nút hợp lệ; quay lại đúng trang sau đăng nhập (FR-AUTH-06) |
| 3 | Giao diện (0,2) | §17.1 |
| 4 | Hiệu năng: AJAX, không tải lại, API JSON, cập nhật DOM (0,1) | SPA React + React Router (§3.2); mọi dữ liệu qua `shared/api/client.ts` (fetch, JSON); danh sách phân trang, ảnh thumbnail tải lười (§7); §17.2 |
| 5 | Phong cách lập trình (0,05) | ADR-01: module dọc, 4 lớp route → controller → service → repository; web tách `pages` / `components` / `api.ts` (§3.2); kiểu sinh từ hợp đồng (ADR-12); tên handler và hàm gọi API trùng `operationId` (§3) |
| 6 | Xử lý nhập liệu (0,05) | §17.3 |
| 7 | An ninh (0,05) | ADR-02 (JWT ngắn hạn + refresh token trong cookie `httpOnly`, bảng phiên); bcrypt; chuỗi middleware phân quyền và lọc dữ liệu theo lớp người xem (§4); `helmet`; HTTPS trên môi trường demo |
| 8 | Viết lại / định tuyến URL (0,05) | §17.2; nginx trả `index.html` cho mọi đường dẫn không phải `/api` hoặc `/media` để mở thẳng URL sâu; đường dẫn showroom theo slug, trang QR theo mã lô |
| 9 | CSDL hướng đối tượng, độc lập CSDL (0,05) | Prisma ORM (CON-05, ADR-12): model khai báo trong `schema.prisma`, truy vấn qua Prisma Client; SQL thuần chỉ ở chỗ cần `SELECT … FOR UPDATE` (ADR-03), gói trong repository |

### 17.1. Giao diện và nhận diện (NFR-18.1, NFR-18.2)

| Hạng mục | Thiết kế |
|---|---|
| Design token | Định nghĩa một lần trong `apps/web/tailwind.config.ts`: màu `brand` (chủ đạo), `accent` (nhấn), `paper` (nền giấy dó), `ink` (chữ), các màu trạng thái; 1–2 font hỗ trợ tiếng Việt; bán kính bo góc, bóng đổ. Mã giao diện chỉ dùng tên token, không ghi mã màu trực tiếp |
| Thành phần dùng chung | `shared/ui/` (§3.2) thêm: `Logo`, `FanPattern` (họa tiết nan quạt dạng SVG), `Skeleton`, `EmptyState`, `PageHeader`. Mọi danh sách có ba trạng thái: đang tải (khung xương), trống, lỗi |
| Người phụ trách | Trí (design system, theo `CLAUDE.md`); chi tiết màu, font, bố cục từng màn hình ở `05-ui-spec.md` |

### 17.2. Điều hướng không tải lại trang và URL (NFR-19.1 … NFR-19.3)

| Hạng mục | Thiết kế |
|---|---|
| Định tuyến | React Router: `router.tsx` gộp `routes.tsx` của từng feature, đường dẫn theo sitemap SRS 7.6; đã chốt `/lo/:code` (§8) và `/showroom/:slug` (QĐ §5), các đường dẫn còn lại chốt ở `05-ui-spec.md`. Route cuối `*` → trang "Không tìm thấy" |
| Trạng thái trên URL | Bộ lọc, trang, từ khóa của các danh sách lưu ở query string (`useSearchParams`), nên tải lại hoặc chia sẻ URL vẫn ra đúng kết quả |
| Tải dữ liệu | Mỗi màn hình gọi hàm trong `features/<mod>/api.ts` (fetch, JSON); chỉ phần dữ liệu thay đổi được vẽ lại. Gửi form, chốt báo giá, phân trang không tải lại trang |

### 17.3. Xử lý nhập liệu (NFR-20.1, NFR-20.2)

| Hạng mục | Thiết kế |
|---|---|
| Kiểm tra hợp lệ | Web dùng Zod (đã có trong tech stack) với cùng ràng buộc như `openapi.yaml` (độ dài, khoảng giá trị, định dạng); kiểm tra khi rời trường và khi gửi, hiển thị lỗi tại `FormField`. Máy chủ vẫn kiểm tra lại toàn bộ (ERR 400 kèm `details.fields`) |
| Tự chuyển đổi | `shared/lib/`: ô tiền VND tự thêm dấu chấm hàng nghìn khi gõ và gửi số nguyên; số điện thoại chỉ nhận chữ số, tối đa 10; cắt khoảng trắng đầu / cuối trước khi gửi |
| Gợi ý, tự điền | Gợi ý công đoạn từ `listProcessStages` khi ghi mốc (FR-BATCH-06); chọn tọa độ bằng cách bấm trên bản đồ (FR-SHOW-05); xem trước đường dẫn showroom sinh từ tên hộ (FR-SHOW-07); chọn ngày bằng ô lịch; (Should) tự điền yêu cầu từ sản phẩm mẫu (FR-RFQ-03), gợi ý khi tìm kiếm (FR-PROD-08) |
