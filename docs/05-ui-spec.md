# Đặc tả giao diện (UI Spec)

**Dự án vCraft – làng quạt Chàng Sơn · Nhóm 7**

| Mục | Nội dung |
|---|---|
| Mã tài liệu | `docs/05-ui-spec.md` |
| Phiên bản | 0.2 |
| Ngày | 20/11/2026 |
| Trạng thái | Draft. §1 do Thắng chốt (TASK-SYS-03); §2, §3, §5 do Trí viết (TASK-MEDIA-01); §4 bố cục màn hình và `Logo`, `FanPattern` ở TASK-MEDIA-05 |
| Tài liệu nguồn | `docs/03-SRS.md` §7 (màn hình, sitemap), §9.5 (NFR-18 … 20) · `docs/04-design.md` §17 |

**Lịch sử thay đổi**

| Phiên bản | Ngày | Người sửa | Nội dung |
|---|---|---|---|
| 0.1 | 19/11/2026 | Thắng | Khung tài liệu, §1 bảng route (TASK-SYS-03) |
| 0.2 | 20/11/2026 | Trí | §2 design token, §3 thành phần dùng chung, §5 quy tắc responsive, trợ năng, trạng thái (TASK-MEDIA-01) |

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


## 2. Nhận diện thương hiệu (NFR-18.1)

Mọi giá trị dưới đây định nghĩa **một lần** trong `apps/web/tailwind.config.ts`. Mã giao diện chỉ dùng tên token (`bg-brand`, `text-ink-muted`, `rounded-card`…). Không ghi mã màu, cỡ bóng hay bán kính trực tiếp trong JSX hoặc CSS. Cảm hứng lấy từ chất liệu quạt Chàng Sơn: **tre** (màu chủ đạo), **sơn son** (màu nhấn), **giấy dó** (nền), **mực** (chữ).

### 2.1. Màu

| Nhóm | Token | Giá trị | Dùng cho |
|---|---|---|---|
| Tre (chủ đạo) | `brand` (= `brand-600`) · `brand-dark` (= `brand-700`) · `brand-light` (= `brand-300`) · thang `brand-50` … `brand-900` | `#8B5A2B` · `#6E4622` · `#D3AC72` | Nút chính, liên kết, tiêu đề phụ. `brand-50` / `brand-100` làm nền khi rê chuột và nền nhãn |
| Sơn son (nhấn) | `accent` · `accent-dark` · `accent-light` · `accent-50`, `accent-100` | `#B3261E` · `#8C1C16` · `#E35D4F` | Điểm nhấn, mục đang chọn trên thanh điều hướng, dấu `*` của trường bắt buộc, nút xóa |
| Giấy dó (nền) | `paper-light` · `paper` · `paper-dark` · `paper-edge` | `#FCF9F2` · `#F7F1E3` · `#EDE3CC` · `#DCCBA8` | Nền thẻ và ô nhập · nền trang · nền khối phụ và khung xương · đường viền |
| Mực (chữ) | `ink` · `ink-muted` · `ink-faint` | `#2B2118` · `#6B5E50` · `#9C8E7D` | Chữ chính · chữ phụ · **chỉ** dùng cho viền (vd. viền ô nhập, đạt 3:1) và biểu tượng trang trí (không đạt 4,5:1 nên không dùng cho chữ) |
| Trạng thái | `success` / `success-soft` · `warning` / `warning-soft` · `danger` / `danger-soft` · `info` / `info-soft` | `#2F6B3A` / `#E6F1E4` · `#8A5A00` / `#FBF0D5` · `#A6231B` / `#FBE9E7` · `#2E5A88` / `#E5EEF7` | Màu đậm cho chữ, màu `soft` cho nền: `StatusBadge`, `ErrorBanner`, lỗi tại trường |

**Tương phản (NFR-14, WCAG AA ≥ 4,5:1).** Các cặp dưới đây có test tự động ở `apps/web/src/shared/ui/tokens.test.ts`. Nếu đổi màu làm tụt tương phản thì test sẽ đỏ.

| Chữ trên nền | Tỉ lệ | Chữ trên nền | Tỉ lệ |
|---|:-:|---|:-:|
| `ink` / `paper` | 14,0 | `paper-light` / `accent` (nút xóa) | 6,2 |
| `ink-muted` / `paper` | 5,6 | `accent` / `paper` (mục đang chọn) | 5,8 |
| `ink-muted` / `paper-light` | 6,0 | `danger` / `danger-soft` | 6,2 |
| `ink-muted` / `paper-dark` | 4,9 | `success` / `success-soft` | 5,5 |
| `paper-light` / `brand` (nút chính) | 5,6 | `warning` / `warning-soft` | 5,2 |
| `paper-light` / `brand-dark` | 7,8 | `info` / `info-soft` | 6,1 |
| `brand` / `paper-light` (liên kết, nút phụ) | 5,6 | `brand-800` / `brand-100` | 9,1 |

