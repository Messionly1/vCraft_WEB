# Quyết định nghiệp vụ bổ sung (đầu vào cho BRD)

> Những điểm đề bài để ngỏ. **[Chốt]** = nhóm đã quyết. **[Đề xuất]** = nhóm có thể sửa; giữ nguyên thì coi như chốt.
> Mục nào để trống thì Fable sẽ tự đặt giả định và ghi vào phần Assumptions của BRD.

## 0. Thông tin dự án — [Chốt]
- **Nhóm 7**: Nguyễn Đình Thắng · Phạm Vinh Trí · Bùi Công Huy.
- **Deadline sản phẩm hoàn thiện: 14/12/2026.** Tính từ 15/11/2026 là khoảng 4 tuần. Sau đó demo trực tiếp ở buổi vấn đáp.
- **Mô hình làm việc: 3 dev full-stack song song, chia module theo chiều dọc.** Mỗi người làm một module từ đầu đến cuối (DB → API → UI). Mỗi người phụ trách thêm một mảng dùng chung.

  | Thành viên | Module | Mảng dùng chung |
  |---|---|---|
  | Nguyễn Đình Thắng | Tài khoản & phân quyền, duyệt Artisan, Admin (tin tức, audit log), Bản đồ, Thông báo, Trang chủ | Tech lead: khung dự án, DB schema, CI, Docker |
  | Phạm Vinh Trí | Showroom, Sản phẩm, Lô & nhật ký, Trang QR | Upload & tối ưu ảnh, design system UI |
  | Bùi Công Huy | Sàn yêu cầu, Báo giá kín, Bàn bạc, State machine | Khóa bản ghi / transaction, kiểm thử luồng nghiệp vụ |

- **Kế hoạch**:
  - Tuần 1 (15–21/11): chốt BRD → SRS → API contract & DB schema; dựng khung dự án.
  - Tuần 2–3 (22/11–7/12): 3 người code song song theo contract.
  - Tuần 4 (8–14/12): tích hợp, kiểm thử, seed dữ liệu demo, sửa lỗi.

- **Tech stack** (chỉ đưa vào BRD ở mục Ràng buộc CON-xx, không dùng để thiết kế trong BRD). Chọn công nghệ phổ biến, có trong giáo trình, còn được duy trì:
  - Frontend: React 18 + Vite + TypeScript, React Router, Tailwind CSS, Leaflet (react-leaflet) + OpenStreetMap (miễn phí, không cần API key), thư viện `qrcode`.
  - Backend: Node.js 20 LTS + Express + TypeScript, Prisma ORM, Zod (validate), JWT + bcrypt, Multer + Sharp (resize ảnh → WebP).
  - CSDL: **PostgreSQL 16**. Dùng transaction, `SELECT … FOR UPDATE` và cột `version` (optimistic locking) để khóa bản ghi cho luồng báo giá.
  - **Redis**: cache trang công khai (showroom, trang QR, sàn yêu cầu) và giới hạn tần suất (rate-limit) cho đăng nhập / upload.
  - **IndexedDB** (frontend, *Could-have*): lưu nháp nhật ký lô và yêu cầu báo giá khi mạng ở xưởng yếu.
  - Hạ tầng: Docker Compose (postgres, redis, backend, frontend), lưu ảnh trên ổ đĩa server; GitHub flow (mỗi feature một nhánh, merge qua PR được review).
  - Kiểm thử: Vitest / Jest + Supertest cho API.

## 1. Nghề & làng — [Chốt] Làng quạt Chàng Sơn (Thạch Thất, Hà Nội)
- [Đề xuất] Danh mục sản phẩm: Quạt giấy · Quạt vải / lụa · Quạt nan tre · Quạt trang trí treo tường · Quạt biểu diễn (múa) · Quạt quà tặng in logo (đặt theo yêu cầu).
- [Đề xuất] Các công đoạn nhật ký mẫu: Chọn tre / nứa → Chẻ & vót nan → Phơi / sấy nan → Khoan lỗ, xâu chốt, ghép khung → Bồi giấy / vải → Vẽ / in hoa văn → Hoàn thiện (ép, sơn, gắn tua) → Kiểm phẩm → Thành phẩm. Artisan được thêm, bớt, đổi tên công đoạn.
- Một số hộ chỉ làm một công đoạn (vd. chuyên vót nan). Hồ sơ xưởng cho phép khai "công đoạn chuyên môn".

