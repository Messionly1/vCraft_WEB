# Đặc tả giao diện (UI Spec)

**Dự án vCraft – làng quạt Chàng Sơn · Nhóm 7**

| Mục | Nội dung |
|---|---|
| Mã tài liệu | `docs/05-ui-spec.md` |
| Phiên bản | 0.1 (khung) |
| Ngày | 19/11/2026 |
| Trạng thái | Draft. §1 do Thắng chốt (TASK-SYS-03); §2 … §5 do Trí viết (TASK-MEDIA-01, hạn 23/11) |
| Tài liệu nguồn | `docs/03-SRS.md` §7 (màn hình, sitemap), §9.5 (NFR-18 … 20) · `docs/04-design.md` §17 |

---

## 1. Bảng route (NFR-19.3, design §17.2)

Quy ước: đường dẫn tiếng Việt không dấu, `kebab-case`; khu vực Artisan `/xuong`, Buyer `/mua-si`, Admin `/quan-tri`. Bộ lọc, trang, từ khóa của danh sách nằm trong query string (`?page=2&categoryId=…`) để dán URL vào tab mới vẫn ra đúng kết quả. Cột "Quyền (web)" chỉ để điều hướng; máy chủ luôn kiểm tra lại. Route nằm trong `apps/web/src/features/<feature>/routes.tsx`; đổi đường dẫn thì sửa cả bảng này.