### 2.2. Kiểu chữ

| Token | Font | Dùng cho |
|---|---|---|
| `font-sans` (mặc định của `body`) | **Be Vietnam Pro** 400 / 500 / 600 / 700 | Toàn bộ chữ thân, nút, form. Font này thiết kế riêng cho tiếng Việt, dấu rõ cả ở cỡ nhỏ |
| `font-display` (mặc định của `h1`, `h2`, `h3`) | **Lora** 500 / 600 / 700 | Tiêu đề trang, tên hộ, tên sản phẩm ở trang chi tiết. Chữ có chân, nét mềm, hợp tinh thần thủ công |

- Font tải từ Google Fonts trong `apps/web/index.html`, có `display=swap`: chữ hiện ngay bằng font dự phòng (`system-ui`, `Georgia`) rồi mới đổi sang font chính, nên không chặn hiển thị (NFR-01.2). Đây là font chứ không phải thư viện, nên không cần ADR.
- Cỡ chữ dùng thang mặc định của Tailwind: chữ thân `text-base` (16 px), chữ phụ `text-sm`, nhãn `text-xs`, tiêu đề trang `text-2xl` → `sm:text-3xl`. Ô nhập luôn ≥ 16 px để Safari iOS không tự phóng to khi chạm vào (NFR-05).

### 2.3. Hình khối, bóng, chuyển động

| Token | Giá trị | Dùng cho |
|---|---|---|
| `rounded-control` · `rounded-card` · `rounded-pill` | 8 px · 12 px · tròn hẳn | Nút, ô nhập · thẻ, khung ảnh, banner · nhãn trạng thái |
| `shadow-card` · `shadow-raised` | Bóng nâu nhạt, 2 lớp | Thẻ, nút chính · thẻ khi rê chuột, hộp nổi |
| `outline-brand-700` (trong `index.css`) · `shadow-focus` | Viền 2 px `brand-700`, cách 2 px · viền 2 px `brand-700` | Vòng focus bàn phím của mọi phần tử (`:focus-visible`, dùng `outline` nên không bị `shadow-card` của nút đè) · ô đang nhập |
| `min-h-touch`, `min-w-touch` | 44 px | Vùng chạm tối thiểu (NFR-14) |
| `max-w-page` | 1.152 px | Khung nội dung của trang |
| `duration-fast` · `duration-base` · `animate-fade-in` | 150 ms · 200 ms · hiện dần trong 200 ms | Đổi màu khi rê chuột · thẻ nổi lên · banner, nội dung vừa tải |

Nếu người dùng bật "giảm chuyển động" trên máy thì mọi hiệu ứng bị tắt (`index.css`) và khung xương không nhấp nháy (`motion-safe:`).

### 2.4. Logo, họa tiết nan quạt

Làm ở TASK-MEDIA-05 (`Logo`, `FanPattern`). Trong lúc chờ, thanh điều hướng dùng chữ "vCraft" bằng `font-display`, còn `EmptyState` dùng biểu tượng quạt xòe đơn giản.

## 3. Thành phần dùng chung (`apps/web/src/shared/ui`)

Nhập thành phần từ `shared/ui`, ví dụ `import { Button, Card, FormField, Input } from '../../shared/ui';`. Thành phần ảnh dùng chung tự tải ảnh kín hoặc tải tệp lên khi người dùng chọn tệp.