## 2. Vai trò & tài khoản
- **Guest**: xem showroom các hộ, sản phẩm, bản đồ, tin tức, sàn yêu cầu báo giá (chỉ phần mô tả công khai), trang QR mà không cần đăng nhập.
- **Buyer**: đăng ký bằng email + mật khẩu. Cần đăng nhập để đăng yêu cầu, xem bid và trao đổi với các hộ.
- **Artisan**: tự đăng ký → trạng thái *Chờ duyệt* → Admin duyệt hoặc từ chối (kèm lý do). Hồ sơ xét duyệt gồm: tên chủ hộ, số CCCD, địa chỉ xưởng trong làng, ảnh xưởng, giấy chứng nhận (nếu có). Mỗi hộ dùng 1 tài khoản. Admin có thể khóa tài khoản.
- **Admin** (Chủ tịch xã / Hội làng nghề): một vai trò duy nhất, tài khoản được tạo sẵn (seed).
- **[Chốt] Nguyên tắc công bằng**: Admin **không được nhận đơn**. Cụ thể:
  - Tài khoản Admin không thể gửi bid.
  - Admin không chọn hay phân bổ đơn thay Buyer.
  - [Đề xuất] Một người (theo CCCD) không được giữ đồng thời tài khoản Admin và tài khoản Artisan.
  - [Đề xuất] Trong lúc yêu cầu còn đang nhận bid, Admin chỉ thấy *số lượng* bid, không thấy giá. Sau khi yêu cầu đã chốt, Admin xem được toàn bộ để xử lý tranh chấp.
  - Mọi thao tác của Admin trên yêu cầu báo giá đều được ghi nhật ký kiểm toán (audit log).

## 3. Bán lẻ — [Chốt] Không hỗ trợ bán lẻ
- Không có giỏ hàng, không đặt mua lẻ, không thanh toán online.
- Sản phẩm chỉ để trưng bày (showcase). [Đề xuất] Có hiển thị *giá tham khảo* (đề yêu cầu sản phẩm "có giá bán"), kèm nút "Yêu cầu báo giá theo mẫu này".
- Mọi giao dịch mua đều đi qua luồng yêu cầu báo giá (mục 4).

## 4. Luồng yêu cầu báo giá — [Chốt] mô hình sàn công khai, báo giá kín
1. **Draft**: Buyer soạn yêu cầu gồm tiêu đề, danh mục / sản phẩm mẫu tham chiếu, số lượng, mô tả tùy chỉnh (logo, kích thước, chất liệu, file đính kèm), ngân sách dự kiến (tùy chọn), hạn giao hàng, hạn chót nhận báo giá.
2. **Sent to Artisans = Đăng lên Sàn yêu cầu** (trang công khai, giống một trang đấu thầu):
   - Mọi Artisan đã duyệt đều thấy và tự quyết có nhận hay không.
   - [Đề xuất] Hộ có danh mục hoặc công đoạn chuyên môn trùng khớp được thông báo và ưu tiên hiển thị.
   - Trên sàn công khai chỉ hiện mô tả yêu cầu và *số lượng bid*. Không hiện giá, không hiện danh tính các hộ đã bid.
3. **Artisans Bidding**: mỗi Artisan gửi 1 báo giá **kín (private)**, chỉ Buyer xem được. Báo giá gồm đơn giá, số lượng nhận được (được phép nhận một phần), thời gian hoàn thành, ghi chú, ảnh mẫu. Artisan sửa hoặc rút được trước khi Buyer chốt. Hệ thống lưu lịch sử các phiên bản báo giá.
4. **Bàn bạc**: Buyer và từng Artisan có một kênh trao đổi riêng gắn với báo giá đó, dạng tin nhắn không realtime. Sau khi trao đổi, Artisan có thể cập nhật báo giá (tạo phiên bản mới).
5. **Buyer Accepted**: Buyer tự chọn. [Đề xuất] Được chọn **một hoặc nhiều** báo giá sao cho tổng số lượng ≥ số lượng yêu cầu, tức là đơn lớn được chia cho nhiều hộ.
   - **Khóa bản ghi**: sau khi chốt thì sàn đóng; không nhận báo giá mới; báo giá đã chọn không được sửa; các báo giá còn lại chuyển sang Rejected.
   - Nếu nhiều thao tác xảy ra đồng thời (vd. Buyer chốt đúng lúc Artisan sửa giá), chỉ một thao tác thành công. Phiên bản báo giá được chốt là phiên bản Buyer nhìn thấy khi bấm chọn.
6. **In Production**: mỗi Artisan được chọn cập nhật tiến độ phần việc của mình và gắn lô sản xuất (có QR) vào đơn.
7. **Delivered**: Buyer xác nhận đã nhận từng phần việc. Khi mọi phần việc đều Delivered thì cả đơn chuyển sang Delivered.
- **Ngoại lệ**:
  - Cancelled: Buyer hủy trước khi Accepted, hoặc Admin ẩn/hủy yêu cầu vi phạm (bắt buộc ghi lý do).
  - Expired: hết hạn chót mà không có báo giá nào, hoặc Buyer không chọn báo giá nào trong N ngày.