| SCR | Đường dẫn | Màn hình | Quyền (web) | Feature | Phụ trách | Task |
|---|---|---|---|---|---|---|
| SCR-01 | `/` | Trang chủ | Mọi người | `home` | Thắng | TASK-SHOW-05 |
| SCR-02 | `/showroom` | Danh bạ hộ | Mọi người | `show` | Trí | TASK-SHOW-03 |
| SCR-03 | `/showroom/:slug` | Showroom | Mọi người | `show` | Trí | TASK-SHOW-03 |
| SCR-04 | `/san-pham` | Danh sách sản phẩm | Mọi người | `prod` | Trí | TASK-PROD-03 |
| SCR-05 | `/san-pham/:productId` | Chi tiết sản phẩm | Mọi người | `prod` | Trí | TASK-PROD-03 |
| SCR-06 | `/lo/:code` | Trang QR của lô | Mọi người | `qr` | Trí | TASK-QR-01 |
| SCR-07 | `/ban-do` | Bản đồ làng nghề | Mọi người | `map` | Thắng | TASK-MAP-01 |
| SCR-08 | `/tin-tuc` | Danh sách tin tức | Mọi người | `news` | Thắng | TASK-NEWS-01 |
| SCR-09 | `/tin-tuc/:newsId` | Chi tiết tin | Mọi người | `news` | Thắng | TASK-NEWS-01 |
| SCR-10 | `/san-yeu-cau` | Sàn yêu cầu | Mọi người | `rfq` | Huy | TASK-RFQ-06 |
| SCR-11 | `/san-yeu-cau/:requestId` | Chi tiết yêu cầu | Mọi người | `rfq` | Huy | TASK-RFQ-06 |
| SCR-12 | `/dang-nhap` | Đăng nhập | Mọi người | `auth` | Thắng | TASK-AUTH-03 |
| SCR-13 | `/dang-ky` | Đăng ký Buyer | Mọi người | `auth` | Thắng | TASK-AUTH-03 |
| SCR-14 | `/dang-ky/nghe-nhan` | Đăng ký Artisan | Mọi người | `adm` | Thắng | TASK-ADM-02 |
| SCR-16 | `/tai-khoan` | Hồ sơ cá nhân | Đã đăng nhập | `auth` | Thắng | TASK-AUTH-04 |
| SCR-17 | `/thong-bao` | Thông báo | Đã đăng nhập | `ntf` | Thắng | TASK-NTF-02 |
| SCR-19 | `/xuong/ho-so` | Trạng thái hồ sơ | Artisan (mọi trạng thái hồ sơ) | `adm` | Thắng | TASK-ADM-02 |
| SCR-20 | `/xuong` | Bảng làm việc Artisan | Artisan Đã duyệt | `rfq` | Huy | TASK-RFQ-06 |
| SCR-21 | `/xuong/showroom` | Quản lý showroom | Artisan Đã duyệt | `show` | Trí | TASK-SHOW-02 |
| SCR-22 | `/xuong/san-pham` | Sản phẩm của tôi | Artisan Đã duyệt | `prod` | Trí | TASK-PROD-02 |
| SCR-23 | `/xuong/san-pham/moi` | Form sản phẩm (tạo) | Artisan Đã duyệt | `prod` | Trí | TASK-PROD-02 |
| SCR-23 | `/xuong/san-pham/:productId` | Form sản phẩm (sửa) | Artisan Đã duyệt | `prod` | Trí | TASK-PROD-02 |
| SCR-24 | `/xuong/lo` | Lô của tôi | Artisan Đã duyệt | `batch` | Trí | TASK-BATCH-02 |
| SCR-25 | `/xuong/lo/:batchId` | Chi tiết lô | Artisan Đã duyệt | `batch` | Trí | TASK-BATCH-02 |
| SCR-26 | `/xuong/lo/:batchId/moc/moi` | Form mốc nhật ký (thêm) | Artisan Đã duyệt | `batch` | Trí | TASK-BATCH-02 |
| SCR-26 | `/xuong/lo/:batchId/moc/:milestoneId` | Form mốc nhật ký (sửa) | Artisan Đã duyệt | `batch` | Trí | TASK-BATCH-02 |
| SCR-27 | `/xuong/bao-gia` | Báo giá của tôi | Artisan Đã duyệt | `bid` | Huy | TASK-BID-02 |
| SCR-28 | `/san-yeu-cau/:requestId/bao-gia` | Form báo giá (gửi) | Artisan Đã duyệt | `bid` | Huy | TASK-BID-02 |
| SCR-28 | `/xuong/bao-gia/:bidId/sua` | Form báo giá (sửa, gửi lại) | Artisan Đã duyệt | `bid` | Huy | TASK-BID-02 |
| SCR-29 | `/xuong/bao-gia/:bidId` | Chi tiết báo giá và bàn bạc (Artisan) | Artisan Đã duyệt | `bid` | Huy | TASK-BID-06 |
| SCR-30 | `/xuong/phan-viec` | Phần việc của tôi | Artisan Đã duyệt | `rfq` | Huy | TASK-RFQ-08 |
| SCR-31 | `/xuong/phan-viec/:allotmentId` | Chi tiết phần việc | Artisan Đã duyệt | `rfq` | Huy | TASK-RFQ-08 |
| SCR-32 | `/mua-si/yeu-cau` | Yêu cầu của tôi | Buyer | `rfq` | Huy | TASK-RFQ-06 |
| SCR-33 | `/mua-si/yeu-cau/moi` | Form yêu cầu (tạo) | Buyer | `rfq` | Huy | TASK-RFQ-06 |
| SCR-33 | `/mua-si/yeu-cau/:requestId/sua` | Form yêu cầu (sửa) | Buyer | `rfq` | Huy | TASK-RFQ-06 |
| SCR-34 | `/mua-si/yeu-cau/:requestId` | Quản lý yêu cầu | Buyer | `rfq` | Huy | TASK-RFQ-07 |
| SCR-35 | `/mua-si/yeu-cau/:requestId/bao-gia/:bidId` | Chi tiết báo giá và bàn bạc (Buyer) | Buyer | `bid` | Huy | TASK-BID-06 |
| SCR-36 | `/quan-tri` | Bảng làm việc Admin | Admin | `adm` | Thắng | TASK-ADM-03 |
| SCR-37 | `/quan-tri/ho-so` | Hàng chờ duyệt | Admin | `adm` | Thắng | TASK-ADM-03 |
| SCR-38 | `/quan-tri/ho-so/:profileId` | Chi tiết hồ sơ | Admin | `adm` | Thắng | TASK-ADM-03 |
| SCR-39 | `/quan-tri/tai-khoan` | Quản lý tài khoản | Admin | `adm` | Thắng | TASK-ADM-05 |
| SCR-40 | `/quan-tri/tai-khoan/tao-nghe-nhan` | Tạo tài khoản Artisan | Admin | `adm` | Thắng | TASK-ADM-06 |
| SCR-41 | `/quan-tri/tin-tuc` | Quản lý tin tức | Admin | `news` | Thắng | TASK-NEWS-01 |
| SCR-42 | `/quan-tri/tin-tuc/moi` | Form tin tức (tạo) | Admin | `news` | Thắng | TASK-NEWS-01 |
| SCR-42 | `/quan-tri/tin-tuc/:newsId` | Form tin tức (sửa) | Admin | `news` | Thắng | TASK-NEWS-01 |
| SCR-43 | `/quan-tri/dieu-phoi` | Bảng điều phối đơn | Admin | `rfq` | Huy | TASK-RFQ-10 |
| SCR-44 | `/quan-tri/dieu-phoi/:requestId` | Chi tiết yêu cầu (Admin) | Admin | `rfq` | Huy | TASK-RFQ-10 |
| SCR-45 | `/quan-tri/nhat-ky` | Audit log | Admin | `adm` | Thắng | TASK-ADM-07 |
| SCR-15 | `*` (đường dẫn không khớp) | Trang lỗi "Không tìm thấy" | Mọi người | `shared` | Thắng | TASK-SYS-03 |

## 2. Nhận diện thương hiệu (NFR-18.1) – *Trí viết*

- Logo, bảng màu (token `brand`, `accent`, `paper`, `ink` trong `apps/web/tailwind.config.ts`, hiện là giá trị tạm), kiểu chữ, họa tiết nan quạt.

## 3. Thành phần dùng chung (`apps/web/src/shared/ui`) – *Trí viết*

- `Button`, `Card`, `FormField`, `ImageFrame`, `ProtectedImage`, `ImageUploader`, `Skeleton`, `EmptyState`, `ErrorBanner`, `StatusBadge`, `Pagination`, `PageHeader`, `Logo`, `FanPattern`: biến thể, trạng thái, ví dụ dùng.

## 4. Bố cục màn hình chính – *Trí viết*

- Khung trang chung (thanh điều hướng, chân trang); lưới thẻ của danh sách; showroom; trang QR (ưu tiên di động); form nhiều bước.

## 5. Quy tắc responsive, trợ năng, trạng thái – *Trí viết*

- 360 – 1.920 px, vùng chạm ≥ 44 px, tương phản ≥ 4,5:1 (NFR-04, NFR-14); trạng thái đang tải / trống / lỗi của mọi danh sách (NFR-18.2).