| Thành phần | Đợt | Thuộc tính chính | Ghi chú |
|---|:-:|---|---|
| `Button`, `ButtonLink` | 1 | `variant`: `primary` · `secondary` · `ghost` · `danger`; `size`: `sm` · `md` (mặc định, 44 px) · `lg`; `loading`, `fullWidth`, `icon` | `ButtonLink` là `Link` của React Router có hình nút, nên điều hướng không tải lại trang. `loading` khóa nút và hiện vòng quay mà nút không đổi kích thước. `size="sm"` (36 px) chỉ dùng trong bảng và thanh công cụ trên máy tính. Muốn style nút cho phần tử khác thì dùng `buttonClasses()` |
| `Card`, `CardMedia`, `CardBody` | 1 | `Card`: `interactive` (nổi lên khi rê chuột), `padded`, `as`. `CardMedia`: `ratio` là `1/1` · `4/3` (mặc định) · `3/2` · `16/9` | Thẻ trong lưới đặt ảnh trong `CardMedia`, chữ trong `CardBody`, để ảnh chiếm ≥ 60% diện tích thẻ (FR-MEDIA-09). Mọi thẻ trong một lưới dùng cùng `ratio` |
| `FormField`, `Input`, `Textarea`, `Select` | 1 | `FormField`: `label`, `error`, `hint`, `required`, `id` | `FormField` tự sinh `id` và gắn `aria-invalid`, `aria-describedby`, `aria-required` cho ô nhập bên trong. **Không** dùng thuộc tính `required` gốc, và mọi `<form>` đặt `noValidate`, để trình duyệt không tự hiện bong bóng lỗi (không phải tiếng Việt) chặn trước thông điệp của mình. Khi có `error`, viền ô chuyển đỏ và thông điệp hiện ngay dưới ô (`role="alert"`). Kiểm tra khi rời trường (`onBlur`) và khi gửi (NFR-20.1). Ô nhập cao 44 px, chữ 16 px |
| `ErrorBanner`, `errorMessage()` | 1 | `error` (lỗi bắt được), `title`, `onRetry` | Lỗi của cả khối hoặc cả trang. Truyền thẳng lỗi bắt được từ `apiFetch`: với `ApiError`, banner hiện thông điệp tiếng Việt của máy chủ, kèm mã lỗi nhỏ bên dưới; với lỗi mạng, banner hiện câu "Không kết nối được máy chủ…". Có `onRetry` thì hiện thêm nút "Thử lại" |
| `Skeleton`, `SkeletonText`, `SkeletonCard`, `SkeletonGrid` | 2 | `className` (kích thước); `lines`; `count` | Khung xương giữ đúng kích thước của nội dung thật. `SkeletonCard` khớp với `Card` + `CardMedia 4/3` + `CardBody` |
| `EmptyState` | 2 | `title`, `description`, `action`, `icon` | Dùng khi danh sách trống: nói rõ vì sao trống và gợi ý bước tiếp theo (vd. nút "Tạo sản phẩm") |
| `StatusBadge` | 2 | `kind`, `status` | Mỗi trạng thái nghiệp vụ có một nhãn màu thống nhất trên toàn hệ thống (FR-MEDIA-09). Bảng nhãn nằm ở `status.ts`, có test đối chiếu với enum của `openapi.yaml`. Ví dụ: `<StatusBadge kind="batch" status={batch.status} />` |
| `Pagination` | 2 | `meta` (`PageMeta` của API), `param` (mặc định `page`) | Trang hiện tại nằm trên URL `?page=`, các tham số lọc khác được giữ nguyên. Ở 360 px chỉ hiện "Trang x / y" cùng 2 nút trước / sau. Đọc số trang từ URL bằng `parsePageParam(params.get('page'))` |
| `PageHeader` | 2 | `title`, `description`, `breadcrumbs`, `actions` | Mỗi trang có đúng một `<h1>`, đặt trong `PageHeader`. Trên màn hình hẹp, các nút hành động xuống dòng dưới tiêu đề |
| `ImageFrame` | 3 | `image`, `alt`, `variant`, `ratio`, `priority` | Dùng `thumb` cho lưới, `medium` cho chi tiết và `large` cho ảnh bìa. Khung mặc định 4:3, giữ kích thước khi tải hoặc khi lỗi. Đặt `priority` cho ảnh chính đầu trang |
| `ProtectedImage` | 3 | `src`, `alt`, `className`, `onLoad`, `onError` | Tải ảnh qua Bearer khi ảnh gần màn hình. `ImageFrame` tự dùng thành phần này khi `image.isPrivate` bật |
| `ImageUploader` | 3 | `context`, `value`, `onChange`, `max`, `initialImages`, `accept`, `label`, `hint`, `upload` | Dùng cho một nhóm ảnh trong form. Khi sửa, truyền tham chiếu đã lưu vào `value` và ảnh xem trước vào `initialImages`. `onChange` trả danh sách ảnh đã tải theo thứ tự hiển thị. Ảnh đầu tiên làm ảnh đại diện |

**Bảng nhãn trạng thái** (`status.ts`; nhãn tiếng Việt theo BRD §9.5 và SRS §5)

| `kind` | Trạng thái → nhãn (tông) |
|---|---|
| `quoteRequest` | DRAFT Nháp (neutral) · SENT Đã đăng lên sàn (info) · BIDDING Đang nhận báo giá (info) · ACCEPTED Đã chốt (brand) · IN_PRODUCTION Đang sản xuất (info) · DELIVERED Đã giao (success) · CANCELLED Đã hủy (danger) · EXPIRED Hết hạn (neutral) |
| `bid` | SUBMITTED Đang hiệu lực (info) · WITHDRAWN Đã rút (neutral) · ACCEPTED Được chọn (success) · REJECTED Không được chọn (danger) · VOID Vô hiệu (neutral) |
| `allotment` | AWARDED Đã giao việc (brand) · IN_PRODUCTION Đang sản xuất (info) · HANDED_OVER Hộ báo đã bàn giao (info) · DELIVERED Buyer đã nhận (success) |
| `product` | DRAFT Nháp (neutral) · PUBLIC Công khai (success) · HIDDEN Ẩn (warning) |
| `batch` | IN_PRODUCTION Đang sản xuất (info) · COMPLETED Hoàn thành (success) |
| `showroom` · `news` | DRAFT Nháp (neutral) · PUBLISHED Công khai / Đã đăng (success) |
| `artisanProfile` | PENDING Chờ duyệt (warning) · APPROVED Đã duyệt (success) · REJECTED Từ chối (danger) |
| `account` | ACTIVE Đang hoạt động (success) · LOCKED Bị khóa (danger) |

