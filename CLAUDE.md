# vCraft – Nhóm 7 (INT3306, Fall 2026)

Nền tảng "Triển lãm số" cho **làng quạt Chàng Sơn**. Mỗi hộ có một showroom, mỗi lô hàng có một QR để truy xuất nguồn gốc, mua sỉ qua sàn yêu cầu báo giá (báo giá kín). **Không bán lẻ.** Deadline: **14/12/2026**.

> **Đầu mỗi session: đọc `context.md`** (trạng thái, sprint hiện tại, quyết định đã chốt, chỉ mục dòng của tài liệu) trước khi mở tài liệu khác. Cuối session có thay đổi: cập nhật §2 và §8 của `context.md`.

## Quy trình Spec-Driven: nguồn sự thật theo thứ tự
| # | File | Nội dung |
|---|---|---|
| 00 | `docs/00-de-bai.md` | Đề bài của giảng viên. Có thẩm quyền cao nhất |
| 01 | `docs/01-quyet-dinh-nghiep-vu.md` | Các quyết định nghiệp vụ của nhóm, phân công, tech stack |
| 02 | `docs/02-BRD.md` | Yêu cầu nghiệp vụ: BO, BR, BRULE |
| 03 | `docs/03-SRS.md` | Yêu cầu phần mềm: UC, FR, SCR, ERR, NTF |
| 04 | `docs/04-design.md` | Kiến trúc và các quyết định thiết kế (ADR) |
| C | `docs/contracts/openapi.yaml`, `apps/api/prisma/schema.prisma` | **Hợp đồng** giữa 3 dev |
| 05 | `docs/05-ui-spec.md` | Đặc tả giao diện |
| 06 | `docs/06-tasks.md` | Danh sách task |

- **Khi viết tài liệu:** một bước chỉ đọc tài liệu của bước liền trước. Chỉ mở tài liệu ở các bước sớm hơn nữa khi cần truy vết.
- **Khi code một task:** đọc dòng task trong `06-tasks.md` (cả §6.5 "Đã có trong khung"), rồi FR trong `03-SRS.md`, operation trong `openapi.yaml`, model trong `schema.prisma`. Thứ tự đọc chi tiết và prompt mẫu ở `06-tasks.md` §10.
- Tài liệu đã *Approved* thì không sửa tùy tiện. Khi cần sửa: tăng version, ghi changelog, giữ nguyên các ID cũ.
- **Hợp đồng (openapi, schema) bị đóng băng sau 21/11.** Muốn đổi thì phải mở PR và được 2 người còn lại duyệt.

## Quy ước ID (ID cố định, không đánh số lại)
- BRD: `BO-xx`, `BR-xx`, `BRULE-xx`, `NFR-xx`, `AS-xx`, `CON-xx`, `RISK-xx`
- SRS: `UC-xx`, `FR-<MOD>-xx`, `SCR-xx`, `ERR-<MOD>-xx`, `NTF-xx`
- Task: `TASK-<MOD>-xx`
- Mã module (MOD), kèm người phụ trách:

| MOD | Module | Phụ trách |
|---|---|---|
| AUTH | Tài khoản, phân quyền | Thắng |
| ADM | Duyệt Artisan, audit log | Thắng |
| NEWS | Tin tức cộng đồng | Thắng |
| MAP | Bản đồ | Thắng |
| SYS | Lỗi dùng chung (`ERR-SYS-xx`), khung dự án | Thắng |
| SHOW | Showroom hộ | Trí |
| PROD | Sản phẩm | Trí |
| BATCH | Lô & nhật ký sản xuất | Trí |
| QR | Trang QR truy xuất | Trí |
| MEDIA | Upload & tối ưu ảnh | Trí |
| RFQ | Sàn yêu cầu báo giá, state machine | Huy |
| BID | Báo giá kín, bàn bạc | Huy |
| NTF | Thông báo | Thắng |

## Tech stack (đã chốt)
- **Frontend:** React 18, Vite, TypeScript, React Router, Tailwind, react-leaflet + OpenStreetMap, `qrcode`. (IndexedDB đã bỏ ở SRS v1.2.)
- **Backend:** Node.js 20 LTS, Express, TypeScript, Prisma, Zod, JWT + bcrypt, Multer + Sharp.
- **Dữ liệu và hạ tầng:** PostgreSQL 16 (transaction, `FOR UPDATE`, cột `version`), Redis (cache, rate-limit), Docker Compose.
- Không thêm thư viện hay framework lớn ngoài danh sách này nếu chưa ghi ADR vào `04-design.md`.

## Cấu trúc repo
```
apps/web     # frontend
apps/api     # backend (prisma/ ở đây)
docs/        # spec + contracts/
```

## Quy tắc khi làm việc
- Tài liệu viết bằng tiếng Việt. Code, tên biến, commit viết bằng tiếng Anh.
- Mỗi PR hoặc commit ghi ID task và FR liên quan, ví dụ `feat(rfq): accept bids [TASK-RFQ-07, FR-RFQ-05]`.
- Code phải bám đúng `openapi.yaml` và `schema.prisma`. Nếu thấy hợp đồng sai: dừng lại và báo, không tự sửa.
- **CSS của trang** (`apps/web/src/features/**/*.css`) vẫn nằm lại khi chuyển trang. Vì vậy mọi selector phải có một lớp `vc-`, và tên lớp gốc cùng tên `@keyframes` không được trùng giữa các file: đặt tiền tố theo thành phần (`vc-stall-hang`, không dùng `vc-hang`). Test `shared/ui/cssCollisions.test.ts` sẽ chặn vi phạm.
- **Tiết kiệm token:** ghi kết quả vào file, không in lại nội dung file ra chat. Trả lời ngắn. Không đọc hay khám phá các file nằm ngoài phạm vi task.

## Điều phối Codex (Claude điều phối, Codex code)
- **Claude:** lập kế hoạch, viết brief theo `tools/codex/brief-template.md` (task, FR, file được phép sửa, tiêu chí hoàn thành), giao cho Codex, review diff, chạy `format:check`/`typecheck`/`lint`/`test`, commit.
- **Codex:** code phần cơ bản đến trung bình (CRUD, Zod, UI, test), cả phần phức tạp khi brief đủ chặt. Luật của Codex ở `AGENTS.md`. Codex không commit, không sửa hợp đồng.
- **Sau review:** lỗi nhỏ, cục bộ thì Claude sửa luôn. Lỗi lớn hoặc lặp lại thì gửi brief sửa cho Codex.
- **Claude tự làm** phần cần tư duy logic cao nhất (state machine RFQ/BID, `FOR UPDATE`/`version`, auth/phân quyền).
- Chạy: `.\tools\codex\run-task.ps1 -TaskId TASK-PROD-02 -Brief <brief.md>`. Script tạo worktree `../vcraft-wt/<TASK>` trên nhánh `feat/<mod>-<TASK>`, log lưu ở `../vcraft-wt/_logs/<TASK>/`.