- Thanh toán và hợp đồng thực hiện ngoài hệ thống.

## 5. Showroom hộ gia đình — [Chốt] mỗi hộ là một showroom
- Mỗi hộ có trang riêng với URL cố định (vd. `/showroom/{ten-ho}`). Trang gồm: ảnh bìa, câu chuyện làm nghề, lịch sử gia đình, nghệ nhân, chứng nhận chất lượng, thư viện ảnh xưởng, bộ sưu tập sản phẩm, các lô sản xuất gần đây, vị trí trên bản đồ, giờ mở cửa, thông tin liên hệ.
- [Đề xuất] Hộ được tùy biến ở mức cơ bản: ảnh bìa, chọn sản phẩm nổi bật, sắp xếp bộ sưu tập.

## 6. Lô sản phẩm & QR — [Chốt] mỗi lô có một QR
- 1 sản phẩm (mẫu) có nhiều lô. 1 lô thuộc đúng 1 sản phẩm và có số lượng. Mọi sản phẩm cùng lô dùng chung 1 QR.
- Mỗi mốc gồm: công đoạn, ngày, mô tả, ít nhất 1 ảnh minh chứng.
- QR được sinh khi tạo lô. URL công khai, cố định, không cần đăng nhập để xem.
- **Trang QR** hiển thị hai phần:
  - (a) Phần giới thiệu tóm tắt showroom của hộ: ảnh, câu chuyện, chứng nhận, link tới showroom đầy đủ.
  - (b) Thông tin sản phẩm và toàn bộ dòng thời gian (timeline) quy trình làm ra lô, từ mốc đầu tiên.
- [Đề xuất] Khi lô chuyển sang *Hoàn thành*, nhật ký bị khóa: chỉ được thêm ghi chú đính chính, không được sửa hay xóa (để đảm bảo minh bạch).

## 7. Bản đồ
- Mỗi xưởng có tọa độ (chọn trên bản đồ khi khai hồ sơ), giờ mở cửa theo các ngày trong tuần, và cờ "Nhận khách tham quan / trải nghiệm".
- Trạng thái "Đang mở cửa" được tính theo giờ hiện tại. Bộ lọc: đang mở cửa · có trải nghiệm · danh mục.
- Popup hiển thị: ảnh đại diện, tên hộ, giờ mở cửa, link tới showroom.
- [Đề xuất] Đặt lịch tham quan: **ngoài phạm vi**, chỉ hiển thị số điện thoại.

## 8. Tin tức cộng đồng
- Admin thêm, sửa, xóa, ghim tin. Loại tin: Giá nguyên vật liệu (tre, giấy, vải) · Lịch cúp điện · Chính sách hỗ trợ · Sự kiện.
- [Đề xuất] Tin có thể đặt chế độ hiển thị: *Công khai* hoặc *Chỉ Artisan*.

## 9. Ảnh
- Định dạng JPG / PNG / WebP, tối đa 10 MB/ảnh và 10 ảnh/lần tải lên.
- Backend tạo 3 kích thước (thumb ~300px, medium ~800px, large ~1600px) và chuyển sang WebP. Danh sách chỉ tải bản thumb, có lazy-load.

## 10. Thông báo
- [Đề xuất] Thông báo trong ứng dụng (in-app) cho các sự kiện: có yêu cầu mới phù hợp với hộ, có báo giá mới hoặc báo giá được cập nhật, có tin nhắn trao đổi mới, báo giá được chọn hoặc bị từ chối, tài khoản được duyệt, đơn đổi trạng thái. Email là tính năng *Could-have*.

## 11. Ngôn ngữ & thiết bị
- Giao diện tiếng Việt (Must). Tiếng Anh (i18n) là *Could-have*.
- Responsive bắt buộc, vì khách sẽ quét QR bằng điện thoại.

## 12. Quy mô & hiệu năng (mức demo)
- Khoảng 30–50 hộ, 300–500 sản phẩm, 20 yêu cầu báo giá.
- Trang danh sách và trang QR tải xong trong ≤ 3 giây trên mạng 4G.

## 13. Ngoài phạm vi
Bán lẻ (giỏ hàng, đặt mua lẻ), thanh toán online, vận chuyển, chat realtime, đánh giá sao, app mobile native, đặt lịch tham quan.

## 14. Ưu tiên
- Must: toàn bộ mục 3 và 4.1–4.4 của đề, cộng với các mục [Chốt] ở trên.
- Should / Could: thông báo email, i18n, thống kê cho Admin, tùy biến showroom.