Ý nghĩa của từng tông:

| Tông | Ý nghĩa |
|---|---|
| neutral | Chưa bắt đầu, hoặc đã dừng mà không có lỗi |
| info | Đang diễn ra: đang nhận báo giá, đang sản xuất, chờ bên khác |
| warning | Cần chú ý: chờ duyệt, đang ẩn |
| success | Hoàn tất tốt |
| danger | Kết thúc không thành |
| brand | Được chọn, nổi bật |

**Mẫu một danh sách có đủ 3 trạng thái** (NFR-18.2)

```tsx
if (status === 'loading')
  return <SkeletonGrid count={8} className="grid-cols-2 lg:grid-cols-4" />;
if (status === 'error') return <ErrorBanner error={error} onRetry={reload} />;
if (data.items.length === 0)
  return (
    <EmptyState
      title="Chưa có sản phẩm"
      action={<ButtonLink to="/xuong/san-pham/moi">Tạo sản phẩm</ButtonLink>}
    />
  );
return (
  <>
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4">…</ul>
    <Pagination meta={data.meta} className="mt-8" />
  </>
);
```

## 4. Bố cục màn hình chính

Phần này làm ở TASK-MEDIA-05: khung trang chung (thanh điều hướng, chân trang), lưới thẻ của danh sách, showroom, trang QR (ưu tiên di động), form nhiều bước. Khung hiện có: thanh điều hướng dính ở đầu trang (`AppLayout`), nội dung đặt trong `max-w-page` với lề 16 px (`px-4`).

## 5. Quy tắc responsive, trợ năng, trạng thái

| Quy tắc | Cách làm | Căn cứ |
|---|---|---|
| Bề rộng 360 – 1.920 px | Thiết kế từ di động lên: class không tiền tố áp dụng cho 360 px, sau đó `sm:` 640, `md:` 768, `lg:` 1.024, `xl:` 1.280. Ở 360 px không được cuộn ngang: chữ dài dùng `break-words`, bảng rộng bọc trong `overflow-x-auto`. Lưới thẻ có 2 cột ở di động, 3 cột ở `md`, 4 cột ở `lg` | NFR-04 |
| Vùng chạm ≥ 44 px | Nút `md` / `lg`, ô nhập, nút phân trang đều cao ≥ 44 px (`min-h-touch`). Không dùng `Button size="sm"` trên giao diện di động | NFR-14 |
| Tương phản ≥ 4,5:1 | Chỉ dùng các cặp chữ / nền ở §2.1; không dùng `ink-faint` cho chữ | NFR-14 |
| Bàn phím | Mọi thao tác làm được bằng bàn phím. Vòng focus (`outline` 2 px `brand-700`) hiện khi dùng phím Tab, kể cả trên nút có bóng | NFR-14 |
| Thành phần không phải chữ ≥ 3:1 | Vòng focus và viền ô nhập (`ink-faint`) đạt ≥ 3:1 so với nền (WCAG 1.4.11), có test ở `tokens.test.ts` | NFR-14 |
| Trình đọc màn hình | Ảnh có `alt` (để trống thì dùng tên đối tượng, FR-MEDIA-04). Biểu tượng trang trí có `aria-hidden`. Lỗi có `role="alert"`. Trang hiện tại trong phân trang có `aria-current="page"` | NFR-14 |
| Ba trạng thái của danh sách | Đang tải: khung xương (`Skeleton…`), không dùng vòng quay che cả trang · Trống: `EmptyState` · Lỗi: `ErrorBanner` có nút "Thử lại" | NFR-18.2 |
| Không tải lại trang | Điều hướng bằng `Link` / `ButtonLink`; không dùng thẻ `<a href>` cho đường dẫn nội bộ. Bộ lọc và số trang nằm trên URL | NFR-19.1, NFR-19.3 |
| Không ghi cứng | Không tự đặt mã màu, cỡ bóng, bán kính trong JSX / CSS. Cần giá trị mới thì thêm token ở `tailwind.config.ts` và ghi vào §2 | NFR-18.1 |
