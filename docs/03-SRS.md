# SRS – Đặc tả Yêu cầu Phần mềm (Software Requirements Specification)

**Dự án vCraft – "Triển lãm số" làng quạt Chàng Sơn**

---

## 1. Document control

| Mục | Nội dung |
|---|---|
| Tên tài liệu | SRS – vCraft |
| Mã tài liệu | `docs/03-SRS.md` |
| Phiên bản | 1.3 |
| Ngày phát hành | 23/12/2026 |
| Trạng thái | **Approved v1.2** (đủ 3 chữ ký ngày 19/11/2026, xem bảng duyệt bên dưới). Bản 1.3 chỉ đồng bộ 2 ô của §6.1 với hợp đồng đã đóng băng, không đổi nghiệp vụ hay ID; duyệt qua PR |
| Đơn vị soạn | Nhóm 7 (INT3306, Fall 2026) |
| Tài liệu nguồn (bước liền trước) | `docs/02-BRD.md` v1.3 (Approved, đồng bộ cùng SRS v1.2) |
| Tài liệu kế tiếp | `docs/04-design.md`, hợp đồng API và lược đồ dữ liệu |

**Bảng duyệt** (mỗi người tự điền khi đã đọc và đồng ý; đủ 3 dòng thì đổi Trạng thái sang Approved)

| Thành viên | Vai trò | Phiên bản duyệt | Ngày | Ghi chú |
|---|---|---|---|---|
| Nguyễn Đình Thắng | Tech lead | 1.2 | 19/11/2026 | Đã rà §4.1 … §4.4, §4.12, FR-SHOW-11, §8, §10.1 … §10.4, §10.12 với hợp đồng 1.2.0 |
| Phạm Vinh Trí | Dev | 1.2 | 19/11/2026 | Đã rà §4.5 … §4.9, §5.4, §10.5 … §10.9 (review PR #1) |
| Bùi Công Huy | Dev | 1.2 | 19/11/2026 | Đã rà phần RFQ, BID, state machine và đối chiếu hợp đồng 1.3.0 |

**Lịch sử thay đổi**

| Phiên bản | Ngày | Người sửa | Nội dung |
|---|---|---|---|
| 1.0 | 16/11/2026 | Nhóm 7 | Bản đầu tiên, chuyển BRD v1.1 thành yêu cầu phần mềm |
| 1.1 | 16/11/2026 | Nhóm 7 | Xử lý Open Issues (mục 12): chốt không bán lẻ; lỗi dùng chung chuyển sang `ERR-SYS-01 … 04`; bổ sung ràng buộc mật khẩu ban đầu (FR-ADM-11); chuyển module NTF và FR-SHOW-11 sang Thắng; các mục còn lại chấp nhận như SRS đang xử lý |
| 1.2 | 16/11/2026 | Nhóm 7 | Rút gọn phạm vi theo tiêu chí chấm điểm của giảng viên (`00-de-bai.md`, §11.4). **Hủy 12 FR**: FR-AUTH-09, FR-ADM-14, FR-ADM-15, FR-NEWS-07, FR-MAP-05, FR-PROD-09, FR-BATCH-08, FR-BATCH-09, FR-MEDIA-07, FR-RFQ-26, FR-BID-11, FR-NTF-05 (kèm SCR-18, SCR-46, P04, P36, L4 và 6 mã lỗi). **Hạ Must → Should 10 FR**: FR-AUTH-03, FR-ADM-08, FR-ADM-09, FR-ADM-10, FR-MEDIA-06, FR-RFQ-10, FR-RFQ-24, FR-BID-04, FR-BID-05, FR-BID-12. Bỏ trạng thái đã đọc của tin nhắn (FR-BID-10). Giảm phạm vi kiểm thử của NFR-01.3, NFR-07.1, NFR-08.1, NFR-09.1; hủy NFR-15.6. Thêm NFR-18.x, NFR-19.x, NFR-20.x (§9.5) và §11.4 đối chiếu tiêu chí chấm điểm. Đồng bộ với BRD v1.3 · **19/11/2026 (sửa lời, không đổi version):** sửa lỗi hình thức R1 … R10 theo `06-tasks.md` §2, không đổi nghiệp vụ hay ID; thêm bảng duyệt; sửa thông điệp ERR-BATCH-01 cho khớp ràng buộc 1 … 1.000.000 (review PR #1); FR-ADM-06 thêm ERR-ADM-12 cho đối xứng với FR-ADM-05 · **19/11/2026 (review PR #1 của Huy, không đổi version):** FR-RFQ-02, FR-RFQ-21, NFR-15.3, NFR-15.5 ghi rõ ngoại lệ "xóa nháp thì xóa luôn dòng lịch sử ST-01 của nháp", khớp với thiết kế `onDelete: Cascade` đã có · **23/12/2026 (không đổi version):** đổi Trạng thái sang Approved vì bảng duyệt đã đủ 3 chữ ký |
| 1.3 | 23/12/2026 | Trí | Đồng bộ §6.1 với `x-roles` của hợp đồng 1.5.0 (lệch đã ghi ở `context.md` §9; test phân quyền TASK-SYS-07 vốn theo `x-roles`, code không đổi). **P08** cột AD: ✖ → –, vì đăng ký là thao tác không cần đăng nhập (`registerBuyer`, `registerArtisan` có `x-roles: [GUEST]`, không khai báo 403); điều cần bảo đảm là không đường đăng ký nào tạo được tài khoản Admin. **P10** cột A: ✖ → ◐, vì `getMyArtisanProfile` cho cả Artisan Đã duyệt xem hồ sơ của chính mình (trang SCR-19 dùng để biết hồ sơ vừa được duyệt, FR-ADM-02 vẫn chuyển họ tới SCR-20); nộp lại vẫn chỉ khi Từ chối. Hai chỗ lệch còn lại nằm trong mô tả hợp đồng, ghi ở `04-design.md` §13.1 |

**Quy ước ID của SRS** (cố định, không đánh số lại; ID bị bỏ ghi "Đã hủy")

| Tiền tố | Ý nghĩa | Tiền tố | Ý nghĩa |
|---|---|---|---|
| `UC-xx` | Use case | `ERR-<MOD>-xx` | Mã lỗi nghiệp vụ |
| `FR-<MOD>-xx` | Yêu cầu chức năng | `NTF-xx` | Thông báo |
| `SCR-xx` | Màn hình | `AS-SRS-xx` | Giả định riêng của SRS |
| `NFR-xx.n` | NFR chi tiết, tinh chỉnh từ `NFR-xx` của BRD | `OI-SRS-xx` | Vấn đề mở của SRS |

Các ID `BO`, `BR`, `BRULE`, `ST`, `NFR`, `AS`, `CON`, `OI` không có hậu tố SRS là ID của BRD. `MOD` theo bảng module trong `CLAUDE.md`.

**Cách đọc.** SRS chỉ nêu hệ thống *phải làm gì*. Đường dẫn API, tên bảng / cột, thư viện thuộc về bước Design. Trường dữ liệu trong SRS là trường nghiệp vụ, tên tiếng Việt.

---

## 2. Tổng quan

### 2.1. Actors

| Actor | Phân lớp dùng trong SRS | Ghi chú |
|---|---|---|
| **Guest** | – | Chưa đăng nhập |
| **Buyer** | Buyer chủ yêu cầu · Buyer khác | "Chủ" xét theo từng yêu cầu báo giá |
| **Artisan** | Chờ duyệt · Từ chối · Đã duyệt · Bị khóa | Mọi chức năng nghiệp vụ của Artisan đòi hỏi Đã duyệt và không bị khóa (BRULE-05). "Chủ báo giá", "hộ được chọn" xét theo từng yêu cầu |
| **Admin** | – | Tài khoản khởi tạo sẵn (seed), không nhận đơn (BRULE-39, BRULE-40) |
| **Hệ thống** | Bộ kiểm tra định kỳ | Thực hiện ST-03, ST-07, ST-08, ST-10, ST-11, ST-16 … ST-19, tự rút báo giá khi khóa tài khoản |

### 2.2. Môi trường vận hành

| Hạng mục | Yêu cầu |
|---|---|
| Thiết bị / trình duyệt | Theo NFR-05; giao diện đáp ứng (responsive) 360–1.920 px (NFR-04). Trang QR (SCR-06) thiết kế ưu tiên di động (mobile-first) |
| Mạng | Mục tiêu 4G; cần Internet để tải nền bản đồ (DEP-01) |
| Ngôn ngữ, định dạng | Tiếng Việt; múi giờ Asia/Ho_Chi_Minh; ngày `dd/mm/yyyy`; giờ `HH:mm`; tiền VND, số nguyên, phân cách hàng nghìn bằng dấu chấm (NFR-13, AS-14) |
| Triển khai | Theo AS-21, CON-04 … CON-11. Địa chỉ gốc công khai của hệ thống là **tham số cấu hình** (dùng để sinh URL trong QR, RISK-08) |
| Thời gian hệ thống | Mọi phép so sánh hạn dùng đồng hồ máy chủ, quy về giờ Việt Nam |

### 2.3. Phạm vi kế thừa từ BRD

| Loại | Tham chiếu BRD | Cách SRS xử lý |
|---|---|---|
| Trong phạm vi | S1 … S13 (BRD §6.1), BR-01 … BR-71 | Mỗi BR được phủ bởi ít nhất một FR, xem mục 11 |
| Ngoài phạm vi | X1 … X10 (BRD §6.2) | Không có FR. SRS chỉ có yêu cầu "không tồn tại chức năng" cho X1 (FR-PROD-07) |
| Tương lai | U1 … U9 (BRD §6.3) | U1 … U5 đã hủy ở v1.2 (FR giữ ID, đánh dấu "Đã hủy"); U6 … U9 không có FR |
| Luật nghiệp vụ | BRULE-01 … BRULE-57, ST-01 … ST-22 | Được dẫn trong phần "Xử lý" của từng FR và chi tiết hóa ở mục 5, 6 |

### 2.4. Giả định riêng của SRS

| ID | Giả định | Ảnh hưởng nếu sai |
|---|---|---|
| AS-SRS-01 | Đăng ký Buyer cần thêm *tên hiển thị* (bắt buộc); số điện thoại là tùy chọn | Đổi FR-AUTH-01 |
| AS-SRS-02 | Đăng ký Artisan cần thêm *số điện thoại* (bắt buộc), dùng làm liên hệ mặc định của showroom | Đổi FR-ADM-01 |
| AS-SRS-03 | "Artisan chưa duyệt chỉ thấy trang trạng thái hồ sơ" (BR-10) áp dụng cho khu vực làm việc; các trang công khai vẫn xem được như ma trận BRD §5.3 (F01–F03, F05) | Đổi FR-AUTH-05 |
| AS-SRS-04 | *Hạn nhận báo giá* và *hạn giao hàng* là ngày lịch. Hạn nhận báo giá có hiệu lực đến 23:59:59 giờ Việt Nam của ngày đó. "1–30 ngày" (BRULE-19) tính theo ngày lịch kể từ ngày đăng | Đổi FR-RFQ-04, FR-RFQ-11 |
| AS-SRS-05 | Yêu cầu báo giá có trường tùy chọn *Công đoạn cần gia công* để ghép hộ theo công đoạn chuyên môn (BR-35). Xem OI-SRS-04 | Ghép hộ chỉ còn theo danh mục |
| AS-SRS-06 | Các ngưỡng độ dài, khoảng giá trị chưa có trong BRD do SRS chọn và ghi trong bảng trường của từng FR | Chỉnh số trong FR |
| AS-SRS-07 | Trạng thái sản phẩm: Nháp → Công khai ⇄ Ẩn; không quay về Nháp. Lô chỉ tạo được cho sản phẩm Công khai hoặc Ẩn | Đổi FR-PROD-03, FR-BATCH-01 |
| AS-SRS-08 | "Thêm, bớt, đổi tên công đoạn" (BR-26) thực hiện trên từng mốc nhật ký; không có bộ công đoạn riêng theo hộ | Thêm FR quản lý bộ công đoạn |
| AS-SRS-09 | Tin tức có trạng thái Nháp / Đã đăng (BRD §7.7 bước 1–2). Nội dung là văn bản thuần có xuống dòng, kèm ảnh | Đổi FR-NEWS-01 |
| AS-SRS-10 | Một thao tác sinh tối đa **một** thông báo cho mỗi người nhận. Khi một thao tác kích hoạt đồng thời hai sự kiện (ST-20 + ST-10, ST-22 + ST-11), nội dung được gộp. Xem OI-SRS-06 | Đổi FR-NTF-01 |
| AS-SRS-11 | Khi Buyer bị khóa: yêu cầu, báo giá nhận được và phần việc giữ nguyên trạng thái; yêu cầu đang mở sẽ hết hạn theo luật thường hoặc bị Admin hủy. Xem OI-SRS-05 | Thêm side-effect cho FR-ADM-09 |
| AS-SRS-12 | Khóa tài khoản thực hiện được ở mọi trạng thái hồ sơ Artisan. Mở khóa trả lại đúng trạng thái hồ sơ trước khi khóa. Báo giá bị tự rút do khóa không tự khôi phục | Đổi mục 5.5 |
| AS-SRS-13 | Mật khẩu ban đầu của tài khoản do Admin tạo (BR-71) do hệ thống sinh và chỉ hiển thị **một lần** cho Admin để trao trực tiếp cho hộ. Tài khoản chưa đổi mật khẩu không gửi được báo giá; audit log ghi cả việc tạo tài khoản và lần đổi mật khẩu đầu (quyết định OI-SRS-07, v1.1) | Đổi FR-ADM-11 |
| AS-SRS-14 | Artisan không có thao tác tự ẩn showroom. Showroom đã công khai chỉ bị ẩn khi tài khoản bị khóa | Thêm FR ẩn showroom |
| AS-SRS-15 | Tâm làng Chàng Sơn (dùng cho BRULE-53 và vị trí mặc định của bản đồ) là tham số cấu hình. Xem OI-SRS-03 | – |
| AS-SRS-16 | Báo bàn giao tự đặt tiến độ phần việc = 100%. Tiến độ không bắt buộc tăng dần (cho phép đính chính) | Đổi FR-RFQ-16, FR-RFQ-18 |
| AS-SRS-17 | Lỗi dùng chung (không tìm thấy, quá tần suất, lỗi hệ thống, dữ liệu bị thay đổi bởi phiên khác) dùng mã module riêng `SYS`: `ERR-SYS-01 … 04`, do Thắng phụ trách (quyết định OI-SRS-08, v1.1) | Đổi mã lỗi |
| AS-SRS-18 | Kích thước trang: 24 sản phẩm (AS-19), 12 hộ, 20 yêu cầu, 10 tin tức, 20 thông báo, 20 dòng cho bảng quản trị, 50 dòng audit log | Chỉnh số |
| AS-SRS-19 | Sản phẩm chỉ hiển thị công khai khi đồng thời: sản phẩm Công khai, hộ Đã duyệt, không bị khóa, showroom đã công khai | Đổi FR-PROD-06 |
| AS-SRS-20 | Ảnh trong form đăng ký Artisan được gửi cùng hồ sơ trong một thao tác; Guest không có chức năng tải ảnh rời (F26) | Đổi FR-ADM-01 |

---

## 3. Use case

### 3.1. Sơ đồ tổng quan theo actor

```mermaid
flowchart LR
    G(["Guest"])
    B(["Buyer"])
    A(["Artisan"])
    AD(["Admin"])
    SYS(["Hệ thống"])

    subgraph M1["Tài khoản và quản trị"]
        UC01["UC-01 Đăng ký Buyer"]
        UC02["UC-02 Đăng nhập, đăng xuất"]
        UC03["UC-03 Hồ sơ cá nhân, đổi mật khẩu"]
        UC04["UC-04 Đăng ký Artisan"]
        UC05["UC-05 Duyệt, từ chối hồ sơ"]
        UC06["UC-06 Nộp lại hồ sơ"]
        UC07["UC-07 Khóa, mở khóa tài khoản"]
        UC08["UC-08 Admin tạo tài khoản Artisan"]
        UC09["UC-09 Xem audit log"]
    end

    subgraph M2["Trưng bày và truy xuất"]
        UC10["UC-10 Quản lý showroom"]
        UC11["UC-11 Xem danh bạ hộ, showroom"]
        UC12["UC-12 Quản lý sản phẩm"]
        UC13["UC-13 Xem sản phẩm"]
        UC14["UC-14 Tạo lô, ghi nhật ký"]
        UC15["UC-15 Xem, tải QR của lô"]
        UC16["UC-16 Quét QR truy xuất"]
        UC17["UC-17 Tải ảnh lên"]
    end

    subgraph M3["Sàn yêu cầu và báo giá"]
        UC18["UC-18 Soạn, đăng yêu cầu"]
        UC19["UC-19 Xem sàn yêu cầu"]
        UC20["UC-20 Sửa, hủy yêu cầu"]
        UC21["UC-21 Gửi báo giá kín"]
        UC22["UC-22 Sửa, rút, gửi lại báo giá"]
        UC23["UC-23 So sánh báo giá"]
        UC24["UC-24 Bàn bạc"]
        UC25["UC-25 Chốt báo giá"]
        UC26["UC-26 Thực hiện phần việc"]
        UC27["UC-27 Xác nhận đã nhận hàng"]
        UC28["UC-28 Tự động hết hạn"]
        UC29["UC-29 Hủy yêu cầu vi phạm"]
        UC30["UC-30 Theo dõi bảng điều phối"]
        UC35["UC-35 Yêu cầu của tôi, Báo giá của tôi"]
    end

    subgraph M4["Bản đồ, tin tức, thông báo"]
        UC31["UC-31 Xem bản đồ làng nghề"]
        UC32["UC-32 Quản lý tin tức"]
        UC33["UC-33 Đọc tin tức"]
        UC34["UC-34 Xem thông báo"]
    end

    G --> UC01 & UC04 & UC11 & UC13 & UC16 & UC19 & UC31 & UC33
    B --> UC02 & UC03 & UC18 & UC20 & UC23 & UC24 & UC25 & UC27 & UC35 & UC34 & UC17
    A --> UC02 & UC03 & UC06 & UC10 & UC12 & UC14 & UC15 & UC17 & UC21 & UC22 & UC24 & UC26 & UC35 & UC34
    AD --> UC02 & UC05 & UC07 & UC08 & UC09 & UC29 & UC30 & UC32 & UC34
    SYS --> UC28
```

Buyer, Artisan, Admin kế thừa mọi use case của Guest (trừ UC-01, UC-04).

### 3.2. Đặc tả use case

Luồng thay thế ký hiệu `A`, ngoại lệ ký hiệu `E`. Các lỗi dùng chung (chưa đăng nhập, không đủ quyền) không lặp lại ở từng UC.

**UC-01 – Đăng ký tài khoản Buyer**

| Mục | Nội dung |
|---|---|
| Actor | Guest |
| Tiền điều kiện | Chưa đăng nhập |
| Luồng chính | 1. Guest mở form đăng ký Buyer. 2. Nhập email, mật khẩu, tên hiển thị, (tùy chọn) số điện thoại. 3. Hệ thống kiểm tra dữ liệu, tạo tài khoản Buyer. 4. Hệ thống đăng nhập luôn và đưa về trang đang xem trước đó (hoặc trang chủ) |
| Thay thế / ngoại lệ | E1 Email đã tồn tại → ERR-AUTH-04. E2 Mật khẩu không đạt → ERR-AUTH-05. E3 Trường khác sai → ERR-AUTH-11 |
| Hậu điều kiện | Có tài khoản Buyer ở trạng thái Hoạt động, có phiên đăng nhập |
| BR · FR | BR-02 · FR-AUTH-01 |

**UC-02 – Đăng nhập, đăng xuất**

| Mục | Nội dung |
|---|---|
| Actor | Buyer, Artisan, Admin |
| Tiền điều kiện | Có tài khoản |
| Luồng chính | 1. Nhập email, mật khẩu. 2. Hệ thống xác thực, tạo phiên. 3. Chuyển tới trang làm việc theo vai trò, hoặc trang đang xem dở. 4. Người dùng bấm Đăng xuất, phiên bị hủy |
| Thay thế / ngoại lệ | A1 Tài khoản do Admin tạo, đăng nhập lần đầu → buộc đổi mật khẩu (FR-AUTH-08). A2 Artisan Chờ duyệt / Từ chối → vào trang trạng thái hồ sơ (SCR-19). E1 Sai thông tin → ERR-AUTH-06. E2 Sai 5 lần trong 15 phút → ERR-AUTH-07. E3 Tài khoản bị khóa → ERR-AUTH-08 kèm lý do |
| Hậu điều kiện | Có phiên hợp lệ / phiên đã hủy |
| BR · FR | BR-03, BR-01 · FR-AUTH-02 … FR-AUTH-06 |

**UC-03 – Quản lý hồ sơ cá nhân, đổi mật khẩu**

| Mục | Nội dung |
|---|---|
| Actor | Buyer, Artisan, Admin |
| Tiền điều kiện | Đã đăng nhập |
| Luồng chính | 1. Mở trang hồ sơ cá nhân. 2. Sửa tên hiển thị, số điện thoại, lưu. 3. (Tùy chọn) nhập mật khẩu hiện tại và mật khẩu mới để đổi |
| Thay thế / ngoại lệ | E1 Mật khẩu hiện tại sai → ERR-AUTH-09. E2 Mật khẩu mới không đạt / trùng cũ → ERR-AUTH-05 / ERR-AUTH-13. |
| Hậu điều kiện | Hồ sơ được cập nhật; mật khẩu cũ hết hiệu lực, các phiên khác bị hủy |
| BR · FR | BR-05 · FR-AUTH-07, FR-AUTH-08 |

**UC-04 – Đăng ký Artisan kèm hồ sơ xét duyệt**

| Mục | Nội dung |
|---|---|
| Actor | Guest (người làm nghề) |
| Tiền điều kiện | Chưa đăng nhập |
| Luồng chính | 1. Mở form đăng ký Artisan. 2. Nhập thông tin tài khoản và hồ sơ (tên chủ hộ, CCCD, địa chỉ xưởng, ảnh xưởng, giấy chứng nhận). 3. Hệ thống kiểm tra, tạo tài khoản Artisan với hồ sơ Chờ duyệt. 4. Hệ thống thông báo cho Admin (NTF-18), đưa Artisan tới trang trạng thái hồ sơ |
| Thay thế / ngoại lệ | E1 CCCD sai định dạng → ERR-ADM-02. E2 CCCD đã thuộc hồ sơ Chờ duyệt / Đã duyệt → ERR-ADM-03. E3 CCCD trùng Admin → ERR-ADM-04. E4 Thiếu ảnh xưởng → ERR-ADM-05. E5 Email trùng → ERR-AUTH-04 |
| Hậu điều kiện | Hồ sơ nằm trong hàng chờ duyệt; Artisan chưa có quyền nghiệp vụ |
| BR · FR | BR-08, BR-10, BR-12 · FR-ADM-01, FR-ADM-02 |

**UC-05 – Duyệt / từ chối hồ sơ Artisan**

| Mục | Nội dung |
|---|---|
| Actor | Admin |
| Tiền điều kiện | Có hồ sơ Chờ duyệt |
| Luồng chính | 1. Admin mở hàng chờ duyệt. 2. Mở chi tiết một hồ sơ (thấy đủ CCCD, ảnh, lịch sử các lần nộp). 3. Bấm Duyệt. 4. Hệ thống chuyển hồ sơ sang Đã duyệt, ghi audit log, gửi NTF-16 |
| Thay thế / ngoại lệ | A1 Bấm Từ chối, nhập lý do ≥ 10 ký tự → hồ sơ Từ chối, NTF-17. E1 Lý do thiếu → ERR-ADM-06. E2 Hồ sơ đã được Admin khác xử lý → ERR-ADM-07 |
| Hậu điều kiện | Artisan Đã duyệt có đủ quyền nghiệp vụ; hoặc thấy lý do từ chối |
| BR · FR | BR-09, BR-10 · FR-ADM-03 … FR-ADM-06, FR-ADM-12 |

**UC-06 – Nộp lại hồ sơ**

| Mục | Nội dung |
|---|---|
| Actor | Artisan (Từ chối) |
| Tiền điều kiện | Hồ sơ ở trạng thái Từ chối |
| Luồng chính | 1. Artisan mở trang trạng thái hồ sơ, đọc lý do. 2. Sửa hồ sơ. 3. Bấm Nộp lại. 4. Hệ thống kiểm tra lại như UC-04, chuyển về Chờ duyệt, gửi NTF-18 |
| Thay thế / ngoại lệ | E1 Hồ sơ không ở Từ chối → ERR-ADM-08. E2 CCCD nay đã thuộc hồ sơ khác → ERR-ADM-03 |
| Hậu điều kiện | Hồ sơ Chờ duyệt; lần từ chối trước được giữ trong lịch sử |
| BR · FR | BR-11 · FR-ADM-07 |

**UC-07 – Khóa / mở khóa tài khoản**

| Mục | Nội dung |
|---|---|
| Actor | Admin |
| Tiền điều kiện | Tài khoản đích là Buyer hoặc Artisan |
| Luồng chính | 1. Admin tìm tài khoản trong danh sách. 2. Bấm Khóa, nhập lý do. 3. Hệ thống khóa tài khoản, hủy phiên, áp dụng BRULE-07 (với Artisan), ghi audit log |
| Thay thế / ngoại lệ | A1 Mở khóa tài khoản đang bị khóa. E1 Lý do thiếu → ERR-ADM-06. E2 Tài khoản đích là Admin → ERR-ADM-10. E3 Trạng thái không phù hợp → ERR-ADM-09 |
| Hậu điều kiện | Tài khoản không đăng nhập được; nội dung công khai của Artisan bị ẩn; báo giá Submitted thành Withdrawn |
| BR · FR | BR-06 · FR-ADM-08 … FR-ADM-10, FR-BID-12 |

**UC-08 – Admin tạo tài khoản Artisan trực tiếp**

| Mục | Nội dung |
|---|---|
| Actor | Admin |
| Tiền điều kiện | – |
| Luồng chính | 1. Admin mở form tạo tài khoản hộ. 2. Nhập hồ sơ như UC-04 (không nhập mật khẩu). 3. Hệ thống tạo tài khoản Đã duyệt, sinh mật khẩu ban đầu, hiển thị một lần. 4. Ghi audit log |
| Thay thế / ngoại lệ | E1 … E5 như UC-04 |
| Hậu điều kiện | Tài khoản Đã duyệt, có cờ "phải đổi mật khẩu ở lần đăng nhập đầu" |
| BR · FR | BR-71 · FR-ADM-11, FR-AUTH-08 |

**UC-09 – Xem audit log**

| Mục | Nội dung |
|---|---|
| Actor | Admin |
| Tiền điều kiện | – |
| Luồng chính | 1. Admin mở trang audit log. 2. Lọc theo khoảng thời gian, loại thao tác. 3. Xem danh sách mới nhất trước |
| Thay thế / ngoại lệ | E1 Khoảng thời gian không hợp lệ → ERR-ADM-11 |
| Hậu điều kiện | Không thay đổi dữ liệu (chỉ đọc) |
| BR · FR | BR-67, BR-68 · FR-ADM-12, FR-ADM-13 |

**UC-10 – Quản lý showroom**

| Mục | Nội dung |
|---|---|
| Actor | Artisan (Đã duyệt) |
| Tiền điều kiện | Đã đăng nhập, không bị khóa |
| Luồng chính | 1. Khai hồ sơ xưởng, chứng nhận, thư viện ảnh, danh mục và công đoạn chuyên môn. 2. Chọn vị trí xưởng trên bản đồ. 3. Khai giờ mở cửa và cờ nhận khách. 4. Bấm Công khai. 5. Hệ thống kiểm tra BRULE-09, cấp URL cố định, công khai showroom |
| Thay thế / ngoại lệ | A1 Chọn sản phẩm nổi bật, sắp thứ tự bộ sưu tập. E1 Thiếu thông tin tối thiểu → ERR-SHOW-02. E2 Tọa độ ngoài vùng làng → ERR-SHOW-03. E3 Giờ đóng ≤ giờ mở → ERR-SHOW-04 |
| Hậu điều kiện | Showroom công khai, có pin trên bản đồ |
| BR · FR | BR-13, BR-14, BR-16, BR-17 · FR-SHOW-01 … FR-SHOW-07, FR-SHOW-10 |

**UC-11 – Xem danh bạ hộ và showroom**

| Mục | Nội dung |
|---|---|
| Actor | Guest (và mọi vai trò) |
| Tiền điều kiện | – |
| Luồng chính | 1. Mở danh bạ hộ. 2. Lọc theo danh mục / công đoạn chuyên môn. 3. Mở một showroom, xem các khối nội dung, lô gần đây |
| Thay thế / ngoại lệ | E1 URL showroom không tồn tại hoặc showroom đang ẩn → SCR-15 (ERR-SHOW-06) có đường về danh bạ |
| Hậu điều kiện | – |
| BR · FR | BR-01, BR-14, BR-15, BR-30 · FR-SHOW-08, FR-SHOW-09, FR-SHOW-11, FR-QR-05 |

**UC-12 – Quản lý sản phẩm**

| Mục | Nội dung |
|---|---|
| Actor | Artisan (Đã duyệt) |
| Tiền điều kiện | – |
| Luồng chính | 1. Tạo sản phẩm: tên, danh mục, mô tả, chất liệu, kích thước, giá tham khảo, ảnh. 2. Lưu ở Nháp hoặc Công khai. 3. Sửa, chuyển Ẩn / Công khai khi cần |
| Thay thế / ngoại lệ | A1 Xóa sản phẩm chưa có lô. E1 Công khai khi chưa có ảnh → ERR-PROD-02. E2 Xóa sản phẩm đã có lô → ERR-PROD-03 |
| Hậu điều kiện | Sản phẩm Công khai xuất hiện ở danh sách và showroom |
| BR · FR | BR-19 · FR-PROD-02 … FR-PROD-05 |

**UC-13 – Xem danh mục và chi tiết sản phẩm**

| Mục | Nội dung |
|---|---|
| Actor | Guest (và mọi vai trò) |
| Tiền điều kiện | – |
| Luồng chính | 1. Mở danh sách sản phẩm. 2. Lọc theo hộ hoặc phân loại; (Should) tìm từ khóa, sắp xếp. 3. Mở chi tiết: thư viện ảnh, giá tham khảo, link showroom, lô gần đây |
| Thay thế / ngoại lệ | A1 Buyer bấm "Yêu cầu báo giá theo mẫu này" → UC-18. E1 Sản phẩm không công khai → ERR-PROD-04 |
| Hậu điều kiện | – |
| BR · FR | BR-18, BR-20, BR-21, BR-22 · FR-PROD-01, FR-PROD-06 … FR-PROD-08 |

**UC-14 – Tạo lô và ghi nhật ký sản xuất**

| Mục | Nội dung |
|---|---|
| Actor | Artisan (Đã duyệt) |
| Tiền điều kiện | Có sản phẩm Công khai hoặc Ẩn của chính mình |
| Luồng chính | 1. Tạo lô: số lượng, ngày bắt đầu. 2. Hệ thống cấp mã lô, sinh QR, lô ở Đang sản xuất. 3. Thêm mốc nhật ký: công đoạn, ngày, mô tả, ảnh. 4. Lặp bước 3. 5. Đánh dấu Hoàn thành |
| Thay thế / ngoại lệ | A1 Sửa / xóa mốc khi lô Đang sản xuất. E1 Mốc không ảnh → ERR-BATCH-03. E2 Ngày tương lai → ERR-BATCH-04. E3 Sửa mốc của lô Hoàn thành → ERR-BATCH-06. E4 Hoàn thành khi chưa có mốc → ERR-BATCH-07 |
| Hậu điều kiện | Dòng thời gian của lô hiển thị trên trang QR |
| BR · FR | BR-24, BR-25, BR-26, BR-29 · FR-BATCH-01 … FR-BATCH-07 |

**UC-15 – Xem và tải QR của lô**

| Mục | Nội dung |
|---|---|
| Actor | Artisan (Đã duyệt) |
| Tiền điều kiện | Lô thuộc Artisan |
| Luồng chính | 1. Mở chi tiết lô. 2. Thấy ảnh QR và URL công khai. 3. Bấm Tải ảnh QR |
| Thay thế / ngoại lệ | E1 Không dựng được ảnh → ERR-QR-02 |
| Hậu điều kiện | Có tệp ảnh QR để in |
| BR · FR | BR-27 · FR-QR-01, FR-QR-02 |

**UC-16 – Quét QR truy xuất nguồn gốc**

| Mục | Nội dung |
|---|---|
| Actor | Guest |
| Tiền điều kiện | Có QR của một lô |
| Luồng chính | 1. Quét QR bằng camera điện thoại. 2. Trình duyệt mở URL của lô, không cần đăng nhập. 3. Hệ thống hiển thị phần (a) tóm tắt showroom và phần (b) sản phẩm, lô, dòng thời gian từ mốc sớm nhất. 4. (Tùy chọn) mở showroom, sản phẩm, bản đồ |
| Thay thế / ngoại lệ | A1 Lô chưa có mốc → "Lô đang được chuẩn bị". A2 Hộ bị khóa → nhãn "Hộ đang tạm ngừng hoạt động", không có link showroom. E1 Mã lô không tồn tại → ERR-QR-01 |
| Hậu điều kiện | – |
| BR · FR | BR-28 · FR-QR-03, FR-QR-04 |

**UC-17 – Tải ảnh lên**

| Mục | Nội dung |
|---|---|
| Actor | Artisan, Buyer, Admin (theo F26) |
| Tiền điều kiện | Đang ở một form có trường ảnh |
| Luồng chính | 1. Chọn tối đa 10 ảnh. 2. Hệ thống kiểm tra từng tệp, xử lý thành 3 kích thước, báo tiến trình. 3. Người dùng xem trước, xóa, sắp thứ tự, nhập mô tả thay thế. 4. Lưu form |
| Thay thế / ngoại lệ | E1 Tệp sai loại / quá cỡ → từ chối riêng tệp đó (ERR-MEDIA-01, ERR-MEDIA-02), tệp khác vẫn nhận. E2 Quá 10 tệp → ERR-MEDIA-03 |
| Hậu điều kiện | Ảnh gắn với đối tượng, có đủ 3 kích thước |
| BR · FR | BR-64, BR-65 · FR-MEDIA-01 … FR-MEDIA-08 |

**UC-18 – Soạn và đăng yêu cầu báo giá**

| Mục | Nội dung |
|---|---|
| Actor | Buyer |
| Tiền điều kiện | Đã đăng nhập |
| Luồng chính | 1. Mở form yêu cầu (trống, hoặc điền sẵn từ một sản phẩm). 2. Nhập nội dung, lưu nháp (Draft). 3. Bấm Đăng. 4. Hệ thống kiểm tra BRULE-19, chuyển Sent, hiện trên sàn. 5. Hệ thống thông báo các hộ phù hợp (NTF-01) |
| Thay thế / ngoại lệ | A1 Xóa nháp. E1 Hạn nhận báo giá sai → ERR-RFQ-02. E2 Hạn giao sai → ERR-RFQ-03. E3 Trường khác sai → ERR-RFQ-01 |
| Hậu điều kiện | Yêu cầu Sent, nhận được báo giá |
| BR · FR | BR-32, BR-33, BR-34, BR-35 · FR-RFQ-01 … FR-RFQ-05 |

**UC-19 – Xem sàn yêu cầu**

| Mục | Nội dung |
|---|---|
| Actor | Guest, Buyer, Artisan, Admin |
| Tiền điều kiện | – |
| Luồng chính | 1. Mở sàn, thấy danh sách rút gọn. 2. Lọc theo trạng thái, danh mục. 3. Mở chi tiết một yêu cầu; hệ thống trả nội dung theo lớp người xem (mục 6.2) |
| Thay thế / ngoại lệ | A1 Guest mở chi tiết → chỉ thấy phần rút gọn và lời mời đăng nhập (BRULE-57). A2 Artisan Đã duyệt thấy nhãn "Phù hợp với xưởng của bạn" và nút Gửi báo giá. E1 Yêu cầu Draft hoặc bị Admin hủy, người xem không liên quan → ERR-RFQ-15 |
| Hậu điều kiện | – |
| BR · FR | BR-01, BR-35, BR-36 · FR-RFQ-05 … FR-RFQ-07 |

**UC-20 – Sửa / hủy yêu cầu**

| Mục | Nội dung |
|---|---|
| Actor | Buyer chủ yêu cầu |
| Tiền điều kiện | Yêu cầu ở Sent hoặc Bidding |
| Luồng chính | 1. Mở yêu cầu của mình. 2. (Sent, chưa có báo giá) sửa nội dung, lưu. 3. Hoặc bấm Hủy và xác nhận. 4. Hệ thống chuyển Cancelled, vô hiệu các báo giá Submitted, thông báo các hộ đã báo giá (NTF-08) |
| Thay thế / ngoại lệ | E1 Sửa khi đã Bidding → ERR-RFQ-05. E2 Hủy khi đã Accepted trở đi → ERR-RFQ-07. E3 Đồng thời với thao tác khác → ERR-RFQ-13 |
| Hậu điều kiện | Yêu cầu được cập nhật, hoặc Cancelled và chỉ đọc |
| BR · FR | BR-40 · FR-RFQ-08, FR-RFQ-09 |

**UC-21 – Gửi báo giá kín**

| Mục | Nội dung |
|---|---|
| Actor | Artisan (Đã duyệt) |
| Tiền điều kiện | Yêu cầu Sent / Bidding, chưa quá hạn nhận báo giá; Artisan chưa có báo giá cho yêu cầu này |
| Luồng chính | 1. Mở chi tiết yêu cầu, bấm Gửi báo giá. 2. Nhập đơn giá, số lượng nhận, ngày hoàn thành, ghi chú, ảnh mẫu. 3. Hệ thống tạo báo giá Submitted phiên bản 1, mở kênh bàn bạc. 4. Nếu là báo giá đầu tiên, yêu cầu chuyển Bidding. 5. Buyer nhận NTF-02 |
| Thay thế / ngoại lệ | A1 Ngày hoàn thành sau hạn giao → cảnh báo, vẫn cho gửi. E1 Đã có báo giá → ERR-BID-05. E2 Quá hạn → ERR-BID-06. E3 Yêu cầu đã chốt / đóng → ERR-BID-07 / ERR-BID-08. E4 Dữ liệu sai → ERR-BID-02 … ERR-BID-04 |
| Hậu điều kiện | Số báo giá công khai tăng 1; nội dung báo giá chỉ Buyer chủ và Artisan chủ thấy |
| BR · FR | BR-37 · FR-BID-01, FR-BID-08 |

**UC-22 – Sửa / rút / gửi lại báo giá**

| Mục | Nội dung |
|---|---|
| Actor | Artisan chủ báo giá |
| Tiền điều kiện | Yêu cầu đang Bidding |
| Luồng chính | 1. Mở báo giá của mình. 2. Sửa nội dung, lưu. 3. Hệ thống tạo phiên bản mới, giữ nguyên phiên bản cũ, gửi NTF-03 cho Buyer |
| Thay thế / ngoại lệ | A1 Rút báo giá → Withdrawn, số báo giá giảm 1, NTF-04. A2 Gửi lại báo giá đã rút khi còn hạn → Submitted, phiên bản +1. E1 Yêu cầu đã chốt → ERR-BID-07. E2 Đồng thời với thao tác chốt và thua → ERR-BID-07 hoặc ERR-BID-15. E3 Gửi lại sau hạn → ERR-BID-06 |
| Hậu điều kiện | Chỉ phiên bản mới nhất có hiệu lực |
| BR · FR | BR-38 · FR-BID-02 … FR-BID-05 |

**UC-23 – So sánh báo giá**

| Mục | Nội dung |
|---|---|
| Actor | Buyer chủ yêu cầu |
| Tiền điều kiện | Yêu cầu có ≥ 1 báo giá |
| Luồng chính | 1. Mở trang quản lý yêu cầu. 2. Xem bảng báo giá: hộ, đơn giá, số lượng nhận, thành tiền, ngày hoàn thành, số phiên bản, link showroom. 3. Sắp xếp theo đơn giá / ngày hoàn thành. 4. Mở lịch sử phiên bản của một báo giá |
| Thay thế / ngoại lệ | A1 Báo giá có ngày hoàn thành sau hạn giao → nhãn "Trễ hạn giao" |
| Hậu điều kiện | – |
| BR · FR | BR-39 · FR-BID-05, FR-BID-06 |

**UC-24 – Bàn bạc**

| Mục | Nội dung |
|---|---|
| Actor | Buyer chủ yêu cầu, Artisan chủ báo giá |
| Tiền điều kiện | Kênh của báo giá đang mở (BRULE-26) |
| Luồng chính | 1. Mở kênh gắn với báo giá. 2. Hệ thống đánh dấu các tin của bên kia là đã đọc. 3. Soạn tin (chữ, tối đa 3 ảnh), gửi. 4. Bên còn lại nhận NTF-05 |
| Thay thế / ngoại lệ | E1 Kênh chỉ đọc → ERR-BID-11. E2 Tin rỗng / quá dài / quá ảnh → ERR-BID-12 |
| Hậu điều kiện | Tin nhắn được lưu theo thứ tự thời gian |
| BR · FR | BR-45 · FR-BID-09, FR-BID-10 |

**UC-25 – Chốt báo giá**

| Mục | Nội dung |
|---|---|
| Actor | Buyer chủ yêu cầu |
| Tiền điều kiện | Yêu cầu Bidding, có ≥ 1 báo giá Submitted |
| Luồng chính | 1. Buyer tích chọn một hoặc nhiều báo giá; hệ thống hiển thị tổng số lượng đã chọn so với số lượng yêu cầu. 2. Bấm Chốt, xác nhận. 3. Hệ thống kiểm tra BRULE-27, BRULE-34. 4. Trong một thao tác nguyên tử: yêu cầu → Accepted; báo giá được chọn → Accepted; báo giá Submitted còn lại → Rejected; tạo phần việc. 5. Gửi NTF-06, NTF-07; mở thông tin liên hệ của Buyer cho hộ được chọn |
| Thay thế / ngoại lệ | E1 Tổng chưa đủ → ERR-RFQ-10 (nêu số còn thiếu). E2 Một báo giá đã có phiên bản mới → ERR-RFQ-11, hiển thị dữ liệu mới nhất. E3 Một báo giá không còn Submitted → ERR-RFQ-12. E4 Yêu cầu đã chốt / hủy / hết hạn → ERR-RFQ-07 / 09 / 08. E5 Thua một thao tác đồng thời → ERR-RFQ-13 |
| Hậu điều kiện | Hoặc toàn bộ thay đổi được áp dụng, hoặc không có gì thay đổi |
| BR · FR | BR-47, BR-48 · FR-RFQ-13, FR-RFQ-14, FR-BID-13 |

**UC-26 – Thực hiện phần việc**

| Mục | Nội dung |
|---|---|
| Actor | Artisan được chọn |
| Tiền điều kiện | Có phần việc ở Awarded |
| Luồng chính | 1. Bấm Bắt đầu sản xuất → phần việc In Production (yêu cầu chuyển In Production nếu là phần việc đầu tiên). 2. Cập nhật tiến độ (phần trăm, ghi chú). 3. Gắn một hoặc nhiều lô của mình. 4. Bấm Báo bàn giao → Handed Over |
| Thay thế / ngoại lệ | E1 Bàn giao khi chưa gắn lô → ERR-RFQ-18. E2 Gắn lô của hộ khác → ERR-RFQ-19. E3 Sai trạng thái → ERR-RFQ-17. E4 Đổi lô sau bàn giao → ERR-RFQ-21 |
| Hậu điều kiện | Buyer theo dõi được tiến độ và truy xuất được lô |
| BR · FR | BR-49, BR-50, BR-51 · FR-RFQ-15 … FR-RFQ-18, FR-RFQ-20, FR-RFQ-25 |

**UC-27 – Xác nhận đã nhận hàng**

| Mục | Nội dung |
|---|---|
| Actor | Buyer chủ yêu cầu |
| Tiền điều kiện | Phần việc ở Handed Over |
| Luồng chính | 1. Mở trang quản lý yêu cầu. 2. Bấm "Đã nhận hàng" ở một phần việc, xác nhận. 3. Phần việc → Delivered. 4. Nếu mọi phần việc đã Delivered, yêu cầu → Delivered, toàn bộ thành chỉ đọc |
| Thay thế / ngoại lệ | E1 Phần việc chưa Handed Over → ERR-RFQ-22. A1 Bấm trùng → chỉ ghi nhận một lần |
| Hậu điều kiện | Hộ nhận NTF-13; các bên nhận NTF-15 khi yêu cầu Delivered |
| BR · FR | BR-51 · FR-RFQ-19, FR-RFQ-20 |

**UC-28 – Tự động hết hạn yêu cầu**

| Mục | Nội dung |
|---|---|
| Actor | Hệ thống |
| Tiền điều kiện | Yêu cầu ở Sent / Bidding |
| Luồng chính | 1. Mỗi chu kỳ ≤ 15 phút, và mỗi khi có thao tác trên yêu cầu, hệ thống kiểm tra hạn. 2. Qua hạn nhận báo giá mà không có báo giá Submitted → Expired. 3. Qua hạn nhận báo giá 7 ngày mà chưa chốt → Expired, báo giá Submitted → Void. 4. Gửi NTF-10 |
| Thay thế / ngoại lệ | E1 Đồng thời với thao tác chốt → chỉ một thao tác thành công |
| Hậu điều kiện | Yêu cầu Expired, chỉ đọc |
| BR · FR | BR-41 · FR-RFQ-11 |

**UC-29 – Hủy / ẩn yêu cầu vi phạm**

| Mục | Nội dung |
|---|---|
| Actor | Admin |
| Tiền điều kiện | Yêu cầu ở Sent hoặc Bidding |
| Luồng chính | 1. Admin mở yêu cầu từ sàn hoặc bảng điều phối. 2. Bấm Hủy yêu cầu vi phạm, nhập lý do. 3. Hệ thống chuyển Cancelled, ẩn khỏi sàn, vô hiệu báo giá Submitted, ghi audit log, gửi NTF-09 |
| Thay thế / ngoại lệ | E1 Lý do thiếu → ERR-RFQ-14. E2 Yêu cầu đã Accepted trở đi → ERR-RFQ-07 |
| Hậu điều kiện | Yêu cầu không còn trên sàn; Buyer và các hộ đã báo giá vẫn thấy trong trang cá nhân kèm lý do |
| BR · FR | BR-43 · FR-RFQ-10, FR-ADM-12 |

**UC-30 – Theo dõi bảng điều phối đơn**

| Mục | Nội dung |
|---|---|
| Actor | Admin |
| Tiền điều kiện | – |
| Luồng chính | 1. Admin mở bảng điều phối, thấy mọi yêu cầu (trừ Draft) với trạng thái và số báo giá. 2. Với yêu cầu đã chốt: thấy các hộ được chia, số lượng, trạng thái và tiến độ từng phần việc. 3. Mở chi tiết một yêu cầu đã đóng để xem báo giá, kênh bàn bạc, lịch sử (chỉ đọc; có ghi audit log) |
| Thay thế / ngoại lệ | E1 Mở chi tiết báo giá khi yêu cầu còn Sent / Bidding → ERR-RFQ-24 |
| Hậu điều kiện | Không có thay đổi nào về phân bổ |
| BR · FR | BR-52, BR-53, BR-67 · FR-RFQ-22 … FR-RFQ-24 |

**UC-31 – Xem bản đồ làng nghề**

| Mục | Nội dung |
|---|---|
| Actor | Guest (và mọi vai trò) |
| Tiền điều kiện | – |
| Luồng chính | 1. Mở trang Bản đồ, bản đồ căn giữa làng, hiện pin các xưởng. 2. Bật bộ lọc: đang mở cửa, có trải nghiệm, danh mục. 3. Bấm một pin, xem popup. 4. Bấm link showroom |
| Thay thế / ngoại lệ | E1 Không tải được nền bản đồ → ERR-MAP-01, hiện danh sách xưởng thay thế |
| Hậu điều kiện | – |
| BR · FR | BR-54, BR-55, BR-56 · FR-MAP-01 … FR-MAP-04 |

**UC-32 – Quản lý tin tức**

| Mục | Nội dung |
|---|---|
| Actor | Admin |
| Tiền điều kiện | – |
| Luồng chính | 1. Admin soạn tin: tiêu đề, loại, nội dung, ảnh. 2. Lưu nháp hoặc Đăng. 3. (Tùy chọn) ghim. 4. Sửa, gỡ ghim, xóa tin khi cần. Mọi thao tác ghi audit log |
| Thay thế / ngoại lệ | E1 Ghim tin thứ 4 → ERR-NEWS-03. E2 Dữ liệu sai → ERR-NEWS-01 |
| Hậu điều kiện | Tin đã đăng xuất hiện trên trang tin trong ≤ 1 phút |
| BR · FR | BR-57, BR-59 · FR-NEWS-01 … FR-NEWS-03, FR-NEWS-06 |

**UC-33 – Đọc tin tức**

| Mục | Nội dung |
|---|---|
| Actor | Guest, Buyer, Artisan |
| Tiền điều kiện | – |
| Luồng chính | 1. Mở trang tin tức (tin ghim trên đầu, còn lại mới nhất trước). 2. Lọc theo loại. 3. Mở chi tiết |
| Thay thế / ngoại lệ | E1 Tin nháp, tin đã xóa → ERR-NEWS-04 |
| Hậu điều kiện | – |
| BR · FR | BR-58 · FR-NEWS-04, FR-NEWS-05 |

**UC-34 – Xem thông báo**

| Mục | Nội dung |
|---|---|
| Actor | Buyer, Artisan, Admin |
| Tiền điều kiện | Đã đăng nhập |
| Luồng chính | 1. Thấy số thông báo chưa đọc trên thanh điều hướng. 2. Mở danh sách thông báo. 3. Bấm một thông báo → được đánh dấu đã đọc và mở trang liên quan |
| Thay thế / ngoại lệ | A1 Đánh dấu tất cả đã đọc. E1 Đối tượng liên quan không còn truy cập được → ERR-NTF-02 |
| Hậu điều kiện | Số chưa đọc giảm tương ứng |
| BR · FR | BR-61, BR-62 · FR-NTF-01 … FR-NTF-04 |

**UC-35 – Yêu cầu của tôi / Báo giá của tôi**

| Mục | Nội dung |
|---|---|
| Actor | Buyer, Artisan (Đã duyệt) |
| Tiền điều kiện | Đã đăng nhập |
| Luồng chính | 1. Buyer mở "Yêu cầu của tôi": mọi yêu cầu của mình, trạng thái, số báo giá. 2. Artisan mở "Báo giá của tôi": mọi báo giá, trạng thái báo giá và trạng thái yêu cầu. 3. Lọc theo trạng thái, mở chi tiết |
| Thay thế / ngoại lệ | A1 Yêu cầu bị Admin hủy vẫn hiện kèm lý do (BRULE-51) |
| Hậu điều kiện | – |
| BR · FR | BR-42 · FR-RFQ-12, FR-BID-07 |

---

## 4. Yêu cầu chức năng

### 4.0. Quy ước chung cho mọi FR

**Kiểu dữ liệu nghiệp vụ dùng chung**

| Kiểu | Quy tắc |
|---|---|
| Văn bản | Độ dài tính theo ký tự sau khi cắt khoảng trắng đầu / cuối. Trường chỉ gồm khoảng trắng coi như trống. Mọi nội dung do người dùng nhập được hiển thị dưới dạng văn bản thuần (không thực thi mã nhúng) |
| Email | Đúng dạng địa chỉ email, ≤ 254 ký tự, so sánh không phân biệt hoa thường |
| Số điện thoại | 10 chữ số, bắt đầu bằng `0` |
| Tiền (VND) | Số nguyên, không có phần thập phân |
| Ngày | Ngày lịch theo giờ Việt Nam |
| Thời điểm | Ngày giờ đến giây; hiển thị `dd/mm/yyyy HH:mm` |
| Ảnh | Tham chiếu tới ảnh đã tải lên qua FR-MEDIA-01, do chính người dùng tải, đúng ngữ cảnh. Sai → ERR-MEDIA-10 |
| Lý do | Văn bản 10–500 ký tự (BRULE-04) |
| Danh sách có phân trang | Tham số: số trang (≥ 1). Kích thước trang cố định theo AS-SRS-18. Kết quả kèm tổng số bản ghi |

**Kiểm tra chung** (áp dụng trước phần "Xử lý" của mọi FR, không lặp lại trong từng FR)

| Thứ tự | Kiểm tra | Lỗi |
|---|---|---|
| 1 | FR yêu cầu đăng nhập mà chưa có phiên / phiên hết hạn | ERR-AUTH-01 / ERR-AUTH-02 |
| 2 | Tài khoản bị khóa | ERR-AUTH-08 |
| 3 | Tài khoản còn cờ "phải đổi mật khẩu" và FR không phải FR-AUTH-04, FR-AUTH-08 | ERR-AUTH-10 |
| 4 | Vai trò, trạng thái hồ sơ Artisan không khớp cột "Quyền" | ERR-AUTH-03 |
| 5 | Đối tượng kín mà người dùng không được biết tới sự tồn tại | Mã "không tìm thấy" của module (không dùng ERR-AUTH-03, tránh lộ sự tồn tại) |
| 6 | Người dùng thấy được đối tượng nhưng không sở hữu | ERR-AUTH-03 |
| 7 | Dữ liệu vào | Trả **tất cả** trường lỗi trong một lần; form giữ nguyên dữ liệu đã nhập (NFR-12) |

"Artisan" trong cột Quyền luôn hiểu là Artisan **Đã duyệt, không bị khóa**, trừ khi ghi khác. Cột **BB**: ✔ bắt buộc, – tùy chọn. **AC** viết theo G (Given) – W (When) – T (Then).

---

### 4.1. AUTH – Tài khoản, phân quyền (Thắng)

#### FR-AUTH-01 · Đăng ký tài khoản Buyer · Must

**Mô tả & quyền.** Guest tự tạo tài khoản vai trò Buyer. BR-02.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Email | Tên đăng nhập | ✔ | Kiểu Email; duy nhất toàn hệ thống (BRULE-02) |
| Mật khẩu | – | ✔ | 8–72 ký tự; có ≥ 1 chữ cái và ≥ 1 chữ số |
| Tên hiển thị | Tên cá nhân / đơn vị mua | ✔ | 2–60 ký tự |
| Số điện thoại | Liên hệ | – | Kiểu Số điện thoại |

**Xử lý.** (1) Kiểm tra dữ liệu. (2) Tạo tài khoản vai trò Buyer, trạng thái Hoạt động; mật khẩu không lưu ở dạng đọc được (NFR-06.1). (3) Tạo phiên đăng nhập. (4) Hai đăng ký cùng email đồng thời: đúng một thành công.

**Kết quả / lỗi.** Tài khoản + phiên. ERR-AUTH-04, ERR-AUTH-05, ERR-AUTH-11, ERR-SYS-02.

**AC.** (1) **G** email chưa tồn tại, mật khẩu `quat2026` **W** gửi form **T** tài khoản Buyer được tạo, người dùng ở trạng thái đã đăng nhập. (2) **G** email đã tồn tại (khác hoa thường) **W** gửi **T** ERR-AUTH-04, không có tài khoản mới. (3) **G** mật khẩu `12345678` **W** gửi **T** ERR-AUTH-05.

#### FR-AUTH-02 · Đăng nhập · Must

**Mô tả & quyền.** Buyer, Artisan (mọi trạng thái hồ sơ), Admin đăng nhập bằng email + mật khẩu. BR-03.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Email | – | ✔ | Kiểu Email |
| Mật khẩu | – | ✔ | 1–72 ký tự |
| Trang quay lại | Trang đang xem trước khi đăng nhập | – | Chỉ nhận đường dẫn nội bộ của hệ thống |

**Xử lý.** (1) Kiểm tra khóa tạm (FR-AUTH-03). (2) Đối chiếu thông tin; thông báo lỗi không phân biệt "sai email" và "sai mật khẩu". (3) Tài khoản bị khóa → từ chối kèm lý do khóa. (4) Tạo phiên; trả về vai trò, trạng thái hồ sơ (với Artisan), cờ phải đổi mật khẩu. (5) Điều hướng: trang quay lại nếu có; không thì Buyer → SCR-32, Artisan Đã duyệt → SCR-20, Artisan Chờ duyệt / Từ chối → SCR-19, Admin → SCR-36.

**Kết quả / lỗi.** Phiên hợp lệ. ERR-AUTH-06, ERR-AUTH-07, ERR-AUTH-08.

**AC.** (1) **G** thông tin đúng của Admin **W** đăng nhập **T** vào SCR-36. (2) **G** Artisan Chờ duyệt **W** đăng nhập **T** vào SCR-19. (3) **G** tài khoản bị khóa với lý do L **W** đăng nhập đúng mật khẩu **T** ERR-AUTH-08 hiển thị L.

#### FR-AUTH-03 · Chống dò mật khẩu · Should

> **v1.2:** hạ từ Must xuống Should. Lý do: đăng nhập, phiên, phân quyền vẫn là Must; chống dò mật khẩu là điểm cộng an ninh.

**Mô tả & quyền.** Hệ thống khóa tạm việc đăng nhập sau nhiều lần sai. BR-03, NFR-06.

| Tham số | Ý nghĩa | BB | Giá trị |
|---|---|:-:|---|
| Ngưỡng sai theo email | Số lần sai liên tiếp | ✔ | 5 lần trong cửa sổ 15 phút |
| Thời gian khóa tạm | Tính từ lần sai thứ 5 | ✔ | 15 phút |
| Ngưỡng sai theo địa chỉ mạng | Chống dò nhiều email | ✔ | 20 lần sai trong 15 phút → từ chối 15 phút |

**Xử lý.** (1) Mỗi lần sai tăng bộ đếm của email đó (kể cả email không tồn tại). (2) Đăng nhập đúng đưa bộ đếm về 0. (3) Trong thời gian khóa tạm, mọi lần thử đều bị từ chối, kể cả đúng mật khẩu, kèm số phút còn lại (làm tròn lên). (4) Khóa tạm không đổi trạng thái tài khoản và không ghi audit log.

**Kết quả / lỗi.** ERR-AUTH-07.

**AC.** (1) **G** sai 5 lần liên tiếp trong 15 phút **W** lần 6 nhập đúng **T** ERR-AUTH-07 kèm số phút chờ. (2) **G** đã qua 15 phút **W** nhập đúng **T** đăng nhập thành công. (3) **G** sai 4 lần rồi đúng 1 lần **W** sai tiếp 4 lần **T** chưa bị khóa tạm.

#### FR-AUTH-04 · Đăng xuất và hết hạn phiên · Must

**Mô tả & quyền.** Người đã đăng nhập kết thúc phiên; phiên tự hết hạn khi không hoạt động. BR-03, NFR-06.

| Tham số | Ý nghĩa | BB | Giá trị |
|---|---|:-:|---|
| Thời gian không hoạt động tối đa | – | ✔ | 7 ngày kể từ thao tác cuối |

**Xử lý.** (1) Đăng xuất hủy phiên ở phía máy chủ; phiên đã hủy không dùng lại được. (2) Phiên quá 7 ngày không hoạt động bị từ chối. (3) Khi tài khoản bị khóa (FR-ADM-09) hoặc đổi mật khẩu (FR-AUTH-08), các phiên liên quan mất hiệu lực trong ≤ 1 phút.

**Kết quả / lỗi.** ERR-AUTH-01, ERR-AUTH-02.

**AC.** (1) **G** đã đăng xuất **W** mở SCR-32 **T** được dẫn tới SCR-12. (2) **G** phiên không hoạt động 7 ngày + 1 phút **W** gọi một chức năng cần quyền **T** ERR-AUTH-02. (3) **G** dùng lại thông tin phiên đã đăng xuất **W** gọi trực tiếp **T** ERR-AUTH-01.

#### FR-AUTH-05 · Kiểm soát truy cập theo vai trò, trạng thái và quyền sở hữu · Must

**Mô tả & quyền.** Mọi chức năng được kiểm tra quyền ở phía máy chủ theo ma trận mục 6.1 (chi tiết hóa BRD §5.3). BR-04, BR-10, NFR-07.

| Thuộc tính dùng để quyết định | Ý nghĩa | BB | Giá trị |
|---|---|:-:|---|
| Vai trò | – | ✔ | Guest / Buyer / Artisan / Admin; cố định, không tự đổi (BRULE-01) |
| Trạng thái tài khoản | – | ✔ | Hoạt động / Bị khóa |
| Trạng thái hồ sơ (Artisan) | – | ✔ | Chờ duyệt / Đã duyệt / Từ chối |
| Quyền sở hữu | Chủ của đối tượng đang thao tác | ✔ | Xét theo từng đối tượng |

**Xử lý.** (1) Quyết định cho phép / từ chối chỉ dựa trên dữ liệu phía máy chủ, không dựa vào việc giao diện ẩn nút. (2) Artisan Chờ duyệt / Từ chối: chỉ dùng được FR-ADM-02, FR-ADM-07, FR-AUTH-07, FR-AUTH-08, FR-NTF-02 … 04 và các trang công khai (AS-SRS-03). (3) Phản hồi từ chối không chứa dữ liệu của đối tượng.

**Kết quả / lỗi.** ERR-AUTH-01, ERR-AUTH-03, hoặc mã "không tìm thấy" của module.

**AC.** (1) **G** từng lớp người dùng trong mục 6.1 **W** thực hiện từng hành động **T** kết quả khớp 100% ma trận. (2) **G** Artisan A **W** gọi trực tiếp thao tác sửa lô của Artisan B **T** bị từ chối, phản hồi không có dữ liệu lô. (3) **G** Artisan Chờ duyệt **W** gọi trực tiếp tạo sản phẩm **T** ERR-AUTH-03.

#### FR-AUTH-06 · Dẫn Guest tới đăng nhập và quay lại · Must

**Mô tả & quyền.** Guest xem được mọi trang công khai; khi bấm một hành động cần tài khoản thì được dẫn tới đăng nhập và quay lại đúng trang. BR-01.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Trang quay lại | Trang Guest đang xem | ✔ | Đường dẫn nội bộ; giữ nguyên tham số lọc |

**Xử lý.** (1) Các trang công khai SCR-01 … SCR-11 không yêu cầu đăng nhập. (2) Hành động cần tài khoản ("Đăng yêu cầu", "Gửi báo giá", "Yêu cầu báo giá theo mẫu này", "Đăng nhập để xem chi tiết") mở SCR-12 kèm trang quay lại. (3) Sau đăng nhập / đăng ký thành công, quay lại trang đó.

**Kết quả / lỗi.** –

**AC.** (1) **G** Guest **W** mở lần lượt SCR-01 … SCR-11 **T** không trang nào chuyển tới SCR-12. (2) **G** Guest ở chi tiết yêu cầu R **W** bấm "Gửi báo giá", đăng nhập bằng tài khoản Artisan Đã duyệt **T** quay lại chi tiết R.

#### FR-AUTH-07 · Xem và sửa hồ sơ cá nhân · Should

**Mô tả & quyền.** Buyer, Artisan (mọi trạng thái hồ sơ), Admin sửa hồ sơ của **chính mình**. BR-05.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tên hiển thị | – | ✔ | 2–60 ký tự |
| Số điện thoại | – | – (✔ với Artisan) | Kiểu Số điện thoại |
| Email, vai trò | Chỉ hiển thị | – | Không sửa được |

**Xử lý.** Lưu thay đổi; tên hiển thị mới áp dụng cho các hiển thị về sau, không sửa nội dung thông báo đã phát.

**Kết quả / lỗi.** ERR-AUTH-11.

**AC.** **G** Buyer đã đăng nhập **W** đổi tên hiển thị thành "Trường THPT A" **T** tên mới hiện trên trang quản lý yêu cầu của Buyer và ở phía Artisan Đã duyệt.

#### FR-AUTH-08 · Đổi mật khẩu (kể cả bắt buộc đổi lần đầu) · Should

**Mô tả & quyền.** Người đã đăng nhập đổi mật khẩu của chính mình. Tài khoản có cờ "phải đổi mật khẩu" (BR-71) buộc phải đổi trước khi dùng chức năng khác. BR-05, BR-71.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Mật khẩu hiện tại | – | ✔ | Phải khớp |
| Mật khẩu mới | – | ✔ | Như FR-AUTH-01; khác mật khẩu hiện tại |

**Xử lý.** (1) Kiểm tra mật khẩu hiện tại. (2) Lưu mật khẩu mới; xóa cờ "phải đổi mật khẩu". (3) Hủy mọi phiên khác của tài khoản; giữ phiên hiện tại.

**Kết quả / lỗi.** ERR-AUTH-09, ERR-AUTH-05, ERR-AUTH-13.

**AC.** (1) **G** nhập đúng mật khẩu cũ **W** đổi sang mật khẩu hợp lệ **T** đăng nhập được bằng mật khẩu mới, mật khẩu cũ bị từ chối. (2) **G** tài khoản do Admin tạo, đăng nhập lần đầu **W** mở bất kỳ trang làm việc nào **T** bị dẫn tới form đổi mật khẩu (ERR-AUTH-10 nếu gọi trực tiếp).

#### FR-AUTH-09 · Quên mật khẩu qua email · Đã hủy (v1.2, trước: Could)

> **Đã hủy ở v1.2.** Lý do: cần máy chủ gửi email; không thuộc tiêu chí chấm. Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Buyer, Artisan chưa đăng nhập đặt lại mật khẩu qua liên kết gửi tới email. BR-07.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Email | Tài khoản cần đặt lại | ✔ | Kiểu Email |
| Mã đặt lại | Nằm trong liên kết | ✔ | Hiệu lực 30 phút; dùng đúng 1 lần |
| Mật khẩu mới | – | ✔ | Như FR-AUTH-01 |

**Xử lý.** (1) Luôn trả cùng một thông điệp dù email có tồn tại hay không. (2) Yêu cầu mới làm mất hiệu lực liên kết cũ. (3) Đặt lại thành công hủy mọi phiên. Tối đa 3 yêu cầu mỗi email trong 1 giờ.

**Kết quả / lỗi.** ERR-AUTH-12, ERR-AUTH-05, ERR-SYS-02.

**AC.** **G** email tồn tại **W** yêu cầu đặt lại **T** nhận email có liên kết; dùng lần 2 hoặc sau 30 phút → ERR-AUTH-12.

#### FR-AUTH-10 · Khởi tạo tài khoản Admin · Must

**Mô tả & quyền.** Tài khoản Admin chỉ được tạo từ dữ liệu khởi tạo (seed); không có giao diện hay chức năng nào tạo Admin hoặc đổi vai trò. BR-04, BRULE-01, BRULE-39, AS-27.

| Trường (dữ liệu seed) | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Email, mật khẩu, tên hiển thị | – | ✔ | Như FR-AUTH-01 |
| Số CCCD | Dùng để đối chiếu BRULE-41 | ✔ | 12 chữ số |

**Xử lý.** (1) Có thể seed nhiều Admin, cùng quyền. (2) Admin không sở hữu showroom, sản phẩm, lô, báo giá: mọi FR của Artisan / Buyer từ chối vai trò Admin.

**Kết quả / lỗi.** ERR-AUTH-03 khi Admin gọi chức năng của Artisan / Buyer.

**AC.** (1) **G** hệ thống vừa khởi tạo **W** đăng nhập bằng tài khoản Admin seed **T** thành công. (2) **G** Admin **W** gọi trực tiếp gửi báo giá, tạo showroom, tạo yêu cầu **T** cả ba bị ERR-AUTH-03.

---

### 4.2. ADM – Duyệt Artisan, quản trị, audit log (Thắng)

#### FR-ADM-01 · Đăng ký Artisan kèm hồ sơ xét duyệt · Must

**Mô tả & quyền.** Guest tạo tài khoản Artisan cùng hồ sơ xét duyệt. BR-08, BR-12.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Email, mật khẩu | – | ✔ | Như FR-AUTH-01 |
| Tên chủ hộ | Dùng làm tên hiển thị ban đầu | ✔ | 2–80 ký tự |
| Số CCCD | – | ✔ | Đúng 12 chữ số; duy nhất trong các hồ sơ Chờ duyệt / Đã duyệt; không trùng CCCD của Admin (BRULE-06, BRULE-41) |
| Số điện thoại | – | ✔ | Kiểu Số điện thoại |
| Địa chỉ xưởng | Trong làng Chàng Sơn | ✔ | 10–200 ký tự |
| Ảnh xưởng | – | ✔ | 1–5 ảnh, theo BRULE-55 |
| Giấy chứng nhận | Ảnh chụp | – | 0–5 ảnh |

**Xử lý.** (1) Ảnh được gửi cùng form trong một thao tác (AS-SRS-20) và là **ảnh kín** (FR-MEDIA-08). (2) Kiểm tra toàn bộ trường. (3) Tạo tài khoản Artisan (Hoạt động) + hồ sơ Chờ duyệt, lần nộp số 1, trong một thao tác nguyên tử. (4) Hai đăng ký cùng CCCD hoặc cùng email đồng thời: đúng một thành công. (5) Phát NTF-18 tới mọi Admin. (6) Tạo phiên, đưa tới SCR-19. Giới hạn 5 lần đăng ký mỗi địa chỉ mạng trong 1 giờ.

**Kết quả / lỗi.** ERR-AUTH-04, ERR-AUTH-05, ERR-ADM-01 … ERR-ADM-05, ERR-MEDIA-01, ERR-MEDIA-02, ERR-SYS-02.

**AC.** (1) **G** đủ trường, CCCD 12 số chưa dùng, 1 ảnh xưởng **W** gửi **T** tài khoản ở Chờ duyệt, xuất hiện trong hàng chờ, Admin có NTF-18. (2) **G** CCCD 11 số **W** gửi **T** ERR-ADM-02 gắn với trường CCCD. (3) **G** CCCD đã thuộc hồ sơ Đã duyệt **W** gửi **T** ERR-ADM-03. (4) **G** CCCD trùng một Admin **W** gửi **T** ERR-ADM-04. (5) **G** CCCD chỉ thuộc một hồ sơ đang Từ chối của tài khoản khác **W** gửi **T** thành công.

#### FR-ADM-02 · Trang trạng thái hồ sơ của Artisan · Must

**Mô tả & quyền.** Artisan Chờ duyệt / Từ chối xem trạng thái hồ sơ của **chính mình**; đây là trang làm việc duy nhất của họ. BR-10.

| Dữ liệu hiển thị | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Trạng thái hồ sơ | – | ✔ | Chờ duyệt / Từ chối |
| Thời điểm nộp gần nhất | – | ✔ | – |
| Lý do từ chối, thời điểm từ chối | Khi Từ chối | – | Nguyên văn lý do của Admin |
| Nội dung hồ sơ đã nộp | – | ✔ | CCCD chỉ hiện 4 số cuối |

**Xử lý.** Artisan Đã duyệt mở trang này được chuyển tới SCR-20.

**Kết quả / lỗi.** –

**AC.** (1) **G** Artisan Chờ duyệt **W** đăng nhập **T** chỉ có SCR-19 trong khu vực làm việc; không có mục menu showroom, sản phẩm, lô, báo giá. (2) **G** hồ sơ Từ chối với lý do L **W** mở SCR-19 **T** thấy đúng L và nút Sửa & nộp lại.

#### FR-ADM-03 · Hàng chờ duyệt hồ sơ · Must

**Mô tả & quyền.** Admin xem danh sách hồ sơ Artisan. BR-09.

| Tham số / cột | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc trạng thái | – | – | Chờ duyệt (mặc định) / Đã duyệt / Từ chối / Tất cả |
| Từ khóa | Tìm theo tên chủ hộ, email | – | ≤ 100 ký tự |
| Cột | Tên chủ hộ, email, CCCD (4 số cuối), địa chỉ, thời điểm nộp, số lần nộp, trạng thái | ✔ | Chờ duyệt xếp nộp sớm nhất trước; phân trang 20 |

**Xử lý.** CCCD trên danh sách luôn che, chỉ hiện 4 số cuối (BRULE-06).

**Kết quả / lỗi.** –

**AC.** **G** 3 hồ sơ Chờ duyệt, 2 Đã duyệt **W** Admin mở hàng chờ **T** thấy đúng 3 hồ sơ, hồ sơ nộp sớm nhất ở trên, CCCD dạng `********1234`.

#### FR-ADM-04 · Xem chi tiết hồ sơ xét duyệt · Must

**Mô tả & quyền.** Admin xem đầy đủ một hồ sơ. BR-09, BR-12.

| Dữ liệu hiển thị | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Toàn bộ trường của FR-ADM-01 | – | ✔ | CCCD hiện đủ 12 số; ảnh xem được ở cỡ large |
| Lịch sử các lần nộp | Lần nộp, thời điểm, quyết định, người quyết định, lý do | ✔ | Mới nhất trước |
| Trạng thái tài khoản | Hoạt động / Bị khóa | ✔ | – |

**Xử lý.** Số CCCD đầy đủ và ảnh hồ sơ chỉ trả về cho Admin; không vai trò nào khác nhận được dữ liệu này ở bất kỳ phản hồi nào.

**Kết quả / lỗi.** ERR-SYS-01 nếu hồ sơ không tồn tại.

**AC.** (1) **G** hồ sơ đã bị từ chối 1 lần rồi nộp lại **W** Admin mở chi tiết **T** thấy lần từ chối trước với lý do và thời điểm. (2) **G** Buyer / Artisan / Guest **W** rà soát mọi trang và gọi trực tiếp **T** không thấy số CCCD đầy đủ của bất kỳ ai.

#### FR-ADM-05 · Duyệt hồ sơ · Must

**Mô tả & quyền.** Admin chuyển hồ sơ Chờ duyệt → Đã duyệt. BR-09, BRULE-03.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Hồ sơ | Hồ sơ cần duyệt | ✔ | Đang Chờ duyệt; tài khoản không bị khóa |

**Xử lý.** Nguyên tử: (1) kiểm tra lại trạng thái tại thời điểm xử lý; (2) đổi trạng thái, ghi người duyệt và thời điểm; (3) tạo sẵn showroom rỗng ở Nháp cho hộ (BRULE-08), tên hộ mặc định = tên chủ hộ, số điện thoại và địa chỉ lấy từ hồ sơ; (4) ghi audit log; (5) phát NTF-16. Hai Admin xử lý cùng lúc: đúng một quyết định có hiệu lực.

**Kết quả / lỗi.** ERR-ADM-07, ERR-ADM-12.

**AC.** (1) **G** hồ sơ Chờ duyệt **W** Admin bấm Duyệt **T** trạng thái Đã duyệt, Artisan có NTF-16, audit log có 1 bản ghi nêu người duyệt và thời điểm. (2) **G** Admin X vừa duyệt **W** Admin Y bấm Từ chối trên màn hình cũ **T** ERR-ADM-07, hồ sơ vẫn Đã duyệt.

#### FR-ADM-06 · Từ chối hồ sơ · Must

**Mô tả & quyền.** Admin chuyển hồ sơ Chờ duyệt → Từ chối, bắt buộc có lý do. BR-09, BRULE-04.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Hồ sơ | – | ✔ | Đang Chờ duyệt |
| Lý do | Hiển thị cho Artisan | ✔ | Kiểu Lý do |

**Xử lý.** Nguyên tử: đổi trạng thái, lưu lý do vào lịch sử lần nộp, ghi audit log, phát NTF-17. Hồ sơ Từ chối giải phóng ràng buộc duy nhất của CCCD (BRULE-06).

**Kết quả / lỗi.** ERR-ADM-06, ERR-ADM-07, ERR-ADM-12.

**AC.** (1) **G** hồ sơ Chờ duyệt **W** từ chối với lý do 25 ký tự **T** trạng thái Từ chối; Artisan thấy đúng lý do. (2) **G** lý do trống hoặc 9 ký tự **W** từ chối **T** ERR-ADM-06, hồ sơ vẫn Chờ duyệt.

#### FR-ADM-07 · Nộp lại hồ sơ · Should

**Mô tả & quyền.** Artisan có hồ sơ Từ chối sửa và nộp lại hồ sơ của **chính mình**. BR-11.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tên chủ hộ, CCCD, số điện thoại, địa chỉ xưởng, ảnh xưởng, giấy chứng nhận | Như FR-ADM-01 | Như FR-ADM-01 | Như FR-ADM-01. Email không đổi |

**Xử lý.** (1) Chỉ nhận khi hồ sơ đang Từ chối. (2) Kiểm tra lại toàn bộ, kể cả tính duy nhất của CCCD tại thời điểm nộp lại. (3) Tạo lần nộp mới (số lần nộp +1), trạng thái Chờ duyệt; giữ nguyên các lần nộp và quyết định trước. (4) Phát NTF-18.

**Kết quả / lỗi.** ERR-ADM-01 … ERR-ADM-05, ERR-ADM-08.

**AC.** **G** hồ sơ Từ chối **W** Artisan sửa địa chỉ và nộp lại **T** hồ sơ Chờ duyệt; Admin thấy lần nộp 2 và vẫn thấy lý do, thời điểm từ chối của lần 1.

#### FR-ADM-08 · Danh sách tài khoản · Should

> **v1.2:** hạ từ Must xuống Should. Lý do: đi cùng chức năng khóa tài khoản.

**Mô tả & quyền.** Admin tìm và xem tài khoản Buyer, Artisan để khóa / mở khóa. BR-06.

| Tham số / cột | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc vai trò | – | – | Buyer / Artisan / Tất cả |
| Lọc trạng thái tài khoản | – | – | Hoạt động / Bị khóa / Tất cả |
| Từ khóa | Theo email, tên hiển thị | – | ≤ 100 ký tự |
| Cột | Email, tên hiển thị, vai trò, trạng thái tài khoản, trạng thái hồ sơ (Artisan), ngày tạo, lý do khóa (nếu có) | ✔ | Phân trang 20; mới tạo trước |

**Xử lý.** Tài khoản Admin không xuất hiện trong danh sách thao tác.

**Kết quả / lỗi.** –

**AC.** **G** có tài khoản Buyer email `b@x.vn` **W** Admin tìm `b@x` **T** thấy tài khoản đó với nút Khóa.

#### FR-ADM-09 · Khóa tài khoản · Should

> **v1.2:** hạ từ Must xuống Should. Lý do: đề bài không yêu cầu khóa tài khoản.

**Mô tả & quyền.** Admin khóa tài khoản Buyer hoặc Artisan. BR-06, BRULE-04, BRULE-07.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tài khoản | – | ✔ | Vai trò Buyer / Artisan; đang Hoạt động |
| Lý do | Hiển thị cho chủ tài khoản khi đăng nhập | ✔ | Kiểu Lý do |

**Xử lý.** Nguyên tử: (1) đặt trạng thái Bị khóa, lưu lý do, người khóa, thời điểm; (2) hủy mọi phiên của tài khoản (hiệu lực ≤ 1 phút); (3) ghi audit log. **Với Artisan** thêm: (4) showroom, sản phẩm, pin biến mất khỏi mọi trang công khai và kết quả tìm kiếm trong ≤ 1 phút; (5) mọi báo giá Submitted của hộ chuyển Withdrawn (FR-BID-12); (6) phần việc đang thực hiện giữ nguyên (AS-17); (7) trang QR của các lô vẫn mở được, kèm nhãn "Hộ đang tạm ngừng hoạt động" (FR-QR-04). **Với Buyer**: không có side-effect nào khác (AS-SRS-11).

**Kết quả / lỗi.** ERR-ADM-06, ERR-ADM-09, ERR-ADM-10.

**AC.** (1) **G** Artisan đang hoạt động có showroom công khai, 2 báo giá Submitted **W** Admin khóa với lý do hợp lệ **T** Artisan không đăng nhập được và thấy lý do; danh bạ hộ, danh sách sản phẩm, bản đồ không còn hộ đó; 2 báo giá thành Withdrawn; audit log có 1 bản ghi. (2) **G** lý do trống **W** khóa **T** ERR-ADM-06. (3) **G** tài khoản đích là Admin **W** gọi trực tiếp **T** ERR-ADM-10.

#### FR-ADM-10 · Mở khóa tài khoản · Should

> **v1.2:** hạ từ Must xuống Should. Lý do: đi cùng FR-ADM-09.

**Mô tả & quyền.** Admin mở khóa tài khoản đang Bị khóa. BR-06.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tài khoản | – | ✔ | Đang Bị khóa |
| Ghi chú | Lý do mở khóa | – | ≤ 500 ký tự |

**Xử lý.** Nguyên tử: (1) đặt trạng thái Hoạt động, xóa lý do khóa hiện hành; (2) ghi audit log. Showroom đã công khai, sản phẩm Công khai, pin hiển thị lại trong ≤ 1 phút. Báo giá đã bị tự rút **không** tự khôi phục; Artisan gửi lại theo FR-BID-04 nếu còn đủ điều kiện (AS-SRS-12).

**Kết quả / lỗi.** ERR-ADM-09.

**AC.** **G** Artisan bị khóa, trước đó có showroom công khai **W** Admin mở khóa **T** Artisan đăng nhập được; showroom và pin hiện lại; báo giá đã tự rút vẫn Withdrawn.

#### FR-ADM-11 · Admin tạo tài khoản Artisan trực tiếp · Should

**Mô tả & quyền.** Admin tạo tài khoản cho hộ không tự đăng ký được. BR-71.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Email | – | ✔ | Như FR-AUTH-01 |
| Tên chủ hộ, CCCD, số điện thoại, địa chỉ xưởng, ảnh xưởng, giấy chứng nhận | – | Như FR-ADM-01 | Như FR-ADM-01 |
| Mật khẩu ban đầu | Do hệ thống sinh | – | 12 ký tự ngẫu nhiên, đạt chính sách mật khẩu; chỉ hiển thị một lần (AS-SRS-13) |

**Xử lý.** Nguyên tử: (1) kiểm tra như FR-ADM-01 (gồm CCCD); (2) tạo tài khoản + hồ sơ Đã duyệt, người duyệt = Admin tạo; (3) đặt cờ "phải đổi mật khẩu"; (4) tạo showroom Nháp như FR-ADM-05; (5) ghi audit log (loại "Tạo tài khoản hộ"). Mật khẩu ban đầu không được lưu ở dạng đọc được và không xuất hiện trong audit log. Khi tài khoản còn cờ "phải đổi mật khẩu", mọi chức năng khác đều bị chặn, **kể cả gửi báo giá** (ERR-AUTH-10). Khi hộ đổi mật khẩu lần đầu, hệ thống ghi audit log loại "Hộ đổi mật khẩu ban đầu" (người thực hiện = chính tài khoản hộ; bổ sung vào tập loại thao tác của FR-ADM-12).

**Kết quả / lỗi.** Như FR-ADM-01.

**AC.** (1) **G** đủ trường **W** bấm Tạo **T** tài khoản Artisan Đã duyệt; màn hình hiện mật khẩu ban đầu đúng một lần; audit log ghi người tạo, thời điểm. (2) **G** CCCD đã tồn tại hoặc trùng Admin **W** bấm Tạo **T** ERR-ADM-03 / ERR-ADM-04. (3) **G** hộ đăng nhập lần đầu **W** mở SCR-20 **T** bị buộc đổi mật khẩu trước (FR-AUTH-08). (4) **G** tài khoản do Admin tạo chưa đổi mật khẩu **W** tìm cách gửi báo giá **T** bị từ chối với ERR-AUTH-10, không có báo giá nào được tạo. (5) **G** hộ đổi mật khẩu lần đầu thành công **W** Admin mở audit log **T** có bản ghi "Hộ đổi mật khẩu ban đầu" kèm thời điểm.

#### FR-ADM-12 · Ghi audit log · Must

**Mô tả & quyền.** Hệ thống tự ghi một bản ghi cho mỗi thao tác của Admin. Không vai trò nào tạo, sửa, xóa bản ghi bằng tay. BR-67, BRULE-43, NFR-15.

| Trường của bản ghi | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Người thực hiện | Tài khoản Admin | ✔ | – |
| Thời điểm | – | ✔ | Đồng hồ máy chủ |
| Loại thao tác | Xem bảng dưới | ✔ | Thuộc tập cố định |
| Đối tượng | Loại và định danh đối tượng bị tác động | ✔ | Kèm nhãn đọc được tại thời điểm ghi (vd. email, tiêu đề) |
| Lý do | – | Theo loại | Bắt buộc với: từ chối hồ sơ, khóa tài khoản, hủy yêu cầu |

| Nhóm (BR-67) | Loại thao tác được ghi |
|---|---|
| Duyệt Artisan | Duyệt hồ sơ · Từ chối hồ sơ · Tạo tài khoản hộ |
| Tài khoản | Khóa tài khoản · Mở khóa tài khoản |
| Sàn yêu cầu | Hủy yêu cầu vi phạm · Xem báo giá của yêu cầu đã đóng · Xem kênh bàn bạc |
| Tin tức | Tạo tin · Sửa tin · Xóa tin · Ghim tin · Gỡ ghim |
| Danh mục (Could) | Thêm / sửa / ẩn danh mục |

**Xử lý.** (1) Với thao tác ghi dữ liệu: bản ghi audit được tạo trong cùng thao tác nguyên tử; thao tác thất bại thì không có bản ghi. (2) Với thao tác xem dữ liệu kín (FR-RFQ-24): mỗi lần tải dữ liệu chi tiết tạo 1 bản ghi; không ghi được log thì không trả dữ liệu. (3) Bản ghi không chứa mật khẩu, số CCCD đầy đủ, nội dung báo giá.

**Kết quả / lỗi.** –

**AC.** (1) **G** Admin thực hiện lần lượt: duyệt, từ chối, khóa, mở khóa, hủy yêu cầu, xem báo giá, xem kênh bàn bạc, tạo / sửa / xóa tin **W** mở audit log **T** có đủ bản ghi tương ứng với đủ 5 trường. (2) **G** thao tác từ chối bị lỗi ERR-ADM-06 **W** kiểm tra log **T** không có bản ghi mới.

#### FR-ADM-13 · Xem và lọc audit log · Should

**Mô tả & quyền.** Admin xem audit log, chỉ đọc. BR-68.

| Tham số | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Từ ngày, đến ngày | – | – | Từ ngày ≤ đến ngày; mặc định 7 ngày gần nhất |
| Loại thao tác | – | – | Một trong các loại ở FR-ADM-12 |
| Người thực hiện | – | – | Một tài khoản Admin |

**Xử lý.** Xếp mới nhất trước; phân trang 50. Hệ thống không có bất kỳ chức năng nào sửa / xóa bản ghi, kể cả với Admin.

**Kết quả / lỗi.** ERR-ADM-11.

**AC.** (1) **G** log có ≥ 20 bản ghi **W** lọc loại "Hủy yêu cầu vi phạm" trong 7 ngày **T** chỉ còn bản ghi thỏa điều kiện, mới nhất trước. (2) **G** bất kỳ vai trò nào **W** gọi trực tiếp thao tác sửa / xóa log **T** không tồn tại thao tác đó; bị từ chối.

#### FR-ADM-14 · Bảng thống kê cho Admin · Đã hủy (v1.2, trước: Could)

> **Đã hủy ở v1.2.** Lý do: không thuộc đề bài; dồn thời gian cho giao diện. Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Admin xem các con số tổng hợp. BR-69.

| Chỉ số | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Số hộ theo trạng thái | Chờ duyệt / Đã duyệt / Từ chối / Bị khóa | ✔ | Đếm trực tiếp |
| Số sản phẩm, số lô | Theo trạng thái | ✔ | – |
| Số yêu cầu theo trạng thái | 8 trạng thái | ✔ | Không tính Draft của người khác vào chi tiết, chỉ đếm |

**Xử lý.** Số liệu được phép trễ tối đa 5 phút. Không hiển thị giá hay nội dung báo giá.

**Kết quả / lỗi.** –

**AC.** **G** dữ liệu demo **W** Admin mở SCR-36 **T** các con số khớp số đếm trực tiếp trong dữ liệu.

#### FR-ADM-15 · Chuyển ngôn ngữ giao diện sang tiếng Anh · Đã hủy (v1.2, trước: Could)

> **Đã hủy ở v1.2.** Lý do: giao diện tiếng Việt là đủ (NFR-13). Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Mọi người dùng chuyển ngôn ngữ nhãn giao diện. BR-70.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Ngôn ngữ | – | ✔ | Tiếng Việt (mặc định) / English |

**Xử lý.** Lựa chọn được nhớ trên thiết bị. Chỉ dịch nhãn giao diện và thông điệp hệ thống; nội dung người dùng nhập giữ nguyên.

**Kết quả / lỗi.** –

**AC.** **G** chọn English **W** mở SCR-01, SCR-04, SCR-06 **T** nhãn giao diện bằng tiếng Anh, nội dung người dùng nhập không đổi.

---

### 4.3. NEWS – Tin tức cộng đồng (Thắng)

#### FR-NEWS-01 · Tạo tin · Must

**Mô tả & quyền.** Admin soạn tin, lưu nháp hoặc đăng. BR-57, BRULE-54.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tiêu đề | – | ✔ | 10–200 ký tự |
| Loại tin | – | ✔ | Đúng một trong: Giá nguyên vật liệu · Lịch cúp điện · Chính sách hỗ trợ · Sự kiện |
| Nội dung | Văn bản thuần, có xuống dòng | ✔ | 20–20.000 ký tự |
| Ảnh | Ảnh đầu tiên là ảnh đại diện | – | 0–10 ảnh |
| Trạng thái | – | ✔ | Nháp / Đã đăng (AS-SRS-09) |

**Xử lý.** (1) Lưu nháp chỉ cần tiêu đề hợp lệ; đăng cần đủ trường bắt buộc. (2) Khi chuyển sang Đã đăng lần đầu, ghi *ngày đăng* = thời điểm hiện tại; ngày đăng không đổi khi sửa. (3) Ghi audit log (Tạo tin). (4) Tin Đã đăng xuất hiện ở FR-NEWS-04 trong ≤ 1 phút.

**Kết quả / lỗi.** ERR-NEWS-01, ERR-NEWS-02.

**AC.** (1) **G** Admin **W** đăng tin loại "Lịch cúp điện" có tiêu đề và nội dung hợp lệ **T** tin hiện trên trang tin tức trong ≤ 1 phút, có nhãn loại và ngày đăng. (2) **G** Buyer hoặc Artisan **W** gọi trực tiếp tạo tin **T** ERR-AUTH-03. (3) **G** tin Nháp **W** Guest mở trang tin tức **T** không thấy tin đó.

#### FR-NEWS-02 · Sửa tin · Must

**Mô tả & quyền.** Admin (bất kỳ Admin nào) sửa tin. BR-57.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Các trường của FR-NEWS-01 | – | Như FR-NEWS-01 | Như FR-NEWS-01. Không chuyển Đã đăng → Nháp khi tin đang ghim |

**Xử lý.** Lưu thay đổi, ghi thời điểm sửa gần nhất, ghi audit log (Sửa tin). Thay đổi hiện trên trang công khai trong ≤ 1 phút.

**Kết quả / lỗi.** ERR-NEWS-01, ERR-NEWS-02, ERR-NEWS-04, ERR-NEWS-05.

**AC.** **G** tin Đã đăng **W** Admin sửa tiêu đề **T** trang chi tiết hiện tiêu đề mới, ngày đăng giữ nguyên, audit log có 1 bản ghi Sửa tin.

#### FR-NEWS-03 · Xóa tin · Must

**Mô tả & quyền.** Admin xóa tin. BR-57.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tin | – | ✔ | Tồn tại |

**Xử lý.** Yêu cầu xác nhận. Tin biến mất khỏi danh sách; URL cũ trả "không tìm thấy". Tin đang ghim bị xóa thì giải phóng một suất ghim. Ghi audit log (Xóa tin) kèm tiêu đề.

**Kết quả / lỗi.** ERR-NEWS-04.

**AC.** **G** Admin xóa tin T **W** Guest mở danh sách và URL cũ của T **T** T không còn trong danh sách; URL hiển thị SCR-15 (ERR-NEWS-04).

#### FR-NEWS-04 · Danh sách tin tức · Must

**Mô tả & quyền.** Mọi người xem danh sách tin Đã đăng mà mình được phép xem. BR-58, BR-01.

| Tham số / dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc loại tin | – | – | Một trong 4 loại / Tất cả |
| Mỗi thẻ tin | Ảnh đại diện (thumbnail), tiêu đề, nhãn loại, ngày đăng, 160 ký tự đầu của nội dung, nhãn "Ghim" | ✔ | Phân trang 10 |

**Xử lý.** Thứ tự: tin ghim trước (theo thời điểm ghim, mới trước), sau đó theo ngày đăng mới nhất. Chỉ tin Đã đăng có trong kết quả.

**Kết quả / lỗi.** –

**AC.** **G** 12 tin thuộc 4 loại **W** Guest lọc "Giá nguyên vật liệu" **T** chỉ còn tin loại đó, mới nhất trước.

#### FR-NEWS-05 · Chi tiết tin · Must

**Mô tả & quyền.** Xem đầy đủ một tin Đã đăng được phép xem. BR-58.

| Dữ liệu hiển thị | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tiêu đề, loại, ngày đăng, nội dung, toàn bộ ảnh | – | ✔ | Ảnh dùng bản medium, bấm để xem large |

**Xử lý.** Tin Nháp, tin đã xóa đều trả cùng một lỗi "không tìm thấy".

**Kết quả / lỗi.** ERR-NEWS-04.

**AC.** **G** tin Đã đăng có 3 ảnh **W** Guest bấm vào tin **T** thấy đủ nội dung và 3 ảnh.

#### FR-NEWS-06 · Ghim / gỡ ghim tin · Should

**Mô tả & quyền.** Admin ghim tin Đã đăng lên đầu danh sách. BR-59, BRULE-54.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tin | – | ✔ | Đã đăng |
| Ghim | Bật / tắt | ✔ | Tối đa 3 tin ghim cùng lúc |

**Xử lý.** Kiểm tra giới hạn tại thời điểm ghim; hai Admin ghim đồng thời không được làm vượt 3. Ghi thời điểm ghim. Ghi audit log (Ghim tin / Gỡ ghim).

**Kết quả / lỗi.** ERR-NEWS-03, ERR-NEWS-05.

**AC.** (1) **G** 1 tin cũ được ghim **W** mở trang tin tức **T** tin đó nằm trên mọi tin không ghim, có nhãn "Ghim". (2) **G** đã có 3 tin ghim **W** ghim tin thứ 4 **T** ERR-NEWS-03.

#### FR-NEWS-07 · Chế độ hiển thị "Chỉ Artisan" · Đã hủy (v1.2, trước: Should)

> **Đã hủy ở v1.2.** Lý do: thêm một lớp quyền cho tin tức mà đề bài không yêu cầu; mọi tin đã đăng đều công khai. Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Tin đặt "Chỉ Artisan" chỉ Artisan Đã duyệt (không bị khóa) và Admin xem được. BR-60, BRULE-54.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Chế độ hiển thị | – | ✔ | Công khai / Chỉ Artisan |

**Xử lý.** Áp dụng cho cả danh sách (FR-NEWS-04), chi tiết (FR-NEWS-05), trang chủ và mọi bộ đệm trang công khai (NFR-08.2).

**Kết quả / lỗi.** ERR-NEWS-04.

**AC.** **G** tin đặt "Chỉ Artisan" **W** Guest, Buyer, Artisan Chờ duyệt mở trang tin tức và URL của tin **T** không thấy tin (ERR-NEWS-04 với URL); Artisan Đã duyệt và Admin thấy.

---

### 4.4. MAP – Bản đồ làng nghề (Thắng)

#### FR-MAP-01 · Hiển thị bản đồ và pin các xưởng · Must

**Mô tả & quyền.** Mọi người xem bản đồ tương tác có pin của các xưởng. BR-54, BRULE-53.

| Dữ liệu của mỗi pin | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Vĩ độ, kinh độ | Tọa độ xưởng | ✔ | Như FR-SHOW-05 |
| Tên hộ, đường dẫn showroom, ảnh đại diện (thumbnail của ảnh bìa) | – | ✔ | – |
| Giờ mở cửa 7 ngày, cờ nhận khách, số điện thoại, danh mục | Dùng cho FR-MAP-02 … 04 | ✔ | – |

**Xử lý.** (1) Chỉ có pin cho hộ thỏa đồng thời: Đã duyệt, không bị khóa, showroom đã công khai, có tọa độ. (2) Khi mở, bản đồ căn giữa tâm làng (AS-SRS-15) ở mức thu phóng thấy toàn bộ làng. (3) Hỗ trợ kéo, thu phóng bằng chuột và cử chỉ chạm (kéo một ngón, chụm hai ngón). (4) Pin đang mở cửa và đang đóng cửa phân biệt bằng **màu và biểu tượng** (không chỉ bằng màu). (5) Dữ liệu pin là dữ liệu công khai, được phép trễ ≤ 1 phút.

**Kết quả / lỗi.** ERR-MAP-01.

**AC.** (1) **G** 30 xưởng đủ điều kiện **W** mở SCR-07 **T** bản đồ căn giữa làng, có đủ 30 pin đúng tọa độ. (2) **G** xưởng chưa duyệt, bị khóa, hoặc showroom chưa công khai **W** mở bản đồ **T** không có pin của xưởng đó. (3) **G** điện thoại 360 px **W** kéo và chụm **T** bản đồ di chuyển và thu phóng được.

#### FR-MAP-02 · Popup thông tin xưởng · Must

**Mô tả & quyền.** Bấm pin mở popup tóm tắt. BR-55.

| Dữ liệu hiển thị | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Ảnh đại diện | – | ✔ | Bản thumbnail |
| Tên hộ | – | ✔ | – |
| Giờ mở cửa hôm nay | – | ✔ | `HH:mm–HH:mm`, hoặc "Hôm nay nghỉ", hoặc "Chưa cập nhật" |
| Trạng thái mở cửa | – | ✔ | "Đang mở cửa" / "Đã đóng cửa" (FR-MAP-03) |
| Cờ trải nghiệm | – | ✔ | Nhãn "Nhận khách tham quan / trải nghiệm" khi bật |
| Số điện thoại | – | ✔ | Bấm được để gọi trên di động |
| Link showroom | – | ✔ | Mở SCR-03 của đúng hộ |

**Xử lý.** Mỗi lúc chỉ mở một popup. Từ pin tới showroom ≤ 2 lần bấm (BO-05).

**Kết quả / lỗi.** –

**AC.** (1) **G** bản đồ đang mở **W** bấm một pin **T** popup có đủ 7 thông tin. (2) **G** popup đang mở **W** bấm link showroom **T** mở đúng showroom của hộ đó.

#### FR-MAP-03 · Tính trạng thái "Đang mở cửa" · Must

**Mô tả & quyền.** Hệ thống tính trạng thái mở cửa của từng xưởng theo giờ hiện tại. BR-56, BRULE-12.

| Đầu vào | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Thời điểm hiện tại | – | ✔ | Quy về giờ Việt Nam, không phụ thuộc múi giờ của thiết bị |
| Giờ mở cửa của ngày hiện tại | – | ✔ | Khung `mở–đóng`, "Nghỉ", hoặc chưa khai |

**Xử lý.** (1) "Đang mở cửa" ⇔ ngày hiện tại không "Nghỉ", đã khai giờ, và `giờ mở ≤ giờ hiện tại < giờ đóng`. (2) Mọi trường hợp khác là "Đã đóng cửa". (3) Trạng thái được tính lại ít nhất mỗi 60 giây khi trang đang mở. (4) Cùng một quy tắc dùng cho bản đồ, popup và showroom.

**Kết quả / lỗi.** –

**AC.** **G** xưởng khai Thứ Hai 08:00–17:00 **W** xem lúc 10:00 Thứ Hai giờ Việt Nam **T** "Đang mở cửa"; lúc 17:00 và 18:00 → "Đã đóng cửa"; lúc 08:00 → "Đang mở cửa"; thiết bị đặt múi giờ khác vẫn cho kết quả như vậy.

#### FR-MAP-04 · Bộ lọc bản đồ · Must

**Mô tả & quyền.** Mọi người lọc pin. BR-56.

| Tham số | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Đang mở cửa | – | – | Bật / tắt |
| Có trải nghiệm | Cờ nhận khách tham quan / trải nghiệm | – | Bật / tắt |
| Danh mục | Danh mục chuyên môn của hộ | – | Một danh mục / Tất cả |

**Xử lý.** Các điều kiện kết hợp bằng phép VÀ. Hiển thị số xưởng thỏa điều kiện. Không có kết quả thì hiện "Không có xưởng phù hợp" và nút xóa bộ lọc.

**Kết quả / lỗi.** ERR-MAP-02.

**AC.** (1) **G** 30 pin, 12 xưởng đang mở **W** bật "Đang mở cửa" **T** còn đúng 12 pin. (2) **G** bật thêm "Có trải nghiệm" **W** áp dụng **T** chỉ còn xưởng thỏa cả hai.

#### FR-MAP-05 · Dự phòng khi không tải được nền bản đồ · Đã hủy (v1.2, trước: Should)

> **Đã hủy ở v1.2.** Lý do: chỉ phòng sự cố mạng; demo có Internet (DEP-01). Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Khi nền bản đồ không tải được, người xem vẫn tra được danh sách xưởng. RISK-08, DEP-01.

| Dữ liệu hiển thị | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Danh sách xưởng | Tên hộ, trạng thái mở cửa, giờ hôm nay, cờ trải nghiệm, số điện thoại, link showroom | ✔ | Áp dụng cùng bộ lọc FR-MAP-04 |

**Xử lý.** Hiện ERR-MAP-01 và danh sách thay thế; không để trang trắng.

**Kết quả / lỗi.** ERR-MAP-01.

**AC.** **G** chặn kết nối tới nguồn nền bản đồ **W** mở SCR-07 **T** thấy thông báo và danh sách xưởng lọc được.

---

### 4.5. SHOW – Showroom hộ (Trí)

Mọi FR ghi dữ liệu trong mục này: Artisan chỉ thao tác trên showroom của **chính mình**; Admin không sửa showroom (BRULE-39).

#### FR-SHOW-01 · Sửa hồ sơ xưởng cơ bản · Must

**Mô tả & quyền.** Artisan khai thông tin giới thiệu xưởng. BR-13.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tên hộ | Tên hiển thị của xưởng | ✔ | 3–80 ký tự |
| Ảnh bìa | – | ✔ khi công khai | 1 ảnh |
| Câu chuyện làm nghề | – | ✔ khi công khai | 50–5.000 ký tự |
| Lịch sử gia đình | – | – | ≤ 5.000 ký tự |
| Nghệ nhân | Danh sách người làm nghề trong hộ | – | 0–10 mục; mỗi mục: tên (2–80), giới thiệu (≤ 500), ảnh chân dung (0–1) |
| Địa chỉ xưởng | – | ✔ khi công khai | 10–200 ký tự |
| Điện thoại liên hệ | Công khai | ✔ | Kiểu Số điện thoại |
| Email liên hệ | Công khai | – | Kiểu Email |
| Liên kết khác | Zalo, Facebook… | – | ≤ 200 ký tự |

**Xử lý.** (1) Lưu thay đổi; với showroom đã công khai, thay đổi hiện trên trang công khai trong ≤ 1 phút. (2) Showroom đã công khai không được bỏ trống các trường "✔ khi công khai". (3) Đổi tên hộ không đổi đường dẫn showroom đã công khai (BRULE-08).

**Kết quả / lỗi.** ERR-SHOW-01, ERR-SHOW-08, ERR-SHOW-09.

**AC.** (1) **G** Artisan **W** lưu lịch sử gia đình **T** khối "Lịch sử gia đình" hiện trên showroom công khai trong ≤ 1 phút. (2) **G** Artisan A **W** gọi trực tiếp sửa hồ sơ của B **T** bị từ chối. (3) **G** showroom đang công khai **W** xóa ảnh bìa rồi lưu **T** ERR-SHOW-08.

#### FR-SHOW-02 · Quản lý chứng nhận · Must

**Mô tả & quyền.** Artisan thêm, sửa, xóa chứng nhận chất lượng. BR-13.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tên chứng nhận | – | ✔ | 3–120 ký tự |
| Đơn vị cấp | – | – | ≤ 120 ký tự |
| Năm cấp | – | – | Số nguyên từ 1900 đến năm hiện tại |
| Ảnh chứng nhận | – | – | 0–1 ảnh |

**Xử lý.** Tối đa 10 chứng nhận mỗi showroom. Hiển thị theo năm cấp mới nhất trước.

**Kết quả / lỗi.** ERR-SHOW-01, ERR-SHOW-09.

**AC.** **G** Artisan thêm 1 chứng nhận có ảnh **W** Guest mở showroom **T** khối "Chứng nhận" hiện chứng nhận đó; trang QR của các lô của hộ cũng hiện (FR-QR-03).

#### FR-SHOW-03 · Thư viện ảnh xưởng · Must

**Mô tả & quyền.** Artisan quản lý ảnh xưởng. BR-13.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Ảnh | – | – | 0–30 ảnh |
| Mô tả thay thế | Cho từng ảnh | – | ≤ 150 ký tự |
| Thứ tự | – | ✔ | Do Artisan sắp |

**Xử lý.** Thêm (qua FR-MEDIA-01), xóa, sắp thứ tự. Khi duyệt hồ sơ, ảnh xưởng trong hồ sơ **không** tự chuyển vào thư viện (ảnh hồ sơ là ảnh kín).

**Kết quả / lỗi.** ERR-SHOW-09, ERR-MEDIA-07.

**AC.** **G** Artisan tải 3 ảnh và đổi thứ tự **W** Guest mở showroom **T** thư viện hiện 3 ảnh theo đúng thứ tự.

#### FR-SHOW-04 · Danh mục và công đoạn chuyên môn · Must

**Mô tả & quyền.** Artisan khai xưởng chuyên về danh mục nào, công đoạn nào. BR-13.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Danh mục chuyên về | – | – | 0–6 danh mục đang hoạt động (FR-PROD-01) |
| Công đoạn chuyên môn | – | – | 0–9 công đoạn mẫu (FR-PROD-01) |

**Xử lý.** Dữ liệu này dùng cho: nhãn trên showroom, bộ lọc danh bạ (FR-SHOW-09), bộ lọc bản đồ (FR-MAP-04), ghép hộ phù hợp (FR-RFQ-05).

**Kết quả / lỗi.** ERR-SHOW-10.

**AC.** **G** Artisan chọn công đoạn "Chẻ & vót nan" **W** lưu **T** showroom hiển thị nhãn công đoạn đó.

#### FR-SHOW-05 · Khai vị trí xưởng · Must

**Mô tả & quyền.** Artisan chọn một điểm trên bản đồ làm vị trí xưởng. BR-16, BRULE-53.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Vĩ độ | – | ✔ khi công khai | Số thập phân, 6 chữ số sau dấu phẩy |
| Kinh độ | – | ✔ khi công khai | Số thập phân, 6 chữ số sau dấu phẩy |

**Xử lý.** (1) Artisan chọn bằng cách bấm / kéo điểm đánh dấu trên bản đồ. (2) Điểm phải nằm trong bán kính 5 km (khoảng cách đường chim bay) tính từ tâm làng; ngoài vùng thì không lưu. (3) Showroom đã công khai không được xóa tọa độ.

**Kết quả / lỗi.** ERR-SHOW-03, ERR-SHOW-08.

**AC.** (1) **G** Artisan chọn một điểm trong làng và lưu **W** mở SCR-07 **T** pin của hộ nằm đúng điểm đó. (2) **G** điểm cách tâm làng 6 km **W** lưu **T** ERR-SHOW-03, tọa độ cũ giữ nguyên.

#### FR-SHOW-06 · Giờ mở cửa và cờ nhận khách · Must

**Mô tả & quyền.** Artisan khai giờ mở cửa theo từng ngày trong tuần. BR-16, BRULE-12.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Giờ mở cửa (7 dòng, Thứ Hai … Chủ nhật) | Mỗi ngày: "Nghỉ", hoặc giờ mở + giờ đóng | – | `HH:mm`; giờ mở < giờ đóng; không qua nửa đêm; mỗi ngày một khung |
| Nhận khách tham quan / trải nghiệm | Cờ | ✔ | Bật / tắt; mặc định tắt |

**Xử lý.** Ngày chưa khai hiển thị "Chưa cập nhật" và được coi là không mở cửa (FR-MAP-03). Lưu cả 7 dòng trong một thao tác.

**Kết quả / lỗi.** ERR-SHOW-04.

**AC.** (1) **G** khai Thứ Hai 08:00–17:00, Chủ nhật nghỉ **W** lưu **T** showroom và popup bản đồ hiển thị đúng. (2) **G** giờ đóng 08:00, giờ mở 08:00 **W** lưu **T** ERR-SHOW-04.

#### FR-SHOW-07 · Công khai showroom và cấp URL cố định · Must

**Mô tả & quyền.** Artisan công khai showroom của mình lần đầu. BR-14, BRULE-08, BRULE-09.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Đường dẫn showroom | Do hệ thống sinh từ tên hộ | ✔ | Chữ thường không dấu, số, gạch nối; ≤ 60 ký tự; duy nhất toàn hệ thống |

**Xử lý.** (1) Kiểm tra thông tin tối thiểu: tên hộ, ảnh bìa, câu chuyện làm nghề, địa chỉ, tọa độ; thiếu thì trả danh sách mục còn thiếu. (2) Sinh đường dẫn từ tên hộ tại thời điểm công khai; trùng thì thêm hậu tố số. (3) Từ lần công khai đầu tiên, đường dẫn **không bao giờ đổi**, kể cả khi đổi tên hộ, khóa rồi mở khóa. (4) Trạng thái showroom: Nháp → Công khai; không có thao tác đưa về Nháp (AS-SRS-14). (5) Trước khi công khai, chỉ chủ showroom xem được bản xem trước.

**Kết quả / lỗi.** ERR-SHOW-02.

**AC.** (1) **G** showroom đủ 5 thông tin tối thiểu **W** bấm Công khai **T** showroom mở được tại URL của hộ và xuất hiện trong danh bạ trong ≤ 1 phút. (2) **G** thiếu ảnh bìa và tọa độ **W** bấm Công khai **T** ERR-SHOW-02 liệt kê đúng 2 mục thiếu. (3) **G** showroom đã công khai **W** Artisan đổi tên hộ rồi mở URL cũ **T** vẫn ra đúng showroom đó. (4) **G** một Artisan mới **W** thực hiện FR-SHOW-01, 05, 07 **T** hoàn tất trong ≤ 15 phút (BO-01).

#### FR-SHOW-08 · Trang showroom công khai · Must

**Mô tả & quyền.** Mọi người xem showroom của một hộ. BR-14, BR-01.

| Khối nội dung | Nguồn dữ liệu | BB | Ràng buộc |
|---|---|:-:|---|
| 1 Ảnh bìa + tên hộ + nhãn danh mục, công đoạn | FR-SHOW-01, 04 | ✔ | Ảnh bìa dùng bản large, ở đầu trang |
| 2 Câu chuyện làm nghề | FR-SHOW-01 | ✔ | – |
| 3 Lịch sử gia đình · 4 Nghệ nhân · 5 Chứng nhận · 6 Thư viện ảnh | FR-SHOW-01 … 03 | – | Khối không có dữ liệu thì ẩn, không báo lỗi |
| 7 Bộ sưu tập sản phẩm | Sản phẩm Công khai của hộ | – | Khối nổi bật trước (FR-SHOW-10), sau đó theo thứ tự bộ sưu tập; dùng thumbnail; hơn 24 thì có link "Xem tất cả" tới SCR-04 đã lọc theo hộ |
| 8 Lô gần đây | FR-QR-05 | – | 5 lô mới nhất |
| 9 Vị trí trên bản đồ | FR-SHOW-05 | ✔ | Bản đồ nhỏ có 1 pin + địa chỉ |
| 10 Giờ mở cửa | FR-SHOW-06, FR-MAP-03 | – | 7 ngày + trạng thái hiện tại |
| 11 Liên hệ | FR-SHOW-01 | ✔ | Điện thoại bấm gọi được |

**Xử lý.** Showroom chỉ mở được khi: hộ Đã duyệt, không bị khóa, showroom đã công khai. Trang không có nút mua hàng (BRULE-10).

**Kết quả / lỗi.** ERR-SHOW-06 (SCR-15 có đường về danh bạ hộ).

**AC.** (1) **G** showroom có đủ dữ liệu **W** Guest mở URL **T** thấy đủ 11 khối. (2) **G** showroom chưa có nghệ nhân và chứng nhận **W** mở **T** 2 khối đó ẩn, trang không lỗi. (3) **G** URL không tồn tại hoặc hộ bị khóa **W** mở **T** SCR-15 với đường về danh bạ.

#### FR-SHOW-09 · Danh bạ hộ · Must

**Mô tả & quyền.** Mọi người xem danh sách showroom công khai. BR-15.

| Tham số / dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc danh mục | – | – | Một danh mục / Tất cả |
| Lọc công đoạn chuyên môn | – | – | Một công đoạn / Tất cả |
| Mỗi thẻ hộ | Ảnh bìa (thumbnail), tên hộ, nhãn danh mục, nhãn công đoạn, cờ nhận khách | ✔ | Lưới thẻ; phân trang 12 |

**Xử lý.** Chỉ gồm hộ thỏa điều kiện của FR-SHOW-08. Thứ tự mặc định: tên hộ A → Z theo bảng chữ cái tiếng Việt, áp dụng như nhau cho mọi hộ. Hai bộ lọc kết hợp bằng VÀ.

**Kết quả / lỗi.** –

**AC.** (1) **G** 30 hộ có showroom công khai **W** mở danh bạ **T** duyệt qua các trang thấy đủ 30 hộ, mỗi thẻ có ảnh bìa, tên hộ, danh mục. (2) **G** lọc "Quạt giấy" **W** áp dụng **T** chỉ còn hộ có danh mục đó.

#### FR-SHOW-10 · Sản phẩm nổi bật và thứ tự bộ sưu tập · Should

**Mô tả & quyền.** Artisan tùy biến showroom của mình. BR-17.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Sản phẩm nổi bật | Danh sách có thứ tự | – | 0–6 sản phẩm Công khai của chính hộ |
| Thứ tự bộ sưu tập | Thứ tự của mọi sản phẩm Công khai | – | Hoán vị đầy đủ; sản phẩm mới mặc định ở cuối |

**Xử lý.** Sản phẩm nổi bật bị chuyển Ẩn hoặc bị xóa thì tự rời khỏi danh sách nổi bật.

**Kết quả / lỗi.** ERR-SHOW-05, ERR-SHOW-07.

**AC.** **G** Artisan chọn 3 sản phẩm nổi bật và đổi thứ tự bộ sưu tập **W** Guest mở showroom **T** 3 sản phẩm đó ở khối nổi bật, bộ sưu tập đúng thứ tự đã đặt; chọn sản phẩm thứ 7 → ERR-SHOW-05.

#### FR-SHOW-11 · Trang chủ · Must

**Phụ trách: Thắng** (chuyển từ Trí ở v1.1, OI-SRS-12).

**Mô tả & quyền.** Mọi người xem trang chủ dẫn tới các khu vực công khai. BR-01, BR-66.

| Khối nội dung | Nguồn dữ liệu | BB | Ràng buộc |
|---|---|:-:|---|
| Ảnh lớn giới thiệu làng quạt Chàng Sơn + lối vào Danh bạ hộ, Sản phẩm, Bản đồ, Sàn yêu cầu, Tin tức | Tĩnh | ✔ | – |
| Hộ tiêu biểu | 6 showroom công khai | ✔ | Chọn xoay vòng theo ngày, không cố định hộ nào (không thiên vị) |
| Sản phẩm mới | 8 sản phẩm Công khai mới nhất | ✔ | Thumbnail |
| Tin mới | Tin ghim + tin công khai mới nhất, tối đa 3 | – | – |
| Yêu cầu đang nhận báo giá | 3 yêu cầu mới nhất, dạng rút gọn (BRULE-57) | – | – |

**Xử lý.** Dữ liệu công khai, được phép trễ ≤ 1 phút. Người đã đăng nhập thấy thêm lối vào khu vực làm việc.

**Kết quả / lỗi.** –

**AC.** **G** Guest **W** mở trang chủ **T** thấy đủ các khối, không bị chuyển tới đăng nhập, mỗi khối có link tới trang danh sách tương ứng.

---

### 4.6. PROD – Sản phẩm và danh mục (Trí)

Artisan chỉ thao tác trên sản phẩm của **chính mình**.

#### FR-PROD-01 · Dữ liệu tham chiếu: danh mục và công đoạn mẫu · Must

**Mô tả & quyền.** Hệ thống có sẵn danh mục và công đoạn mẫu; mọi người đọc được. BR-18, BR-26.

| Dữ liệu | Ý nghĩa | BB | Giá trị khởi tạo (theo đúng thứ tự) |
|---|---|:-:|---|
| Danh mục (6) | Tên, mô tả, thứ tự hiển thị, trạng thái (Hoạt động / Ẩn) | ✔ | Quạt giấy · Quạt vải / lụa · Quạt nan tre · Quạt trang trí treo tường · Quạt biểu diễn (múa) · Quạt quà tặng in logo |
| Công đoạn mẫu (9) | Tên, thứ tự | ✔ | Chọn tre / nứa · Chẻ & vót nan · Phơi / sấy nan · Khoan lỗ, xâu chốt, ghép khung · Bồi giấy / vải · Vẽ / in hoa văn · Hoàn thiện · Kiểm phẩm · Thành phẩm |

**Xử lý.** Cùng một nguồn danh mục dùng cho: bộ lọc sản phẩm, bộ lọc danh bạ hộ, bộ lọc bản đồ, form sản phẩm, form yêu cầu báo giá, bộ lọc sàn. Chỉ danh mục Hoạt động mới chọn được ở các form.

**Kết quả / lỗi.** –

**AC.** **G** hệ thống vừa khởi tạo **W** mở bộ lọc danh mục ở SCR-04, SCR-02, SCR-33 **T** cả ba nơi liệt kê đúng 6 danh mục theo đúng thứ tự.

#### FR-PROD-02 · Tạo sản phẩm · Must

**Mô tả & quyền.** Artisan tạo sản phẩm (mẫu) trưng bày. BR-19, BRULE-10, BRULE-11.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tên | – | ✔ | 3–120 ký tự |
| Danh mục | – | ✔ | Đúng một danh mục Hoạt động |
| Mô tả | – | – | ≤ 5.000 ký tự |
| Chất liệu | – | – | ≤ 200 ký tự |
| Kích thước | Văn bản tự do, vd. "Dài 25 cm, xòe 45 cm" | – | ≤ 100 ký tự |
| Giá tham khảo | VND / chiếc | ✔ khi công khai | Kiểu Tiền; 1 … 1.000.000.000 |
| Ảnh | Ảnh đầu tiên là ảnh đại diện | ✔ khi công khai | 0–10 ảnh; ≥ 1 khi Công khai |
| Trạng thái | – | ✔ | Nháp (mặc định) / Công khai |

**Xử lý.** Sản phẩm thuộc đúng hộ của người tạo. Lưu Nháp chỉ cần tên và danh mục. Lưu Công khai cần đủ điều kiện "✔ khi công khai".

**Kết quả / lỗi.** ERR-PROD-01, ERR-PROD-02, ERR-PROD-05, ERR-PROD-06.

**AC.** (1) **G** Artisan Đã duyệt có showroom công khai **W** tạo sản phẩm có tên, danh mục, giá 35.000, 1 ảnh, trạng thái Công khai **T** sản phẩm xuất hiện ở SCR-04 và showroom của hộ trong ≤ 1 phút. (2) **G** không có ảnh **W** đặt Công khai **T** ERR-PROD-02. (3) **G** giá = 0 **W** đặt Công khai **T** ERR-PROD-01 gắn với trường giá.

#### FR-PROD-03 · Sửa sản phẩm và đổi trạng thái · Must

**Mô tả & quyền.** Artisan sửa nội dung và chuyển trạng thái sản phẩm của mình. BR-19.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Các trường của FR-PROD-02 | – | Như FR-PROD-02 | Như FR-PROD-02 |
| Trạng thái | – | ✔ | Chuyển hợp lệ: Nháp → Công khai; Công khai ⇄ Ẩn (AS-SRS-07) |

**Xử lý.** (1) Sản phẩm Công khai không được lưu ở trạng thái thiếu ảnh hoặc thiếu giá. (2) Chuyển Ẩn: sản phẩm rời khỏi mọi danh sách công khai, kết quả tìm kiếm, khối nổi bật; trang chi tiết trả "không tìm thấy"; **trang QR của các lô vẫn mở được** (BRULE-18). (3) Sửa sản phẩm không ảnh hưởng tới các yêu cầu báo giá đã tham chiếu sản phẩm làm mẫu.

**Kết quả / lỗi.** ERR-PROD-01, ERR-PROD-02, ERR-PROD-04, ERR-PROD-09.

**AC.** (1) **G** sản phẩm Công khai có 1 lô **W** Artisan chuyển Ẩn **T** sản phẩm biến mất khỏi SCR-04; trang QR của lô vẫn mở được. (2) **G** sản phẩm Công khai **W** gọi trực tiếp chuyển về Nháp **T** ERR-PROD-09.

#### FR-PROD-04 · Xóa sản phẩm · Must

**Mô tả & quyền.** Artisan xóa sản phẩm của mình khi chưa có lô. BR-19, BRULE-11.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Sản phẩm | – | ✔ | Chưa có lô nào (kể cả lô đã xóa thì coi như chưa có) |

**Xử lý.** Yêu cầu xác nhận. Yêu cầu báo giá đang tham chiếu sản phẩm này làm mẫu vẫn giữ tên sản phẩm tại thời điểm tham chiếu, liên kết tới sản phẩm bị vô hiệu.

**Kết quả / lỗi.** ERR-PROD-03, ERR-PROD-04.

**AC.** **G** sản phẩm đã có 1 lô **W** xóa **T** ERR-PROD-03, gợi ý chuyển Ẩn; sản phẩm còn nguyên.

#### FR-PROD-05 · Danh sách "Sản phẩm của tôi" · Must

**Mô tả & quyền.** Artisan xem mọi sản phẩm của mình ở mọi trạng thái. BR-19.

| Tham số / cột | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc trạng thái | – | – | Nháp / Công khai / Ẩn / Tất cả |
| Cột | Ảnh đại diện (thumbnail), tên, danh mục, giá tham khảo, trạng thái, số lô, ngày cập nhật | ✔ | Phân trang 24; cập nhật gần nhất trước |

**Xử lý.** Từ mỗi dòng có lối tắt: Sửa, Đổi trạng thái, Tạo lô, Xem các lô.

**Kết quả / lỗi.** –

**AC.** **G** Artisan có 2 sản phẩm Nháp, 3 Công khai **W** lọc "Nháp" **T** thấy đúng 2 sản phẩm; không thấy sản phẩm của hộ khác.

#### FR-PROD-06 · Danh sách sản phẩm công khai theo Hộ / Phân loại · Must

**Mô tả & quyền.** Mọi người duyệt sản phẩm. BR-20, BR-01.

| Tham số / dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc phân loại (danh mục) | – | – | Một danh mục / Tất cả |
| Lọc hộ | – | – | Một hộ / Tất cả |
| Mỗi thẻ sản phẩm | Ảnh thumbnail, tên, giá tham khảo (nhãn "Giá tham khảo"), tên hộ | ✔ | Lưới thẻ; phân trang 24; mặc định mới công khai trước |

**Xử lý.** Chỉ gồm sản phẩm thỏa AS-SRS-19. Hai bộ lọc kết hợp bằng VÀ. Tham số lọc nằm trên URL để chia sẻ được. Ảnh tải dần (FR-MEDIA-05).

**Kết quả / lỗi.** –

**AC.** (1) **G** 300 sản phẩm công khai **W** mở SCR-04 **T** 24 sản phẩm mỗi trang, thẻ có đủ 4 thông tin. (2) **G** chọn "Quạt vải / lụa" **W** lọc **T** chỉ còn sản phẩm thuộc phân loại đó. (3) **G** chọn một hộ **W** lọc **T** chỉ còn sản phẩm của hộ đó.

#### FR-PROD-07 · Trang chi tiết sản phẩm · Must

**Mô tả & quyền.** Mọi người xem chi tiết một sản phẩm công khai. Không có chức năng mua. BR-21, BRULE-10.

| Dữ liệu hiển thị | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Thư viện ảnh | – | ✔ | Bản medium; bấm xem large; không dùng ảnh gốc |
| Tên, danh mục, mô tả, chất liệu, kích thước | – | ✔ | Trường trống thì ẩn |
| Giá tham khảo | – | ✔ | Luôn kèm nhãn "Giá tham khảo" |
| Hộ làm | Tên hộ + link showroom | ✔ | – |
| Lô gần đây | FR-QR-05 | – | Link tới trang QR |
| Nút "Yêu cầu báo giá theo mẫu này" | FR-RFQ-03 | – | Should |

**Xử lý.** Toàn hệ thống **không tồn tại** giỏ hàng, nút "Thêm vào giỏ", "Mua ngay", "Thanh toán" hay bất kỳ thao tác đặt mua lẻ nào.

**Kết quả / lỗi.** ERR-PROD-04.

**AC.** (1) **G** sản phẩm công khai có 5 ảnh và 2 lô **W** mở chi tiết **T** xem được 5 ảnh ở cỡ lớn, thấy nhãn "Giá tham khảo", link showroom, link tới 2 trang lô. (2) **G** toàn bộ màn hình SCR-01 … SCR-46 **W** rà soát **T** không có nút mua hàng nào.

#### FR-PROD-08 · Tìm kiếm và sắp xếp sản phẩm · Should

**Mô tả & quyền.** Mọi người tìm sản phẩm theo từ khóa và sắp xếp. BR-22.

| Tham số | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Từ khóa | – | – | 2–100 ký tự |
| Sắp xếp | – | – | Mới nhất (mặc định) / Giá tham khảo tăng dần / Giá tham khảo giảm dần |

**Xử lý.** (1) Khớp theo tên sản phẩm; không phân biệt hoa thường và dấu tiếng Việt; một sản phẩm khớp khi tên chứa **mọi** từ của từ khóa, không cần liền nhau. (2) Kết hợp được với bộ lọc của FR-PROD-06. (3) Chỉ tìm trong sản phẩm công khai (BRULE-52).

**Kết quả / lỗi.** ERR-PROD-01 khi từ khóa sai độ dài.

**AC.** **G** có sản phẩm "Quạt lụa vẽ sen" **W** tìm "lụa sen" hoặc "lua sen" **T** sản phẩm đó có trong kết quả; chọn "Giá tăng dần" thì thứ tự đúng theo giá.

#### FR-PROD-09 · Admin quản lý danh mục · Đã hủy (v1.2, trước: Could)

> **Đã hủy ở v1.2.** Lý do: danh mục cố định, nạp bằng dữ liệu seed (FR-PROD-01). Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Admin thêm, sửa, ẩn danh mục. BR-23.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tên danh mục | – | ✔ | 3–60 ký tự; duy nhất |
| Mô tả | – | – | ≤ 300 ký tự |
| Thứ tự hiển thị | – | ✔ | Số nguyên ≥ 1 |
| Trạng thái | – | ✔ | Hoạt động / Ẩn |

**Xử lý.** Danh mục đã có sản phẩm hoặc yêu cầu thì không xóa được, chỉ Ẩn. Danh mục Ẩn không chọn được ở form mới nhưng vẫn hiển thị trên đối tượng cũ. Ghi audit log.

**Kết quả / lỗi.** ERR-PROD-07, ERR-PROD-08.

**AC.** **G** Admin thêm danh mục mới **W** Artisan tạo sản phẩm **T** chọn được danh mục mới; xóa danh mục đã có sản phẩm → ERR-PROD-07.

---

### 4.7. BATCH – Lô và nhật ký sản xuất (Trí)

Artisan chỉ thao tác trên lô của **chính mình** (lô thuộc sản phẩm của hộ). Trạng thái và khóa của lô: mục 5.4.

#### FR-BATCH-01 · Tạo lô · Must

**Mô tả & quyền.** Artisan tạo lô cho một sản phẩm của mình. BR-24, BRULE-13.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Sản phẩm | – | ✔ | Của chính hộ; trạng thái Công khai hoặc Ẩn (AS-SRS-07) |
| Số lượng | Số chiếc trong lô | ✔ | Số nguyên 1 … 1.000.000 |
| Ngày bắt đầu | – | ✔ | Kiểu Ngày; không ở tương lai |
| Ghi chú lô | Hiển thị trên trang QR | – | ≤ 500 ký tự |
| Mã lô | Do hệ thống cấp | – | Duy nhất toàn hệ thống; chỉ gồm chữ hoa, số, gạch nối; ≤ 16 ký tự; đọc và gõ lại được; không đổi suốt vòng đời |

**Xử lý.** (1) Tạo lô ở trạng thái Đang sản xuất. (2) Cấp mã lô và URL công khai, sinh QR ngay (FR-QR-01). (3) Một sản phẩm có nhiều lô độc lập. (4) Hai lô tạo đồng thời không bao giờ trùng mã.

**Kết quả / lỗi.** ERR-BATCH-01, ERR-BATCH-02, ERR-BATCH-11.

**AC.** (1) **G** sản phẩm của chính Artisan **W** tạo lô số lượng 200 **T** lô Đang sản xuất, có mã duy nhất, gắn đúng 1 sản phẩm, có QR. (2) **G** số lượng 0 hoặc −5 **W** tạo **T** ERR-BATCH-01. (3) **G** sản phẩm đã có 1 lô **W** tạo lô thứ hai **T** thành công, 2 lô có mã và QR khác nhau. (4) **G** sản phẩm của hộ khác **W** tạo lô **T** ERR-BATCH-11.

#### FR-BATCH-02 · Danh sách và chi tiết "Lô của tôi" · Must

**Mô tả & quyền.** Artisan xem các lô của mình. BR-24, BR-27.

| Tham số / dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc sản phẩm, lọc trạng thái | – | – | Một sản phẩm / Tất cả; Đang sản xuất / Hoàn thành / Tất cả |
| Cột danh sách | Mã lô, sản phẩm, số lượng, ngày bắt đầu, trạng thái, số mốc, đã gắn phần việc hay chưa | ✔ | Phân trang 20; mới tạo trước |
| Chi tiết lô | Thông tin lô, dòng thời gian mốc, ảnh QR, URL công khai, các phần việc đã gắn | ✔ | – |

**Xử lý.** –

**Kết quả / lỗi.** ERR-BATCH-09.

**AC.** **G** Artisan có 7 lô **W** mở SCR-24 **T** thấy 7 lô; mở một lô thấy QR mà không cần thao tác thêm.

#### FR-BATCH-03 · Sửa và xóa lô · Must

**Mô tả & quyền.** Artisan sửa thông tin lô Đang sản xuất; xóa lô chưa dùng. BRULE-14, BRULE-17.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Số lượng, ngày bắt đầu, ghi chú lô | – | Như FR-BATCH-01 | Như FR-BATCH-01; chỉ sửa khi lô Đang sản xuất |

**Xử lý.** (1) Mã lô, sản phẩm, URL và QR không bao giờ đổi. (2) Xóa lô chỉ được khi lô **chưa có mốc nào** và **chưa gắn vào phần việc nào**; sau khi xóa, URL của lô trả ERR-QR-01. (3) Lô Hoàn thành không sửa được thông tin lô.

**Kết quả / lỗi.** ERR-BATCH-01, ERR-BATCH-02, ERR-BATCH-06, ERR-BATCH-08, ERR-BATCH-09.

**AC.** (1) **G** lô Đang sản xuất **W** sửa số lượng 200 → 250 **T** trang QR hiện 250; QR không đổi. (2) **G** lô đã có 1 mốc **W** xóa **T** ERR-BATCH-08.

#### FR-BATCH-04 · Thêm mốc nhật ký · Must

**Mô tả & quyền.** Artisan ghi một mốc cho lô Đang sản xuất của mình. BR-25, BRULE-15.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Công đoạn | Tên công đoạn | ✔ | Chọn 1 trong 9 công đoạn mẫu, hoặc tên tự đặt 2–60 ký tự (FR-BATCH-06) |
| Ngày thực hiện | – | ✔ | Kiểu Ngày; không ở tương lai |
| Mô tả | – | ✔ | 10–1.000 ký tự |
| Ảnh minh chứng | – | ✔ | 1–10 ảnh |

**Xử lý.** (1) Chỉ thêm khi lô Đang sản xuất. (2) Dòng thời gian sắp theo ngày thực hiện tăng dần; cùng ngày thì theo thời điểm tạo mốc. (3) Mốc hiện trên trang QR trong ≤ 1 phút. (4) Một công đoạn có thể xuất hiện nhiều lần trong một lô.

**Kết quả / lỗi.** ERR-BATCH-03, ERR-BATCH-04, ERR-BATCH-05, ERR-BATCH-06, ERR-BATCH-09.

**AC.** (1) **G** lô Đang sản xuất **W** thêm mốc có công đoạn, ngày, mô tả, 2 ảnh **T** mốc hiện trên dòng thời gian đúng vị trí theo ngày. (2) **G** mốc không có ảnh **W** lưu **T** ERR-BATCH-03. (3) **G** ngày là ngày mai **W** lưu **T** ERR-BATCH-04. (4) **G** thêm mốc ngày 01/12 sau khi đã có mốc ngày 05/12 **W** xem dòng thời gian **T** mốc 01/12 đứng trước.

#### FR-BATCH-05 · Sửa và xóa mốc nhật ký · Must

**Mô tả & quyền.** Artisan sửa / xóa mốc của lô Đang sản xuất của mình. BR-25, BRULE-16.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Các trường của FR-BATCH-04 | – | Như FR-BATCH-04 | Như FR-BATCH-04; sau khi sửa vẫn phải còn ≥ 1 ảnh |

**Xử lý.** Lô Hoàn thành: mọi thao tác sửa, xóa mốc, thêm mốc đều bị từ chối.

**Kết quả / lỗi.** ERR-BATCH-03 … ERR-BATCH-06, ERR-BATCH-09.

**AC.** **G** lô Hoàn thành **W** Artisan sửa hoặc xóa một mốc (kể cả gọi trực tiếp) **T** ERR-BATCH-06, mốc không đổi.

#### FR-BATCH-06 · Gợi ý công đoạn mẫu và công đoạn tự đặt · Must

**Mô tả & quyền.** Form mốc gợi ý 9 công đoạn mẫu; Artisan được dùng tên riêng. BR-26.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Danh sách gợi ý | 9 công đoạn mẫu theo đúng thứ tự (FR-PROD-01) | ✔ | Công đoạn chưa dùng trong lô được đưa lên trước, vẫn giữ thứ tự mẫu |
| Tên công đoạn tự đặt | – | – | 2–60 ký tự |

**Xử lý.** (1) Không bắt buộc dùng đủ 9 công đoạn hay theo đúng thứ tự (hộ chuyên một công đoạn chỉ ghi công đoạn của mình). (2) Tên công đoạn được lưu theo từng mốc; đổi tên là sửa mốc (AS-SRS-08). (3) Trang QR hiển thị đúng tên đã lưu.

**Kết quả / lỗi.** ERR-BATCH-05.

**AC.** (1) **G** Artisan mở form thêm mốc **W** mở danh sách công đoạn **T** thấy đủ 9 công đoạn mẫu đúng thứ tự. (2) **G** nhập tên riêng "Nhuộm nan" **W** lưu **T** mốc được lưu với tên đó và hiện trên trang QR.

#### FR-BATCH-07 · Đánh dấu lô Hoàn thành · Should

**Mô tả & quyền.** Artisan kết thúc lô của mình. BR-29, BRULE-16.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lô | – | ✔ | Đang sản xuất; có ≥ 1 mốc |

**Xử lý.** Yêu cầu xác nhận (thao tác không hoàn tác được). Ghi *ngày hoàn thành* = ngày hiện tại. Từ đây nhật ký bị khóa. Đồng thời với thao tác thêm / sửa mốc: đúng một thao tác thành công.

**Kết quả / lỗi.** ERR-BATCH-06, ERR-BATCH-07.

**AC.** (1) **G** lô có ≥ 1 mốc **W** đánh dấu Hoàn thành **T** trang QR hiện nhãn "Hoàn thành" và ngày hoàn thành. (2) **G** lô chưa có mốc **W** đánh dấu **T** ERR-BATCH-07.

#### FR-BATCH-08 · Ghi chú đính chính · Đã hủy (v1.2, trước: Should)

> **Đã hủy ở v1.2.** Lý do: lô Hoàn thành bị khóa hoàn toàn; bỏ thực thể ghi chú đính chính. Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Artisan thêm ghi chú đính chính cho lô Hoàn thành của mình. BR-29.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Nội dung đính chính | – | ✔ | 10–1.000 ký tự |
| Mốc liên quan | – | – | Một mốc của chính lô đó |

**Xử lý.** Ghi chú chỉ thêm, không sửa, không xóa. Hiển thị trên trang QR kèm thời điểm, đặt cạnh mốc liên quan (nếu có) hoặc cuối dòng thời gian. Các mốc gốc không đổi.

**Kết quả / lỗi.** ERR-BATCH-10, ERR-BATCH-12.

**AC.** **G** lô Hoàn thành **W** thêm ghi chú đính chính **T** ghi chú hiện trên trang QR kèm thời điểm; nội dung các mốc gốc giữ nguyên.

#### FR-BATCH-09 · Lưu nháp mốc trên thiết bị khi mất mạng · Đã hủy (v1.2, trước: Could)

> **Đã hủy ở v1.2.** Lý do: bỏ lưu nháp offline (IndexedDB). Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Artisan không mất nội dung đang soạn khi mạng ở xưởng yếu. BR-31.

| Trường được lưu nháp | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Công đoạn, ngày, mô tả | Phần chữ của form mốc | ✔ | Lưu trên thiết bị, theo từng lô; ảnh không nằm trong phạm vi lưu nháp |

**Xử lý.** Tự lưu khi nội dung thay đổi. Mở lại form thì khôi phục và hỏi người dùng dùng tiếp hay bỏ. Xóa nháp sau khi gửi thành công. Nháp không rời khỏi thiết bị.

**Kết quả / lỗi.** –

**AC.** **G** đang soạn mốc và mất mạng **W** mở lại form sau khi có mạng **T** nội dung chữ còn nguyên và gửi được.

---

### 4.8. QR – Trang QR truy xuất nguồn gốc (Trí)

#### FR-QR-01 · Sinh QR và URL công khai cho lô · Must

**Mô tả & quyền.** Hệ thống tự sinh đúng một QR cho mỗi lô ngay khi tạo lô. BR-27, BRULE-14.

| Dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| URL công khai của lô | Địa chỉ gốc của hệ thống + mã lô | ✔ | Cố định suốt vòng đời lô; không cần đăng nhập |
| Nội dung QR | Chính là URL công khai | ✔ | Không chứa dữ liệu nào khác |

**Xử lý.** (1) Mỗi lô đúng 1 QR; 2 lô bất kỳ có URL khác nhau. (2) Sửa lô, sửa mốc, hoàn thành lô không làm đổi QR. (3) Mọi sản phẩm cùng lô dùng chung QR. (4) Địa chỉ gốc lấy từ cấu hình; đổi địa chỉ gốc thì QR đã in trước đó hết dùng được (ràng buộc vận hành, RISK-08).

**Kết quả / lỗi.** –

**AC.** (1) **G** vừa tạo lô **W** mở SCR-25 **T** thấy QR ngay. (2) **G** 2 lô của cùng sản phẩm **W** so sánh **T** 2 QR dẫn tới 2 URL khác nhau. (3) **G** sửa số lượng lô và thêm mốc **W** so sánh QR trước / sau **T** giống hệt nhau.

#### FR-QR-02 · Xem và tải ảnh QR · Must

**Mô tả & quyền.** Artisan xem, tải ảnh QR của lô **của mình** để in. BR-27.

| Dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Ảnh QR tải về | Tệp ảnh PNG | ✔ | Cạnh ≥ 1.000 px; có viền trắng quanh mã; in mã lô bên dưới; mức sửa lỗi đủ để quét được khi in ở cỡ 2 × 2 cm |
| Tên tệp | – | ✔ | Chứa mã lô |

**Xử lý.** Tải được ở mọi trạng thái của lô.

**Kết quả / lỗi.** ERR-QR-02, ERR-BATCH-09.

**AC.** **G** ảnh QR vừa tải về, in ở cỡ 2 × 2 cm **W** quét bằng camera của 2 điện thoại khác nhau **T** cả hai mở đúng URL công khai của lô.

#### FR-QR-03 · Trang QR công khai của lô · Must

**Mô tả & quyền.** Guest (không đăng nhập) xem trang truy xuất của lô. Trang được thiết kế ưu tiên di động. BR-28, BRULE-15, BRULE-18.

| Khối nội dung | Dữ liệu | BB | Ràng buộc |
|---|---|:-:|---|
| (a) Tóm tắt showroom | Ảnh bìa, tên hộ, 300 ký tự đầu của câu chuyện làm nghề, chứng nhận (tên, đơn vị cấp, năm), link showroom | ✔ | Ở đầu trang |
| (b1) Sản phẩm và lô | Tên sản phẩm, ảnh đại diện, mã lô, số lượng, ngày bắt đầu, trạng thái (Đang sản xuất / Hoàn thành + ngày hoàn thành), ghi chú lô | ✔ | Link tới trang sản phẩm nếu sản phẩm công khai |
| (b2) Dòng thời gian | Mỗi mốc: công đoạn, ngày, mô tả, toàn bộ ảnh minh chứng | ✔ | Từ mốc sớm nhất, mốc đầu ở trên cùng; đủ 100% mốc, không phân trang |
| Lối đi tiếp | Showroom, sản phẩm khác của hộ, vị trí trên bản đồ | ✔ | – |

**Xử lý.** (1) Không yêu cầu đăng nhập, không hiện hộp thoại chặn. (2) Dùng được bằng một tay ở bề rộng 360 px: một cột, không cuộn ngang, vùng chạm ≥ 44 px. (3) Ảnh mốc dùng bản medium, tải dần; bấm xem large. (4) Nội dung chính hiển thị ≤ 3 giây trên 4G (NFR-01.2). (5) Trang là dữ liệu công khai, được phép trễ ≤ 1 phút; không chứa dữ liệu kín nào (không có số lượng đơn hàng, Buyer, giá báo giá).

**Kết quả / lỗi.** ERR-QR-01.

**AC.** (1) **G** lô có 9 mốc **W** Guest mở URL trên điện thoại **T** thấy phần (a) và (b) với đủ 9 mốc từ sớm nhất, mỗi mốc có công đoạn, ngày, mô tả, ảnh. (2) **G** giả lập 4G **W** mở trang **T** nội dung chính hiện trong ≤ 3 giây. (3) **G** bề rộng 360 px **W** cuộn hết trang **T** không cuộn ngang.

#### FR-QR-04 · Trang QR ở các trạng thái đặc biệt · Must

**Mô tả & quyền.** Trang QR luôn trả lời có nghĩa cho người quét. BR-28, BRULE-07, BRULE-18.

| Tình huống | Hành vi bắt buộc | BB | Ghi chú |
|---|---|:-:|---|
| Lô chưa có mốc | Hiện phần (a), (b1) và dòng "Lô đang được chuẩn bị" | ✔ | BR-28 (3) |
| Sản phẩm của lô đang Ẩn | Trang vẫn mở bình thường; tên sản phẩm không có link | ✔ | BRULE-18 |
| Hộ đang bị khóa | Trang vẫn mở, kèm nhãn "Hộ đang tạm ngừng hoạt động"; không có link showroom / sản phẩm khác | ✔ | BRULE-07 |
| Mã lô không tồn tại / lô đã xóa | Trang thân thiện "Không tìm thấy lô" + link về trang chủ | ✔ | ERR-QR-01 |

**Xử lý.** –

**Kết quả / lỗi.** ERR-QR-01.

**AC.** (1) **G** lô chưa có mốc **W** mở trang **T** thấy phần (a) và "Lô đang được chuẩn bị". (2) **G** hộ bị khóa **W** mở trang QR của lô **T** trang vẫn mở, có nhãn tạm ngừng. (3) **G** mã lô sai **W** mở **T** trang ERR-QR-01, không phải trang lỗi kỹ thuật.

#### FR-QR-05 · Khối "Lô gần đây" · Should

**Mô tả & quyền.** Showroom và trang chi tiết sản phẩm hiển thị các lô gần đây. BR-30.

| Dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Mỗi lô | Tên sản phẩm, mã lô, trạng thái, link trang QR | ✔ | Tối đa 5 lô, mới tạo trước |

**Xử lý.** Trên showroom: lô của mọi sản phẩm **Công khai** của hộ. Trên trang sản phẩm: lô của sản phẩm đó. Lô của sản phẩm Ẩn không xuất hiện trong khối này (vẫn mở được qua QR).

**Kết quả / lỗi.** –

**AC.** **G** hộ có 7 lô **W** mở showroom **T** thấy 5 lô mới nhất, mỗi lô có đủ 4 thông tin và link mở đúng trang QR.

---

### 4.9. MEDIA – Tải và tối ưu ảnh (Trí)

#### FR-MEDIA-01 · Tải nhiều ảnh trong một lần · Must

**Mô tả & quyền.** Người đã đăng nhập tải ảnh theo ngữ cảnh được phép (F26). BR-64, BRULE-55.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tệp | – | ✔ | 1–10 tệp mỗi lần |
| Ngữ cảnh | Ảnh sẽ dùng cho việc gì | ✔ | Xem bảng dưới; quyết định ai được tải và ảnh công khai hay kín |

| Ngữ cảnh | Ai được tải | Tính kín (FR-MEDIA-08) |
|---|---|---|
| Showroom, sản phẩm, mốc nhật ký | Artisan Đã duyệt | Công khai |
| Tin tức | Admin | Kín khi tin còn Nháp; công khai khi tin Đã đăng (BRULE-54) |
| Hồ sơ xét duyệt | Artisan Chờ duyệt / Từ chối (nộp lại); Admin (FR-ADM-11) | Kín |
| Ảnh mẫu báo giá | Artisan Đã duyệt | Kín |
| Tin nhắn bàn bạc | Buyer, Artisan Đã duyệt | Kín |
| Tệp đính kèm yêu cầu | Buyer | Kín |

**Xử lý.** (1) Từng tệp được kiểm tra và xử lý độc lập (FR-MEDIA-02, 03). (2) Kết quả trả về **theo từng tệp**: thành công (kèm định danh ảnh và bản xem trước) hoặc bị từ chối (kèm mã lỗi). (3) Có chỉ báo tiến trình cho từng tệp. (4) Ảnh tải lên chưa được gắn vào đối tượng nào sau 24 giờ thì bị dọn.

**Kết quả / lỗi.** ERR-MEDIA-01 … ERR-MEDIA-05, ERR-MEDIA-08, ERR-AUTH-03.

**AC.** (1) **G** chọn 10 ảnh hợp lệ, mỗi ảnh 10 MB **W** tải lên **T** cả 10 được lưu, có chỉ báo tiến trình, xong trong ≤ 30 giây. (2) **G** chọn 11 ảnh **W** tải lên **T** ERR-MEDIA-03, không ảnh nào được lưu. (3) **G** Buyer **W** tải ảnh với ngữ cảnh "Sản phẩm" **T** ERR-AUTH-03.

#### FR-MEDIA-02 · Kiểm tra tệp và từ chối riêng lẻ · Must

**Mô tả & quyền.** Hệ thống kiểm tra từng tệp tải lên. BR-64, BRULE-55, NFR-09.

| Kiểm tra | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Định dạng | – | ✔ | JPG / PNG / WebP, xác định theo **nội dung tệp**, không theo phần mở rộng |
| Dung lượng | – | ✔ | ≤ 10 MB mỗi tệp |
| Đọc được | – | ✔ | Giải mã được thành ảnh; cạnh dài ≤ 12.000 px |

**Xử lý.** Tệp không đạt bị từ chối riêng, nêu tên tệp và lý do; các tệp hợp lệ trong cùng lần tải vẫn được nhận.

**Kết quả / lỗi.** ERR-MEDIA-01, ERR-MEDIA-02, ERR-MEDIA-05.

**AC.** (1) **G** 5 tệp trong đó có 1 ảnh 12 MB **W** tải lên **T** 4 ảnh được nhận, 1 tệp bị ERR-MEDIA-02 kèm tên tệp. (2) **G** tệp `.gif` đổi tên thành `.jpg` **W** tải lên **T** ERR-MEDIA-01.

#### FR-MEDIA-03 · Tạo 3 kích thước ảnh · Must

**Mô tả & quyền.** Hệ thống tự tạo các phiên bản tối ưu cho mỗi ảnh. BR-65.

| Phiên bản | Cạnh dài | BB | Ràng buộc |
|---|---|:-:|---|
| thumbnail | 300 px | ✔ | WebP; trung bình ≤ 40 KB |
| medium | 800 px | ✔ | WebP; trung bình ≤ 150 KB |
| large | 1.600 px | ✔ | WebP; trung bình ≤ 400 KB |

**Xử lý.** (1) Giữ nguyên tỉ lệ, không cắt, không méo. (2) Ảnh gốc nhỏ hơn kích thước đích thì không phóng to. (3) Xoay đúng chiều theo thông tin hướng của ảnh; loại bỏ siêu dữ liệu (gồm vị trí chụp). (4) Ảnh gốc được giữ lại nhưng **không bao giờ** được phục vụ cho người xem. (5) Xử lý 1 ảnh 10 MB ≤ 5 giây.

**Kết quả / lỗi.** ERR-MEDIA-08.

**AC.** **G** 1 ảnh JPG 8 MB, cạnh dài 4.000 px **W** xử lý xong **T** có 3 phiên bản WebP cạnh dài 300, 800, 1.600 px (sai số ± 1 px), đúng tỉ lệ gốc.

#### FR-MEDIA-04 · Xem trước, xóa, sắp thứ tự, mô tả thay thế · Must

**Mô tả & quyền.** Trước khi lưu form, người dùng quản lý nhóm ảnh vừa tải. BR-64, NFR-14.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Thứ tự | – | ✔ | Kéo thả, hoặc nút lên / xuống trên di động |
| Mô tả thay thế | Cho từng ảnh | – | ≤ 150 ký tự; trống thì dùng tên đối tượng |
| Xóa | Bỏ ảnh khỏi nhóm | – | – |

**Xử lý.** Giới hạn số ảnh của từng đối tượng do FR tương ứng quy định (vd. sản phẩm 10, mốc 10, tin nhắn 3); vượt thì không cho thêm. Ảnh đầu tiên là ảnh đại diện (với sản phẩm, tin tức).

**Kết quả / lỗi.** ERR-MEDIA-07.

**AC.** **G** đã tải 4 ảnh cho sản phẩm **W** đưa ảnh thứ 4 lên đầu, xóa ảnh thứ 2, lưu **T** sản phẩm có 3 ảnh, ảnh đại diện là ảnh vừa đưa lên đầu.

#### FR-MEDIA-05 · Dùng thumbnail và tải dần ở mọi danh sách · Must

**Mô tả & quyền.** Quy tắc hiển thị ảnh áp dụng cho mọi màn hình. BR-65, NFR-02.

| Ngữ cảnh hiển thị | Phiên bản | BB | Ràng buộc |
|---|---|:-:|---|
| Thẻ trong danh sách, popup bản đồ, ảnh đại diện | thumbnail | ✔ | – |
| Ảnh trong trang chi tiết, dòng thời gian | medium | ✔ | – |
| Ảnh bìa, xem phóng to | large | ✔ | – |

**Xử lý.** (1) Ảnh ngoài màn hình chỉ tải khi cuộn tới gần (lazy-load). (2) Khung ảnh giữ chỗ đúng tỉ lệ để trang không giật khi ảnh tải xong. (3) Ảnh lỗi hiện khung thay thế.

**Kết quả / lỗi.** –

**AC.** (1) **G** danh sách 24 sản phẩm **W** tải trang **T** mọi ảnh là bản thumbnail, trung bình ≤ 40 KB; ảnh ngoài màn hình chưa được tải cho tới khi cuộn tới. (2) **G** trang chi tiết **W** mở ảnh lớn **T** dùng bản medium / large, không có yêu cầu nào tải ảnh gốc.

#### FR-MEDIA-06 · Tệp PDF đính kèm yêu cầu báo giá · Should

> **v1.2:** hạ từ Must xuống Should. Lý do: mô tả yêu cầu và ảnh tham khảo đã đủ cho luồng báo giá.

**Mô tả & quyền.** Buyer đính kèm ảnh hoặc PDF vào yêu cầu của mình. BR-32, AS-26.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Tệp | – | – | JPG / PNG / WebP / PDF; ≤ 10 MB mỗi tệp; ≤ 5 tệp mỗi yêu cầu |
| Tên tệp gốc | Hiển thị khi tải xuống | ✔ | ≤ 150 ký tự |

**Xử lý.** PDF chỉ được nhận ở ngữ cảnh "Tệp đính kèm yêu cầu"; được lưu nguyên, không tạo phiên bản ảnh. Tệp đính kèm là dữ liệu kín (FR-MEDIA-08).

**Kết quả / lỗi.** ERR-MEDIA-01, ERR-MEDIA-02, ERR-MEDIA-09, ERR-RFQ-04.

**AC.** **G** Buyer đang soạn yêu cầu **W** đính kèm 1 PDF 3 MB và 1 PNG **T** cả hai được nhận; tải PDF ở form sản phẩm → ERR-MEDIA-09.

#### FR-MEDIA-07 · Giới hạn tần suất tải lên · Đã hủy (v1.2, trước: Must)

> **Đã hủy ở v1.2.** Lý do: giới hạn tần suất tải lên không thuộc tiêu chí chấm; vẫn giữ giới hạn kích thước, số tệp (FR-MEDIA-02). Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Hạn chế lạm dụng. NFR-09.

| Tham số | Ý nghĩa | BB | Giá trị |
|---|---|:-:|---|
| Số lần tải | Mỗi tài khoản | ✔ | Tối đa 20 lần trong 10 phút (mỗi lần ≤ 10 tệp) |

**Xử lý.** Vượt ngưỡng thì từ chối cả lần tải, kèm số phút phải chờ.

**Kết quả / lỗi.** ERR-MEDIA-04.

**AC.** **G** một tài khoản đã tải 20 lần trong 10 phút **W** tải lần 21 **T** ERR-MEDIA-04 kèm thời gian chờ.

#### FR-MEDIA-08 · Kiểm soát truy cập ảnh và tệp kín · Must

**Mô tả & quyền.** Ảnh / tệp kín chỉ trả về cho người có quyền xem đối tượng chứa nó. BRULE-50, BRULE-52, NFR-08.

| Loại tệp kín | Người được xem | BB | Căn cứ |
|---|---|:-:|---|
| Ảnh hồ sơ xét duyệt | Chủ hồ sơ, Admin | ✔ | BRULE-06 |
| Tệp đính kèm yêu cầu | Buyer chủ, Artisan Đã duyệt, Admin | ✔ | BRULE-50 |
| Ảnh mẫu báo giá | Artisan chủ báo giá, Buyer chủ yêu cầu, Admin sau khi yêu cầu đóng | ✔ | BRULE-46 |
| Ảnh tin nhắn | Hai bên của kênh, Admin sau khi yêu cầu đóng | ✔ | BRULE-46 |

**Xử lý.** (1) Quyền được kiểm tra ở **mỗi lần** truy cập tệp; biết địa chỉ của tệp không đủ để xem. (2) Tệp kín không được lưu trong bộ đệm dùng chung. (3) Ảnh công khai (showroom, sản phẩm, mốc, tin công khai) không cần kiểm tra quyền.

**Kết quả / lỗi.** ERR-MEDIA-06.

**AC.** (1) **G** Artisan A có ảnh mẫu trong báo giá **W** Artisan B hoặc Guest truy cập thẳng địa chỉ ảnh đó **T** ERR-MEDIA-06. (2) **G** Guest **W** truy cập thẳng địa chỉ tệp đính kèm của một yêu cầu **T** ERR-MEDIA-06.

#### FR-MEDIA-09 · Bố cục lấy hình ảnh làm trung tâm · Must

**Mô tả & quyền.** Quy tắc trình bày chung của mọi màn hình. BR-66, NFR-04, NFR-14.

| Thành phần | Quy tắc | BB | Áp dụng |
|---|---|:-:|---|
| Thẻ trong lưới | Ảnh chiếm ≥ 60% diện tích thẻ; tỉ lệ khung ảnh thống nhất trong một lưới | ✔ | SCR-02, SCR-04, SCR-08, khối sản phẩm ở SCR-01, SCR-03 |
| Ảnh bìa lớn đầu trang | – | ✔ | SCR-03, SCR-06 |
| Mốc nhật ký | Luôn hiển thị ảnh minh chứng | ✔ | SCR-06, SCR-25 |
| Bộ thành phần dùng chung | Một bộ màu, kiểu chữ, thẻ, nút, nhãn trạng thái, thông báo lỗi | ✔ | Toàn bộ SCR |

**Xử lý.** Ảnh luôn giữ đúng tỉ lệ (lấp khung bằng cách cắt giữa, không kéo giãn). Mỗi trạng thái nghiệp vụ có một nhãn màu thống nhất trên toàn hệ thống.

**Kết quả / lỗi.** –

**AC.** (1) **G** SCR-04, SCR-02 **W** đo một thẻ **T** ảnh chiếm ≥ 60% diện tích. (2) **G** SCR-03, SCR-06 **W** mở **T** có ảnh bìa lớn ở đầu trang. (3) **G** toàn bộ màn hình **W** rà soát **T** dùng chung bộ thành phần; không ảnh nào méo.

---

### 4.10. RFQ – Sàn yêu cầu báo giá, chốt, phần việc, điều phối (Huy)

"Buyer chủ" = Buyer tạo ra yêu cầu. Trạng thái, điều kiện chuyển và quy tắc khóa: mục 5.1, 5.3. Mọi thao tác ghi trong mục này tuân theo FR-RFQ-14.

#### FR-RFQ-01 · Tạo và lưu nháp yêu cầu · Must

**Mô tả & quyền.** Buyer soạn yêu cầu ở trạng thái Draft (ST-01). BR-32.

| Trường | Ý nghĩa | BB (nháp / đăng) | Ràng buộc |
|---|---|:-:|---|
| Tiêu đề | – | ✔ / ✔ | Nháp: 1–150 ký tự. Đăng: 10–150 ký tự |
| Danh mục | – | – / ✔ | Một danh mục Hoạt động |
| Sản phẩm mẫu tham chiếu | – | – / – | Một sản phẩm đang công khai (AS-SRS-19) |
| Công đoạn cần gia công | Dùng để ghép hộ (AS-SRS-05) | – / – | 0–9 công đoạn mẫu |
| Số lượng | Số chiếc | – / ✔ | Số nguyên 1 … 1.000.000 |
| Mô tả tùy chỉnh | Yêu cầu chi tiết: mẫu, màu, nội dung in… | – / ✔ | Đăng: 30–5.000 ký tự |
| Tệp đính kèm | Logo, mẫu thiết kế | – / – | 0–5 tệp (FR-MEDIA-06) |
| Ngân sách dự kiến | Tổng ngân sách, VND | – / – | Kiểu Tiền; > 0; ≤ 999.999.999.999 |
| Hạn nhận báo giá | – | – / ✔ | Kiểu Ngày (AS-SRS-04) |
| Hạn giao hàng | – | – / ✔ | Kiểu Ngày |

**Xử lý.** (1) Lưu nháp chỉ kiểm tra tiêu đề và kiểu dữ liệu của các trường đã nhập. (2) Nháp chỉ chủ sở hữu thấy: không có trên sàn, không có trong bảng điều phối của Admin (BRULE-51). (3) Ghi lịch sử trạng thái "– → Draft".

**Kết quả / lỗi.** ERR-RFQ-01, ERR-RFQ-04, ERR-RFQ-23.

**AC.** (1) **G** Buyer đã đăng nhập **W** lưu nháp khi mới nhập tiêu đề **T** yêu cầu Draft được lưu. (2) **G** nháp của Buyer A **W** Buyer B, Guest, Artisan, Admin mở sàn hoặc truy cập thẳng địa chỉ nháp **T** không thấy (ERR-RFQ-15).

#### FR-RFQ-02 · Sửa và xóa nháp · Must

**Mô tả & quyền.** Buyer chủ sửa, xóa yêu cầu Draft của mình. BR-32, BRULE-24.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Các trường của FR-RFQ-01 | – | Như FR-RFQ-01 | Như FR-RFQ-01 |

**Xử lý.** Xóa nháp là xóa hẳn, kèm tệp đính kèm và dòng lịch sử "– → Draft" (ST-01) của nháp đó (ngoại lệ duy nhất của FR-RFQ-21, NFR-15.3); yêu cầu xác nhận. Chỉ Draft mới xóa được.

**Kết quả / lỗi.** ERR-RFQ-01, ERR-RFQ-15, ERR-RFQ-25.

**AC.** (1) **G** nháp **W** Buyer xóa **T** nháp biến mất khỏi "Yêu cầu của tôi". (2) **G** yêu cầu Sent **W** gọi trực tiếp thao tác xóa **T** ERR-RFQ-25.

#### FR-RFQ-03 · Tạo nhanh yêu cầu từ một sản phẩm · Should

**Mô tả & quyền.** Buyer bấm "Yêu cầu báo giá theo mẫu này" trên trang sản phẩm. BR-33.

| Trường điền sẵn | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Sản phẩm mẫu | = sản phẩm đang xem | ✔ | Đang công khai |
| Danh mục | = danh mục của sản phẩm | ✔ | Buyer vẫn sửa được |

**Xử lý.** Mở form FR-RFQ-01 với 2 trường điền sẵn; chưa lưu gì cho tới khi Buyer bấm lưu. Guest bấm nút → FR-AUTH-06. Artisan và Admin không thấy nút.

**Kết quả / lỗi.** ERR-RFQ-23.

**AC.** **G** Buyer đang xem sản phẩm X thuộc danh mục Y **W** bấm nút **T** form mở với sản phẩm mẫu = X, danh mục = Y; Guest bấm thì tới SCR-12 và sau đăng nhập quay lại.

#### FR-RFQ-04 · Đăng yêu cầu lên sàn (Draft → Sent) · Must

**Mô tả & quyền.** Buyer chủ đăng yêu cầu (ST-02). BR-34, BRULE-19.

| Điều kiện kiểm tra khi đăng | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Các trường cột "đăng" của FR-RFQ-01 | – | ✔ | Như FR-RFQ-01 |
| Hạn nhận báo giá | – | ✔ | Từ (ngày đăng + 1) đến (ngày đăng + 30) |
| Hạn giao hàng | – | ✔ | ≥ hạn nhận báo giá + 1 ngày |
| Sản phẩm mẫu (nếu có) | – | – | Còn công khai tại thời điểm đăng |

**Xử lý.** (1) Kiểm tra tại thời điểm bấm Đăng, không dựa vào lần lưu nháp trước. (2) Chuyển Sent, ghi *thời điểm đăng*, ghi lịch sử. (3) Yêu cầu hiện trên sàn trong ≤ 1 phút. (4) Ghép hộ và phát NTF-01 (FR-RFQ-05). (5) Từ đây không xóa được, chỉ hủy.

**Kết quả / lỗi.** ERR-RFQ-01, ERR-RFQ-02, ERR-RFQ-03, ERR-RFQ-06, ERR-RFQ-23.

**AC.** (1) **G** nháp đạt mọi điều kiện **W** bấm Đăng **T** yêu cầu Sent, hiện trên sàn trong ≤ 1 phút. (2) **G** hạn nhận báo giá là hôm nay hoặc quá khứ **W** Đăng **T** ERR-RFQ-02, yêu cầu vẫn Draft. (3) **G** hạn giao = hạn nhận báo giá **W** Đăng **T** ERR-RFQ-03. (4) **G** bấm Đăng 2 lần liên tiếp **W** xử lý **T** chỉ 1 lần chuyển trạng thái, 1 bộ thông báo.

#### FR-RFQ-05 · Ghép hộ phù hợp và đánh dấu · Must

**Mô tả & quyền.** Hệ thống xác định hộ phù hợp với yêu cầu, thông báo và ưu tiên hiển thị cho họ. BR-35, BRULE-44.

| Tiêu chí ghép (chỉ cần thỏa một) | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Danh mục | Hộ có danh mục chuyên về trùng danh mục của yêu cầu | ✔ | FR-SHOW-04 |
| Công đoạn | Yêu cầu có chọn công đoạn và hộ có công đoạn chuyên môn trùng ít nhất một | ✔ | AS-SRS-05 |
| Sản phẩm mẫu | Hộ là chủ của sản phẩm mẫu tham chiếu | ✔ | – |

**Xử lý.** (1) Chỉ xét Artisan Đã duyệt, không bị khóa. (2) Khi yêu cầu chuyển Sent: mỗi hộ phù hợp nhận đúng 1 NTF-01 trong ≤ 1 phút; hộ không phù hợp không nhận. (3) Trên sàn, hộ phù hợp thấy nhãn "Phù hợp với xưởng của bạn" và yêu cầu đó được xếp trước các yêu cầu không phù hợp. (4) Tính phù hợp để hiển thị nhãn được xét theo hồ sơ xưởng **hiện tại** của hộ. (5) Hộ không phù hợp vẫn thấy và vẫn gửi báo giá được. (6) Không có tiêu chí nào khác (lịch sử trúng thầu, thứ tự đăng ký…) được dùng để ưu tiên.

**Kết quả / lỗi.** –

**AC.** (1) **G** yêu cầu danh mục "Quạt quà tặng in logo"; hộ A có danh mục đó, hộ B không **W** yêu cầu được đăng **T** A nhận 1 NTF-01 trong ≤ 1 phút, B không nhận. (2) **G** A mở sàn **W** xem danh sách **T** yêu cầu có nhãn và đứng trước các yêu cầu không phù hợp. (3) **G** B mở sàn **W** mở yêu cầu **T** vẫn gửi báo giá được.

#### FR-RFQ-06 · Danh sách sàn yêu cầu · Must

**Mô tả & quyền.** Mọi người xem danh sách yêu cầu trên sàn ở dạng rút gọn. BR-36, BR-01, BRULE-57.

| Tham số / dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc trạng thái | – | – | Đang nhận báo giá (mặc định) / Đã chốt và đang thực hiện / Đã kết thúc / Tất cả |
| Lọc danh mục | – | – | Một danh mục / Tất cả |
| Mỗi dòng (mọi người xem) | Tiêu đề, danh mục, số lượng, hạn nhận báo giá, trạng thái, số báo giá | ✔ | Phân trang 20 |
| Thêm cho Artisan Đã duyệt | Nhãn "Phù hợp với xưởng của bạn"; nhãn "Bạn đã báo giá" | – | – |

**Xử lý.** (1) Sàn gồm yêu cầu ở Sent, Bidding, Accepted, In Production, Delivered, Expired và Cancelled **do Buyer hủy**. Không gồm Draft và yêu cầu bị Admin hủy (BRULE-51). (2) "Đang nhận báo giá" = Sent / Bidding và chưa quá hạn nhận báo giá. (3) Số báo giá = số báo giá đang Submitted; sau khi yêu cầu đóng thì giữ con số tại thời điểm đóng (BRULE-47). (4) Thứ tự: với Artisan Đã duyệt, yêu cầu phù hợp trước; sau đó mới đăng trước. (5) Danh sách **không bao giờ** chứa: tên Buyer, mô tả, tệp, ngân sách, tên hộ, giá.

**Kết quả / lỗi.** –

**AC.** (1) **G** sàn có yêu cầu ở nhiều trạng thái **W** lọc "Đang nhận báo giá" **T** chỉ còn yêu cầu Sent / Bidding chưa quá hạn. (2) **G** yêu cầu Draft hoặc bị Admin hủy **W** mở sàn với mọi bộ lọc **T** không xuất hiện. (3) **G** yêu cầu có 3 báo giá Submitted, 1 Withdrawn **W** xem sàn **T** hiện "3 báo giá".

#### FR-RFQ-07 · Chi tiết yêu cầu theo lớp người xem · Must

**Mô tả & quyền.** Trang chi tiết trả về nội dung khác nhau tùy người xem, theo BRULE-46 và mục 6.2. BR-36, BRULE-50, BRULE-57.

| Nhóm dữ liệu | Người được nhận | BB | Căn cứ |
|---|---|:-:|---|
| Rút gọn: tiêu đề, danh mục, số lượng, hạn nhận báo giá, trạng thái, số báo giá | Mọi người, kể cả Guest | ✔ | BRULE-57 |
| Mô tả, hạn giao, sản phẩm mẫu, công đoạn cần gia công | Mọi người **đã đăng nhập** | ✔ | BRULE-46 ⁽¹⁾ |
| Tên hiển thị của Buyer, tệp đính kèm, ngân sách | Buyer chủ, Artisan Đã duyệt, Admin | ✔ | BRULE-50 |
| Sau khi chốt: dòng "Đã chia cho n hộ" | Mọi người đã đăng nhập | ✔ | BRULE-48; không nêu tên hộ |
| Báo giá, kênh, phần việc, liên hệ | Theo FR-BID-06 … 08, FR-BID-13, FR-RFQ-24, FR-RFQ-25 | – | Mục 6.2 |

**Xử lý.** (1) Dữ liệu ngoài quyền **không có mặt trong phản hồi** (không chỉ ẩn trên giao diện). (2) Guest thấy phần rút gọn kèm lời mời "Đăng nhập để xem chi tiết". (3) Yêu cầu Draft: chỉ chủ. Yêu cầu bị Admin hủy: chỉ Buyer chủ, các Artisan đã báo giá và Admin, kèm lý do. Người khác nhận "không tìm thấy". (4) Hiển thị nút hành động theo quyền và trạng thái: Gửi báo giá / Sửa báo giá (Artisan), Quản lý yêu cầu (Buyer chủ), Hủy yêu cầu vi phạm (Admin).

**Kết quả / lỗi.** ERR-RFQ-15.

**AC.** (1) **G** yêu cầu có 3 báo giá Submitted **W** Buyer khác (đã đăng nhập) mở chi tiết **T** thấy tiêu đề, danh mục, số lượng, mô tả, hạn giao, hạn nhận báo giá, trạng thái, "3 báo giá"; phản hồi không chứa giá, tên hộ, tên Buyer, tệp, ngân sách. (2) **G** cùng yêu cầu **W** Guest mở **T** chỉ thấy phần rút gọn. (3) **G** cùng yêu cầu **W** Artisan Đã duyệt mở **T** thấy thêm tên Buyer, tệp đính kèm, ngân sách; không thấy email / điện thoại Buyer.

#### FR-RFQ-08 · Sửa yêu cầu khi chưa có báo giá · Must

**Mô tả & quyền.** Buyer chủ sửa nội dung yêu cầu ở Sent. BR-40, BRULE-24.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Các trường của FR-RFQ-01 | – | Như cột "đăng" | Như FR-RFQ-04; khoảng 1–30 ngày tính từ ngày đăng ban đầu, và hạn nhận báo giá phải còn ở tương lai |

**Xử lý.** (1) Chỉ khi yêu cầu Sent (chưa từng có báo giá). (2) Từ Bidding trở đi nội dung bị khóa, kể cả khi mọi báo giá đã rút (AS-06). (3) Đồng thời với báo giá đầu tiên (ST-03): đúng một thao tác thành công. (4) Sửa yêu cầu không phát lại NTF-01.

**Kết quả / lỗi.** ERR-RFQ-01 … ERR-RFQ-03, ERR-RFQ-05, ERR-RFQ-13.

**AC.** (1) **G** yêu cầu Sent, 0 báo giá **W** Buyer sửa số lượng **T** thay đổi được lưu và hiện trên sàn. (2) **G** yêu cầu Bidding **W** Buyer sửa **T** ERR-RFQ-05 gợi ý hủy và đăng lại.

#### FR-RFQ-09 · Buyer hủy yêu cầu · Must

**Mô tả & quyền.** Buyer chủ hủy yêu cầu trước khi chốt (ST-04, ST-05). BR-40, BRULE-32.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Yêu cầu | – | ✔ | Sent hoặc Bidding |
| Lý do hủy | Hiển thị cho các hộ đã báo giá | – | ≤ 500 ký tự |

**Xử lý.** Nguyên tử: (1) yêu cầu → Cancelled; (2) mọi báo giá Submitted → Void (ST-18); (3) kênh bàn bạc thành chỉ đọc; (4) ghi lịch sử; (5) phát NTF-08 tới các Artisan có báo giá Submitted hoặc Withdrawn. Yêu cầu vẫn hiện trên sàn dưới bộ lọc "Đã kết thúc".

**Kết quả / lỗi.** ERR-RFQ-07, ERR-RFQ-08, ERR-RFQ-09, ERR-RFQ-13.

**AC.** (1) **G** yêu cầu Bidding có 2 báo giá Submitted **W** Buyer hủy **T** yêu cầu Cancelled; 2 báo giá Void; 2 Artisan nhận NTF-08; không gửi được báo giá mới. (2) **G** yêu cầu Accepted **W** Buyer hủy **T** ERR-RFQ-07.

#### FR-RFQ-10 · Admin hủy / ẩn yêu cầu vi phạm · Should

> **v1.2:** hạ từ Must xuống Should. Lý do: ngoại lệ của luồng chính.

**Mô tả & quyền.** Admin hủy yêu cầu vi phạm (ST-06). Đây là can thiệp duy nhất của Admin vào sàn. BR-43, BRULE-45.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Yêu cầu | – | ✔ | Sent hoặc Bidding |
| Lý do | Hiển thị cho Buyer và các hộ đã báo giá | ✔ | Kiểu Lý do |

**Xử lý.** Nguyên tử: như FR-RFQ-09, thêm: (1) đánh dấu "hủy bởi Admin" để ẩn khỏi sàn; (2) ghi audit log; (3) phát NTF-09 kèm lý do tới Buyer chủ và các Artisan đã báo giá. Thao tác này không cho Admin xem nội dung báo giá (yêu cầu sau khi hủy được coi là đã đóng, việc xem theo FR-RFQ-24).

**Kết quả / lỗi.** ERR-RFQ-07, ERR-RFQ-08, ERR-RFQ-09, ERR-RFQ-13, ERR-RFQ-14.

**AC.** (1) **G** yêu cầu Sent hoặc Bidding **W** Admin hủy với lý do hợp lệ **T** yêu cầu Cancelled, biến mất khỏi sàn; Buyer và các Artisan đã báo giá nhận NTF-09 kèm lý do; audit log có 1 bản ghi. (2) **G** lý do trống **W** hủy **T** ERR-RFQ-14. (3) **G** yêu cầu Accepted trở đi **W** hủy **T** ERR-RFQ-07.

#### FR-RFQ-11 · Tự động hết hạn · Must

**Mô tả & quyền.** Hệ thống chuyển yêu cầu sang Expired (ST-07, ST-08). BR-41, BRULE-25, RISK-14.

| Tham số | Ý nghĩa | BB | Giá trị |
|---|---|:-:|---|
| Chu kỳ kiểm tra | – | ✔ | ≤ 15 phút |
| Điều kiện (a) | Sent / Bidding, đã qua hạn nhận báo giá, số báo giá Submitted = 0 | ✔ | ST-07 |
| Điều kiện (b) | Bidding, đã qua hạn nhận báo giá **7 ngày**, chưa chốt | ✔ | ST-08 |

**Xử lý.** (1) Ngoài chu kỳ định kỳ, hạn được kiểm tra **ngay khi có thao tác** trên yêu cầu (xem chi tiết, gửi / sửa / rút báo giá, chốt, hủy): nếu đã thỏa điều kiện thì chuyển Expired trước rồi mới xử lý thao tác. (2) Điều kiện được kiểm tra lại tại thời điểm chuyển. (3) Nguyên tử: yêu cầu → Expired; báo giá Submitted → Void; kênh chỉ đọc; ghi lịch sử (tác nhân: Hệ thống). (4) Phát NTF-10 tới Buyer chủ và các Artisan có báo giá bị Void. (5) Sau hạn nhận báo giá, nếu mọi báo giá bị rút thì điều kiện (a) được áp dụng ở lần kiểm tra kế tiếp.

**Kết quả / lỗi.** Thao tác của người dùng trên yêu cầu đã hết hạn: ERR-RFQ-08 / ERR-BID-08.

**AC.** (1) **G** yêu cầu Sent không có báo giá **W** qua hạn tối đa 15 phút **T** trạng thái Expired, Buyer nhận NTF-10. (2) **G** yêu cầu Bidding có báo giá, đã qua hạn 7 ngày **W** tới lần kiểm tra kế tiếp **T** Expired; Buyer và các Artisan đã báo giá nhận NTF-10; báo giá thành Void. (3) **G** yêu cầu Expired **W** Buyer chốt hoặc Artisan gửi báo giá **T** bị từ chối. (4) **G** yêu cầu vừa quá hạn 1 phút, bộ kiểm tra định kỳ chưa chạy **W** Artisan gửi báo giá mới **T** bị từ chối.

#### FR-RFQ-12 · Trang "Yêu cầu của tôi" · Must

**Mô tả & quyền.** Buyer xem mọi yêu cầu của **chính mình**. BR-42, BRULE-51.

| Tham số / cột | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc trạng thái | – | – | Một trong 8 trạng thái / Tất cả |
| Cột | Tiêu đề, danh mục, số lượng, hạn nhận báo giá, trạng thái, số báo giá, ngày cập nhật | ✔ | Phân trang 20; cập nhật gần nhất trước |

**Xử lý.** Gồm cả Draft và yêu cầu bị Admin hủy (kèm nhãn và lý do).

**Kết quả / lỗi.** –

**AC.** **G** Buyer có 3 yêu cầu ở 3 trạng thái **W** mở SCR-32 **T** thấy đủ 3 với trạng thái và số báo giá; lọc được theo trạng thái.

#### FR-RFQ-13 · Chốt báo giá · Must

**Mô tả & quyền.** Buyer chủ chọn một hoặc nhiều báo giá và chốt (ST-09). Không vai trò nào khác chốt được (BRULE-40). BR-47, BRULE-27, BRULE-33, BRULE-34.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Yêu cầu | – | ✔ | Của chính Buyer; đang Bidding |
| Danh sách báo giá được chọn | – | ✔ | ≥ 1 mục; không trùng; mỗi báo giá thuộc yêu cầu này |
| Số phiên bản đã thấy (cho từng báo giá được chọn) | Phiên bản Buyer đang xem lúc bấm | ✔ | Số nguyên ≥ 1 |

**Xử lý.** Kiểm tra theo thứ tự, lỗi đầu tiên dừng toàn bộ: (1) trạng thái yêu cầu là Bidding (đã áp dụng FR-RFQ-11); (2) danh sách không rỗng; (3) mọi báo giá được chọn đang Submitted; (4) phiên bản hiệu lực của từng báo giá = phiên bản đã thấy; (5) tổng số lượng nhận ≥ số lượng yêu cầu. Nếu đạt, **nguyên tử**: (a) yêu cầu → Accepted, ghi *thời điểm chốt*; (b) báo giá được chọn → Accepted (ST-16); (c) báo giá Submitted còn lại → Rejected (ST-17); báo giá Withdrawn giữ nguyên; (d) mỗi báo giá Accepted sinh đúng 1 phần việc Awarded (ST-19) với số lượng, đơn giá, ngày hoàn thành của phiên bản được chốt; (e) số báo giá công khai được cố định; (f) ghi lịch sử cho yêu cầu, từng báo giá, từng phần việc; (g) phát NTF-06, NTF-07. Tổng số lượng được phép vượt số lượng yêu cầu; giao diện cảnh báo số vượt trước khi xác nhận (OI-06). Chốt được cả trước và sau hạn nhận báo giá.

**Kết quả / lỗi.** ERR-RFQ-07, ERR-RFQ-08, ERR-RFQ-09, ERR-RFQ-10, ERR-RFQ-11, ERR-RFQ-12, ERR-RFQ-13, ERR-RFQ-16. Khi lỗi 10–13: không có gì thay đổi và phản hồi kèm dữ liệu báo giá mới nhất.

**AC.** (1) **G** yêu cầu 5.000 chiếc; A nhận 3.000, B 2.000, C 1.000 **W** Buyer chọn A + B, Chốt **T** yêu cầu Accepted; A, B Accepted; C Rejected; có 2 phần việc 3.000 và 2.000; ba hộ nhận thông báo kết quả. (2) **G** cùng dữ liệu **W** chỉ chọn A **T** ERR-RFQ-10 nêu thiếu 2.000 chiếc; không gì thay đổi. (3) **G** báo giá đã Withdrawn **W** Buyer cố chọn (gọi trực tiếp) **T** ERR-RFQ-12. (4) **G** Admin hoặc Buyer khác **W** gọi trực tiếp thao tác chốt **T** bị từ chối.

#### FR-RFQ-14 · Tuần tự hóa và chống lặp cho luồng báo giá · Must

**Mô tả & quyền.** Yêu cầu hệ thống đối với mọi thao tác ghi trên một yêu cầu, báo giá, phần việc. BR-48, BRULE-35, BRULE-36, BRULE-37, NFR-10.

| Quy tắc | Nội dung | BB | Căn cứ |
|---|---|:-:|---|
| Q1 Tuần tự theo yêu cầu | Mọi thao tác ghi thuộc cùng một yêu cầu (đăng, sửa, hủy, hết hạn, gửi / sửa / rút / gửi lại báo giá, chốt, thao tác phần việc) được xử lý **lần lượt**; thao tác sau luôn thấy kết quả của thao tác trước | ✔ | BRULE-35 |
| Q2 Kiểm tra lại điều kiện | Điều kiện chuyển trạng thái được kiểm tra lại tại thời điểm thực hiện, trên dữ liệu mới nhất | ✔ | BRULE-36 |
| Q3 Một người thắng | Với mỗi cặp xung đột ở mục 5.6, đúng một thao tác thành công; thao tác thua nhận mã lỗi nêu lý do và trạng thái hiện tại | ✔ | BRULE-35 |
| Q4 Tất cả hoặc không | Một thao tác gồm nhiều thay đổi (chốt, hủy, hết hạn, khóa tài khoản) không bao giờ áp dụng dở dang | ✔ | BRULE-33 |
| Q5 Không có hiệu ứng lần hai | Lặp lại một thao tác (bấm 2 lần, 2 thiết bị, gửi lại) không tạo bản ghi thứ hai, không phát thông báo lần hai; lần lặp nhận mã lỗi trạng thái tương ứng | ✔ | BRULE-36 |
| Q6 Bản ghi đã khóa là bất biến | Bản ghi ở trạng thái khóa theo mục 5.1 (bảng khóa) không sửa được bằng bất kỳ chức năng nào, với bất kỳ vai trò nào, kể cả Admin | ✔ | BRULE-37 |

**Xử lý.** Thao tác thua xung đột trả ERR-RFQ-13 / ERR-BID-15 hoặc mã lỗi trạng thái cụ thể hơn (ERR-RFQ-07, ERR-BID-07 …), kèm trạng thái hiện tại để giao diện làm mới.

**Kết quả / lỗi.** ERR-RFQ-06, ERR-RFQ-07, ERR-RFQ-11, ERR-RFQ-13, ERR-BID-07, ERR-BID-15.

**AC.** (1) **G** Buyer đang xem báo giá A phiên bản 1; A lưu phiên bản 2 trước khi Buyer bấm **W** Buyer Chốt **T** ERR-RFQ-11; không báo giá nào đổi trạng thái; Buyer thấy phiên bản 2. (2) **G** Buyer chốt và Artisan A sửa giá gửi cùng lúc **W** xử lý **T** đúng 1 thao tác thành công; nếu chốt thắng thì phần việc mang giá của phiên bản Buyer đã thấy và thao tác sửa nhận ERR-BID-07. (3) **G** Buyer bấm Chốt 2 lần hoặc từ 2 thiết bị **W** xử lý **T** chỉ 1 bộ phần việc; lần sau nhận ERR-RFQ-07. (4) **G** yêu cầu vừa chốt **W** Artisan D gửi báo giá mới **T** ERR-BID-07. (5) **G** lặp mỗi cặp ở mục 5.6 ≥ 20 lần **W** kiểm tra dữ liệu **T** 0 lần cả hai cùng thành công, 0 trạng thái không nhất quán.

#### FR-RFQ-15 · Bắt đầu sản xuất phần việc · Must

**Mô tả & quyền.** Artisan được chọn bắt đầu phần việc **của mình** (ST-20). BR-49, BRULE-28.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Phần việc | – | ✔ | Của chính hộ; đang Awarded |

**Xử lý.** Nguyên tử: phần việc → In Production; ghi thời điểm bắt đầu và lịch sử; nếu yêu cầu đang Accepted thì yêu cầu → In Production (FR-RFQ-20); phát NTF-11 cho Buyer (gộp nội dung NTF-14 nếu yêu cầu đổi trạng thái).

**Kết quả / lỗi.** ERR-RFQ-17.

**AC.** (1) **G** phần việc Awarded, là phần việc đầu tiên của yêu cầu **W** Artisan bấm Bắt đầu sản xuất **T** phần việc In Production; yêu cầu In Production; Buyer nhận 1 thông báo. (2) **G** Artisan không được chọn **W** gọi trực tiếp **T** bị từ chối.

#### FR-RFQ-16 · Cập nhật tiến độ phần việc · Must

**Mô tả & quyền.** Artisan được chọn ghi tiến độ phần việc của mình. BR-49.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Phần trăm hoàn thành | – | ✔ | Số nguyên 0 … 100 |
| Ghi chú | – | – | ≤ 500 ký tự |

**Xử lý.** (1) Chỉ khi phần việc In Production. (2) Mỗi lần cập nhật tạo một bản ghi tiến độ mới (kèm thời điểm); bản ghi cũ không sửa, không xóa. Tiến độ hiện tại = bản ghi mới nhất (AS-SRS-16). (3) Buyer chủ thấy tiến độ hiện tại và toàn bộ các lần cập nhật. (4) Không phát thông báo cho mỗi lần cập nhật tiến độ.

**Kết quả / lỗi.** ERR-RFQ-17, ERR-RFQ-20.

**AC.** **G** phần việc In Production **W** Artisan cập nhật 60% kèm ghi chú **T** Buyer thấy 60% và ghi chú trên trang quản lý yêu cầu; nhập 120% → ERR-RFQ-20.

#### FR-RFQ-17 · Gắn và gỡ lô vào phần việc · Must

**Mô tả & quyền.** Artisan được chọn gắn lô **của chính hộ** vào phần việc của mình. BR-50, BRULE-29.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Phần việc | – | ✔ | Của chính hộ; đang In Production |
| Lô | – | ✔ | Thuộc chính hộ; ở bất kỳ trạng thái nào của lô |

**Xử lý.** (1) Một phần việc gắn được nhiều lô; một lô gắn được vào nhiều phần việc. (2) Gắn một lô đã gắn rồi không tạo bản ghi trùng. (3) Gỡ lô chỉ khi phần việc In Production. (4) Buyer chủ thấy danh sách lô kèm link trang QR. (5) Lô đã gắn vào phần việc thì không xóa được (FR-BATCH-03).

**Kết quả / lỗi.** ERR-RFQ-17, ERR-RFQ-19, ERR-RFQ-21, ERR-BATCH-09.

**AC.** (1) **G** phần việc In Production; Artisan có lô L **W** gắn L **T** Buyer thấy L kèm link trang QR. (2) **G** lô của hộ khác **W** gắn **T** ERR-RFQ-19. (3) **G** phần việc Handed Over **W** gỡ lô **T** ERR-RFQ-21.

#### FR-RFQ-18 · Báo bàn giao phần việc · Must

**Mô tả & quyền.** Artisan được chọn báo đã bàn giao (ST-21). BR-51, BRULE-29.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Phần việc | – | ✔ | Của chính hộ; đang In Production; đã gắn ≥ 1 lô |
| Ghi chú bàn giao | – | – | ≤ 500 ký tự |

**Xử lý.** Nguyên tử: phần việc → Handed Over; ghi *thời điểm bàn giao*; tiến độ = 100%; ghi lịch sử; phát NTF-12. Từ đây không sửa tiến độ, không gắn / gỡ lô.

**Kết quả / lỗi.** ERR-RFQ-17, ERR-RFQ-18.

**AC.** (1) **G** phần việc In Production đã gắn lô **W** báo bàn giao **T** phần việc Handed Over, Buyer nhận NTF-12. (2) **G** chưa gắn lô nào **W** báo bàn giao **T** ERR-RFQ-18.

#### FR-RFQ-19 · Buyer xác nhận đã nhận hàng · Must

**Mô tả & quyền.** Buyer chủ xác nhận đã nhận từng phần việc (ST-22). BR-51.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Phần việc | – | ✔ | Thuộc yêu cầu của chính Buyer; đang Handed Over |

**Xử lý.** Yêu cầu xác nhận. Nguyên tử: phần việc → Delivered; ghi *thời điểm xác nhận*; ghi lịch sử; kênh bàn bạc của phần việc thành chỉ đọc (BRULE-26); nếu 100% phần việc đã Delivered thì yêu cầu → Delivered (FR-RFQ-20); phát NTF-13 cho hộ (và NTF-15 khi yêu cầu Delivered). Không có tự động xác nhận (AS-10).

**Kết quả / lỗi.** ERR-RFQ-17, ERR-RFQ-22.

**AC.** (1) **G** yêu cầu có 2 phần việc, phần 1 Handed Over **W** Buyer xác nhận phần 1 **T** phần 1 Delivered, yêu cầu vẫn In Production. (2) **G** phần 2 Handed Over **W** xác nhận phần 2 **T** yêu cầu Delivered; mọi bản ghi của yêu cầu thành chỉ đọc. (3) **G** phần việc đang In Production **W** xác nhận **T** ERR-RFQ-22. (4) **G** bấm xác nhận 2 lần **W** xử lý **T** chỉ ghi nhận 1 lần, 1 thông báo.

#### FR-RFQ-20 · Tổng hợp trạng thái yêu cầu từ phần việc · Must

**Mô tả & quyền.** Hệ thống tự chuyển trạng thái yêu cầu (ST-10, ST-11). BRULE-30.

| Điều kiện | Chuyển | BB | Ghi chú |
|---|---|:-:|---|
| Yêu cầu Accepted và có ≥ 1 phần việc In Production | → In Production | ✔ | Chỉ một lần, dù nhiều hộ bắt đầu cùng lúc |
| Yêu cầu In Production và 100% phần việc Delivered | → Delivered | ✔ | Trạng thái kết thúc; toàn bộ chỉ đọc |

**Xử lý.** Việc chuyển xảy ra trong cùng thao tác nguyên tử với FR-RFQ-15 / FR-RFQ-19 kích hoạt nó. Ghi lịch sử với tác nhân "Hệ thống". Thông báo: NTF-14, NTF-15 (theo quy tắc gộp AS-SRS-10).

**Kết quả / lỗi.** –

**AC.** **G** yêu cầu Accepted có 2 phần việc **W** 2 hộ bấm Bắt đầu sản xuất cùng lúc **T** yêu cầu chuyển In Production đúng 1 lần; lịch sử yêu cầu có đúng 1 dòng Accepted → In Production.

#### FR-RFQ-21 · Ghi lịch sử chuyển trạng thái · Must

**Mô tả & quyền.** Hệ thống ghi mọi chuyển trạng thái của yêu cầu, báo giá, phần việc. BRULE-38, NFR-15.

| Trường của bản ghi | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Đối tượng | Yêu cầu / báo giá / phần việc + định danh | ✔ | – |
| Từ trạng thái, đến trạng thái | – | ✔ | Từ = "–" khi tạo mới |
| Tác nhân | Người thực hiện, hoặc "Hệ thống" | ✔ | – |
| Thời điểm | – | ✔ | – |
| Lý do | – | – | Bắt buộc với ST-06 |
| Mã dòng chuyển | ST-01 … ST-22 | ✔ | – |

**Xử lý.** Bản ghi được tạo trong cùng thao tác nguyên tử với việc chuyển trạng thái. Không có chức năng sửa / xóa. Ngoại lệ duy nhất: xóa nháp (FR-RFQ-02) xóa luôn lịch sử của nháp đó. Lịch sử này chỉ có một dòng ST-01, vì không có dòng chuyển nào quay về Draft, và nháp chưa từng lên sàn nên không ai ngoài Buyer chủ từng thấy. Tạo phiên bản báo giá mới (ST-13) cũng được ghi (từ Submitted đến Submitted, kèm số phiên bản).

**Kết quả / lỗi.** –

**AC.** **G** chạy trọn kịch bản Draft → Delivered chia 2 hộ **W** đối chiếu dữ liệu **T** mỗi lần chuyển trạng thái của yêu cầu, báo giá, phần việc có đúng 1 bản ghi lịch sử.

#### FR-RFQ-22 · Hiển thị lịch sử trạng thái · Should

**Mô tả & quyền.** Buyer chủ, Artisan liên quan, Admin xem lịch sử của yêu cầu. BR-52.

| Người xem | Phần lịch sử được thấy | BB | Căn cứ |
|---|---|:-:|---|
| Buyer chủ | Lịch sử yêu cầu, mọi báo giá, mọi phần việc | ✔ | – |
| Artisan đã báo giá | Lịch sử yêu cầu + báo giá và phần việc **của mình** | ✔ | BRULE-48 |
| Admin | Lịch sử yêu cầu (mọi lúc); lịch sử báo giá, phần việc sau khi yêu cầu đóng | ✔ | BRULE-42 |

**Xử lý.** Mỗi dòng: từ → đến, tác nhân (tên hiển thị hoặc "Hệ thống"), thời điểm, lý do. Xếp theo thời gian tăng dần. Tác nhân là hộ khác không bao giờ lộ tên với Artisan.

**Kết quả / lỗi.** ERR-RFQ-15.

**AC.** **G** yêu cầu đã đi Draft → Sent → Bidding → Accepted **W** Buyer mở lịch sử **T** thấy đủ 3 lần chuyển đúng thứ tự, mỗi dòng có tác nhân và thời điểm.

#### FR-RFQ-23 · Bảng điều phối đơn · Must

**Mô tả & quyền.** Admin theo dõi (chỉ đọc) mọi yêu cầu và cách chia đơn. BR-53, BRULE-40, BRULE-42.

| Tham số / dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc trạng thái, danh mục | – | – | – |
| Mỗi yêu cầu | Tiêu đề, tên Buyer, danh mục, số lượng, trạng thái, số báo giá, hạn nhận báo giá, hạn giao | ✔ | Mọi yêu cầu trừ Draft; phân trang 20 |
| Phân bổ (chỉ khi yêu cầu từ Accepted trở đi) | Mỗi phần việc: tên hộ, số lượng, trạng thái phần việc, phần trăm tiến độ, số lô đã gắn | ✔ | Không hiển thị đơn giá trên bảng |

**Xử lý.** (1) Với yêu cầu Sent / Bidding: chỉ có **số lượng** báo giá; phản hồi không chứa tên hộ, giá. (2) Bảng không có và hệ thống không tồn tại thao tác nào để Admin chọn hộ, đổi hộ, đổi số lượng phân bổ, chốt thay Buyer. (3) Xem bảng điều phối không ghi audit log; mở chi tiết thì theo FR-RFQ-24.

**Kết quả / lỗi.** –

**AC.** (1) **G** yêu cầu đã chốt chia 2 hộ **W** Admin mở SCR-43 **T** thấy yêu cầu, 2 hộ, số lượng từng hộ, trạng thái và tiến độ từng phần việc. (2) **G** yêu cầu Bidding **W** Admin mở **T** chỉ thấy số báo giá; phản hồi không chứa giá hay tên hộ. (3) **G** bảng điều phối **W** rà soát giao diện và gọi trực tiếp **T** không có thao tác thay đổi phân bổ nào.

#### FR-RFQ-24 · Admin xem chi tiết yêu cầu đã đóng · Should

> **v1.2:** hạ từ Must xuống Should. Lý do: bảng điều phối (FR-RFQ-23) đã cho BQL giám sát.

**Mô tả & quyền.** Sau khi yêu cầu đóng, Admin xem báo giá và kênh bàn bạc ở chế độ chỉ đọc để hỗ trợ tranh chấp; mỗi lần xem được ghi audit log. BRULE-42, BRULE-43, BR-67.

| Dữ liệu | Điều kiện | BB | Ghi audit log |
|---|---|:-:|---|
| Mọi báo giá, lịch sử phiên bản, kết quả chốt, phần việc, liên hệ Buyer | Yêu cầu ở Accepted, In Production, Delivered, Cancelled, Expired | ✔ | "Xem báo giá của yêu cầu đã đóng" |
| Nội dung một kênh bàn bạc | Như trên | ✔ | "Xem kênh bàn bạc" |

**Xử lý.** (1) Yêu cầu ở Sent / Bidding: từ chối, không trả dữ liệu, không ghi log. (2) Mỗi lần tải dữ liệu = 1 bản ghi audit (FR-ADM-12). (3) Admin không gửi được tin nhắn, không sửa được bất kỳ bản ghi nào.

**Kết quả / lỗi.** ERR-RFQ-24, ERR-BID-11.

**AC.** (1) **G** yêu cầu đã Accepted **W** Admin mở chi tiết báo giá **T** thấy mọi báo giá ở chế độ chỉ đọc; audit log có 1 bản ghi "Xem báo giá". (2) **G** yêu cầu Bidding **W** Admin gọi trực tiếp chi tiết báo giá **T** ERR-RFQ-24, không có bản ghi log, không lộ dữ liệu.

#### FR-RFQ-25 · Xem phần việc · Must

**Mô tả & quyền.** Artisan được chọn xem "Phần việc của tôi"; Buyer chủ xem mọi phần việc trên trang quản lý yêu cầu. BR-49, BRULE-46.

| Dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Phần việc | Yêu cầu, hộ, số lượng, đơn giá, thành tiền, ngày hoàn thành cam kết, trạng thái, tiến độ hiện tại, các lần cập nhật tiến độ, lô đã gắn, thời điểm bàn giao / xác nhận | ✔ | Số lượng, đơn giá, ngày hoàn thành bất biến (ST-19) |
| Danh sách "Phần việc của tôi" (Artisan) | Lọc theo trạng thái phần việc | ✔ | Phân trang 20 |
| Nhãn "Trễ hạn" | Khi quá ngày hoàn thành cam kết mà chưa Handed Over | – | Chỉ cảnh báo |

**Xử lý.** Artisan chỉ thấy phần việc của mình, không thấy phần việc, số lượng hay tên của hộ khác trong cùng yêu cầu (BRULE-48). Buyer chủ thấy tất cả. Admin theo FR-RFQ-23, FR-RFQ-24.

**Kết quả / lỗi.** ERR-RFQ-15.

**AC.** **G** yêu cầu chia cho hộ A và B **W** A mở SCR-30, SCR-31 **T** chỉ thấy phần việc của A; phản hồi không chứa dữ liệu của B.

#### FR-RFQ-26 · Lưu nháp yêu cầu trên thiết bị khi mất mạng · Đã hủy (v1.2, trước: Could)

> **Đã hủy ở v1.2.** Lý do: bỏ lưu nháp offline (IndexedDB). Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Buyer không mất nội dung đang soạn khi mất mạng. BR-44.

| Trường được lưu nháp | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Các trường chữ và số của FR-RFQ-01 | – | ✔ | Lưu trên thiết bị; tệp đính kèm không nằm trong phạm vi |

**Xử lý.** Như FR-BATCH-09.

**Kết quả / lỗi.** –

**AC.** **G** Buyer đang soạn yêu cầu và mất mạng **W** mở lại form khi có mạng **T** nội dung chữ đã nhập còn nguyên.

---

### 4.11. BID – Báo giá kín và bàn bạc (Huy)

"Artisan chủ" = Artisan gửi báo giá. Admin không bao giờ gửi, sửa, rút báo giá hay gửi tin nhắn (BRULE-39). Trạng thái báo giá: mục 5.2.

#### FR-BID-01 · Gửi báo giá kín · Must

**Mô tả & quyền.** Artisan gửi một báo giá cho một yêu cầu (ST-12). BR-37, BRULE-20, BRULE-21, BRULE-23.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Yêu cầu | – | ✔ | Sent hoặc Bidding; chưa quá hạn nhận báo giá |
| Đơn giá | VND / chiếc | ✔ | Kiểu Tiền; 1 … 1.000.000.000 |
| Số lượng nhận | Được nhận một phần | ✔ | Số nguyên 1 … số lượng của yêu cầu |
| Ngày hoàn thành | – | ✔ | Kiểu Ngày; không ở quá khứ |
| Ghi chú | – | – | ≤ 1.000 ký tự |
| Ảnh mẫu | – | – | 0–5 ảnh (ảnh kín) |

**Xử lý.** (1) Mỗi Artisan tối đa 1 báo giá cho mỗi yêu cầu; nếu đã có báo giá (ở bất kỳ trạng thái nào) thì từ chối và dẫn tới sửa / gửi lại. (2) Tạo báo giá Submitted, phiên bản 1, ghi *thời điểm gửi lần đầu*. (3) Mở kênh bàn bạc. (4) Số báo giá công khai +1. (5) Nếu yêu cầu đang Sent → Bidding (ST-03); hai báo giá đầu tiên đến cùng lúc: cả hai được nhận, yêu cầu chuyển trạng thái đúng 1 lần. (6) Phát NTF-02 cho Buyer chủ. (7) Ngày hoàn thành sau hạn giao: cảnh báo trước khi gửi, không chặn. (8) Bấm gửi 2 lần chỉ tạo 1 báo giá.

**Kết quả / lỗi.** ERR-BID-01 … ERR-BID-08, ERR-BID-13.

**AC.** (1) **G** yêu cầu 5.000 chiếc đang nhận báo giá **W** Artisan Đã duyệt gửi đơn giá 12.000, nhận 3.000 **T** báo giá phiên bản 1 được ghi nhận, số báo giá trên sàn +1, Buyer nhận NTF-02. (2) **G** Artisan đã có báo giá Submitted **W** gửi báo giá thứ hai **T** ERR-BID-05. (3) **G** số lượng nhận 5.001 hoặc đơn giá 0 **W** gửi **T** ERR-BID-03 / ERR-BID-02. (4) **G** yêu cầu đã quá hạn / đã chốt **W** gửi **T** ERR-BID-06 / ERR-BID-07. (5) **G** Admin hoặc Artisan Chờ duyệt **W** gọi trực tiếp **T** ERR-AUTH-03.

#### FR-BID-02 · Sửa báo giá (tạo phiên bản mới) · Must

**Mô tả & quyền.** Artisan chủ sửa báo giá Submitted của mình (ST-13). BR-38, BRULE-22, BRULE-23.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Đơn giá, số lượng nhận, ngày hoàn thành, ghi chú, ảnh mẫu | – | Như FR-BID-01 | Như FR-BID-01; phải khác phiên bản hiện tại ở ít nhất một trường |

**Xử lý.** (1) Chỉ khi yêu cầu Bidding và báo giá Submitted; được phép cả sau hạn nhận báo giá, cho tới khi chốt. (2) Tạo phiên bản mới, số phiên bản +1; phiên bản cũ **bất biến** và được giữ. (3) Chỉ phiên bản mới nhất có hiệu lực. (4) Phát NTF-03 cho Buyer chủ. (5) Số báo giá công khai không đổi.

**Kết quả / lỗi.** ERR-BID-01 … ERR-BID-04, ERR-BID-07, ERR-BID-08, ERR-BID-09, ERR-BID-13, ERR-BID-14, ERR-BID-15.

**AC.** (1) **G** báo giá phiên bản 1 **W** Artisan đổi đơn giá và lưu **T** phiên bản 2 có hiệu lực, phiên bản 1 còn nguyên trong lịch sử, Buyer nhận NTF-03. (2) **G** yêu cầu đã chốt **W** Artisan sửa **T** ERR-BID-07 ("Yêu cầu đã chốt"). (3) **G** không đổi trường nào **W** lưu **T** ERR-BID-14, không có phiên bản mới.

#### FR-BID-03 · Rút báo giá · Must

**Mô tả & quyền.** Artisan chủ rút báo giá Submitted của mình (ST-14). BR-38.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Báo giá | – | ✔ | Của chính hộ; Submitted; yêu cầu Bidding |

**Xử lý.** Yêu cầu xác nhận. Báo giá → Withdrawn; số báo giá công khai −1; kênh thành chỉ đọc; ghi lịch sử; phát NTF-04. Yêu cầu vẫn ở Bidding dù không còn báo giá nào (AS-06).

**Kết quả / lỗi.** ERR-BID-07, ERR-BID-09, ERR-BID-15.

**AC.** (1) **G** báo giá Submitted **W** Artisan rút **T** báo giá Withdrawn, số báo giá trên sàn giảm 1. (2) **G** yêu cầu đã chốt **W** rút **T** ERR-BID-07.

#### FR-BID-04 · Gửi lại báo giá đã rút · Should

> **v1.2:** hạ từ Must xuống Should. Lý do: ngoại lệ của luồng chính.

**Mô tả & quyền.** Artisan chủ gửi lại báo giá Withdrawn (ST-15). BRULE-20.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Đơn giá, số lượng nhận, ngày hoàn thành, ghi chú, ảnh mẫu | Điền sẵn từ phiên bản gần nhất | Như FR-BID-01 | Như FR-BID-01 |

**Xử lý.** (1) Chỉ khi yêu cầu Bidding **và chưa quá hạn nhận báo giá**. (2) Báo giá → Submitted; tạo phiên bản mới (số phiên bản +1) trên chính báo giá đó; số báo giá công khai +1; kênh mở lại; phát NTF-03.

**Kết quả / lỗi.** ERR-BID-01 … ERR-BID-04, ERR-BID-06, ERR-BID-07, ERR-BID-08, ERR-BID-09.

**AC.** **G** báo giá Withdrawn (đã có 2 phiên bản), yêu cầu còn hạn **W** Artisan gửi lại **T** báo giá Submitted phiên bản 3; sau hạn nhận báo giá thì ERR-BID-06.

#### FR-BID-05 · Lịch sử phiên bản báo giá · Should

> **v1.2:** hạ từ Must xuống Should. Lý do: hệ thống vẫn **lưu** mọi phiên bản (cần cho khóa bản ghi); chỉ màn hình xem lịch sử là Should.

**Mô tả & quyền.** Xem mọi phiên bản của một báo giá. BR-38, BR-39, BRULE-22.

| Dữ liệu mỗi phiên bản | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Số phiên bản, đơn giá, số lượng nhận, thành tiền, ngày hoàn thành, ghi chú, ảnh mẫu, thời điểm tạo | – | ✔ | Mới nhất trước; đánh dấu phiên bản hiệu lực và phiên bản được chốt |

**Xử lý.** Người xem: Artisan chủ (báo giá của mình), Buyer chủ (mọi báo giá của yêu cầu mình), Admin sau khi yêu cầu đóng (FR-RFQ-24). Không ai khác.

**Kết quả / lỗi.** ERR-BID-10.

**AC.** **G** báo giá có 3 phiên bản **W** Buyer chủ mở lịch sử **T** thấy đủ 3 phiên bản với nội dung nguyên vẹn của từng lần.

#### FR-BID-06 · Bảng so sánh báo giá cho Buyer · Must

**Mô tả & quyền.** Buyer chủ xem và so sánh mọi báo giá của yêu cầu **của mình**. BR-39, BRULE-44.

| Cột | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Hộ | Tên hộ + link showroom | ✔ | – |
| Đơn giá | VND / chiếc | ✔ | Của phiên bản hiệu lực |
| Số lượng nhận | – | ✔ | – |
| Thành tiền | Đơn giá × số lượng nhận | ✔ | Hệ thống tính |
| Ngày hoàn thành | – | ✔ | Nhãn "Trễ hạn giao" khi sau hạn giao của yêu cầu |
| Số phiên bản | – | ✔ | Bấm để mở FR-BID-05 |
| Trạng thái | – | ✔ | – |

**Xử lý.** (1) Mặc định xếp theo thời điểm gửi lần đầu (sớm trước); Buyer đổi được sang đơn giá, ngày hoàn thành, thành tiền. Hệ thống không tự gợi ý hay xếp hạng hộ. (2) Báo giá Withdrawn hiển thị mờ, không chọn được. (3) Khi yêu cầu Bidding: mỗi dòng Submitted có ô chọn; thanh tổng hợp hiển thị *tổng số lượng đã chọn / số lượng yêu cầu*, *số còn thiếu hoặc vượt*, *tổng thành tiền*. (4) Mỗi dòng mang theo số phiên bản đang hiển thị, dùng cho FR-RFQ-13.

**Kết quả / lỗi.** ERR-RFQ-15.

**AC.** (1) **G** yêu cầu có 4 báo giá Submitted **W** Buyer chủ mở SCR-34 **T** bảng 4 dòng đủ 7 cột nghiệp vụ, sắp xếp được theo đơn giá và ngày hoàn thành. (2) **G** báo giá có ngày hoàn thành sau hạn giao **W** hiển thị **T** có nhãn "Trễ hạn giao". (3) **G** Buyer khác, Guest, Artisan không phải chủ báo giá **W** gọi trực tiếp **T** bị từ chối, không lộ dữ liệu.

#### FR-BID-07 · Trang "Báo giá của tôi" · Must

**Mô tả & quyền.** Artisan xem mọi báo giá của **chính mình**. BR-42.

| Tham số / cột | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Lọc trạng thái báo giá | – | – | Submitted / Withdrawn / Accepted / Rejected / Void / Tất cả |
| Cột | Tiêu đề yêu cầu, đơn giá, số lượng nhận, ngày hoàn thành, số phiên bản, trạng thái báo giá, trạng thái yêu cầu | ✔ | Phân trang 20; cập nhật gần nhất trước |

**Xử lý.** Gồm cả báo giá của yêu cầu bị Admin hủy, kèm lý do hủy (BRULE-51).

**Kết quả / lỗi.** –

**AC.** **G** Artisan đã báo giá cho 2 yêu cầu **W** mở SCR-27 **T** thấy 2 dòng với trạng thái báo giá và trạng thái yêu cầu.

#### FR-BID-08 · Bảo đảm tính kín của báo giá · Must

**Mô tả & quyền.** Yêu cầu hệ thống: nội dung báo giá, danh tính hộ báo giá, kênh bàn bạc chỉ tới đúng người theo BRULE-46. BR-39, BR-45, BRULE-48, BRULE-52, NFR-08.

| Dữ liệu kín | Người được nhận | BB | Căn cứ |
|---|---|:-:|---|
| Nội dung và phiên bản báo giá, ảnh mẫu | Artisan chủ; Buyer chủ; Admin sau khi yêu cầu đóng | ✔ | BRULE-46 |
| Danh tính các hộ đã báo giá | Buyer chủ; Admin sau khi đóng; mỗi Artisan chỉ biết của mình | ✔ | BRULE-48 |
| Kết quả chốt, phần việc | Buyer chủ; Artisan chỉ kết quả của mình; Admin | ✔ | BRULE-46 |

**Xử lý.** (1) Dữ liệu kín không xuất hiện trong: trang sàn, trang công khai, kết quả tìm kiếm, nội dung thông báo gửi cho người khác, bất kỳ bộ đệm dùng chung nào. (2) Một Artisan không bao giờ nhận được báo giá, danh tính, kênh, phần việc của Artisan khác, **kể cả sau khi yêu cầu đóng**. (3) Truy cập báo giá của người khác trả "không tìm thấy". (4) Phản hồi cho các lớp người xem khác nhau của cùng một trang không được dùng chung bộ đệm.

**Kết quả / lỗi.** ERR-BID-10.

**AC.** (1) **G** Artisan C và A cùng báo giá một yêu cầu **W** C mở sàn, trang yêu cầu, "Báo giá của tôi", và gọi trực tiếp địa chỉ báo giá của A **T** không nhận được bất kỳ dữ liệu nào của A. (2) **G** yêu cầu đã chốt **W** Buyer khác (đã đăng nhập) hoặc Artisan không được chọn xem trang yêu cầu **T** chỉ thấy "Đã chia cho n hộ", không có tên hộ nào; Guest chỉ thấy phần rút gọn. (3) **G** bộ kiểm thử phân quyền theo mục 6.2 **W** chạy **T** 0 lần lộ dữ liệu kín.

#### FR-BID-09 · Gửi tin nhắn bàn bạc · Must

**Mô tả & quyền.** Buyer chủ và Artisan chủ trao đổi trong kênh riêng của một báo giá. BR-45, BRULE-26.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Nội dung | – | ✔ nếu không có ảnh | ≤ 2.000 ký tự |
| Ảnh | – | ✔ nếu không có chữ | 0–3 ảnh (ảnh kín) |

**Xử lý.** (1) Kênh **mở** khi báo giá Submitted, hoặc Accepted và phần việc chưa Delivered. Kênh **chỉ đọc** khi báo giá Withdrawn / Rejected / Void, khi phần việc Delivered, hoặc khi yêu cầu Cancelled / Expired. (2) Chỉ hai bên của kênh gửi được. (3) Tin được lưu kèm người gửi, thời điểm; không sửa, không xóa. (4) Phát NTF-05 cho bên còn lại. (5) Không realtime: tin mới hiện khi tải lại hoặc mở kênh. (6) Tối đa 30 tin mỗi tài khoản trong 10 phút.

**Kết quả / lỗi.** ERR-BID-10, ERR-BID-11, ERR-BID-12, ERR-SYS-02.

**AC.** (1) **G** báo giá Submitted **W** Buyer gửi 1 tin **T** Artisan thấy tin khi mở kênh và nhận 1 NTF-05; tin hiển thị theo thứ tự thời gian kèm người gửi, thời điểm. (2) **G** báo giá Rejected, Withdrawn hoặc Void **W** một bên gửi tin **T** ERR-BID-11. (3) **G** tin 2.001 ký tự hoặc 4 ảnh **W** gửi **T** ERR-BID-12.

#### FR-BID-10 · Xem kênh bàn bạc · Must

**Mô tả & quyền.** Hai bên của kênh xem toàn bộ tin nhắn. BR-45.

| Dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Mỗi tin | Người gửi (tên hiển thị + vai trò), nội dung, ảnh (thumbnail, bấm xem large), thời điểm | ✔ | Cũ trước, mới sau; tải thêm tin cũ theo lô 50 |
| Trạng thái kênh | Mở / Chỉ đọc + lý do chỉ đọc | ✔ | – |

**Xử lý.** (1) *(Bỏ ở v1.2: không theo dõi trạng thái đã đọc của tin nhắn.)* (2) Buyer chủ thấy mọi kênh của yêu cầu mình; Artisan chỉ thấy kênh của báo giá mình. (3) Admin: chỉ đọc, chỉ sau khi yêu cầu đóng, có audit log (FR-RFQ-24).

**Kết quả / lỗi.** ERR-BID-10.

**AC.** **G** Artisan C cũng báo giá cho yêu cầu đó **W** C mở sàn và trang báo giá của mình **T** không thấy kênh của Artisan khác.

#### FR-BID-11 · Số tin chưa đọc theo kênh · Đã hủy (v1.2, trước: Should)

> **Đã hủy ở v1.2.** Lý do: bỏ theo dõi trạng thái đã đọc của tin nhắn; thông báo trong ứng dụng đã đủ. Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Buyer, Artisan thấy số tin chưa đọc của từng kênh. BR-46.

| Dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Số tin chưa đọc | Số tin của bên kia chưa được mình mở | ✔ | Hiển thị ở SCR-34 (từng dòng báo giá), SCR-27, SCR-32; 0 thì ẩn |

**Xử lý.** Con số về 0 sau khi mở kênh (FR-BID-10).

**Kết quả / lỗi.** –

**AC.** **G** có 2 tin mới chưa mở **W** người nhận mở danh sách báo giá **T** kênh đó hiện số 2; sau khi mở kênh, số về 0.

#### FR-BID-12 · Tự rút báo giá khi Artisan bị khóa · Should

> **v1.2:** hạ từ Must xuống Should. Lý do: đi cùng FR-ADM-09.

**Mô tả & quyền.** Hệ thống rút mọi báo giá Submitted của hộ bị khóa. BRULE-07, AS-17.

| Dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Báo giá bị tác động | Mọi báo giá Submitted của hộ | ✔ | Báo giá Accepted và phần việc không bị đụng tới |

**Xử lý.** Thực hiện trong cùng thao tác nguyên tử với FR-ADM-09. Với mỗi báo giá: → Withdrawn; số báo giá công khai −1; kênh chỉ đọc; lịch sử ghi tác nhân "Hệ thống", lý do "Tài khoản hộ bị khóa"; phát NTF-04 cho Buyer chủ. Tuân theo FR-RFQ-14: nếu đồng thời với thao tác chốt, đúng một bên thắng (chốt thắng thì báo giá đã Accepted và giữ nguyên; khóa thắng thì chốt nhận ERR-RFQ-12).

**Kết quả / lỗi.** –

**AC.** **G** Artisan có 2 báo giá Submitted và 1 phần việc In Production **W** Admin khóa **T** 2 báo giá Withdrawn, 2 Buyer nhận NTF-04; phần việc giữ nguyên In Production.

#### FR-BID-13 · Mở thông tin liên hệ của Buyer cho hộ được chọn · Must

**Mô tả & quyền.** Sau khi chốt, Artisan có báo giá Accepted thấy email, số điện thoại của Buyer chủ. BRULE-49, BRULE-46.

| Dữ liệu | Người được nhận | BB | Điều kiện |
|---|---|:-:|---|
| Email, số điện thoại của Buyer | Artisan có báo giá Accepted của yêu cầu đó | ✔ | Từ khi yêu cầu Accepted |
| Như trên | Admin | ✔ | Sau khi yêu cầu đóng (FR-RFQ-24) |

**Xử lý.** Trước khi chốt, hoặc với hộ không được chọn, phản hồi không chứa 2 trường này. Hiển thị trên SCR-31.

**Kết quả / lỗi.** –

**AC.** **G** yêu cầu đã chốt chọn A, không chọn C **W** A và C mở trang báo giá / phần việc của mình **T** A thấy email và điện thoại của Buyer; phản hồi cho C không chứa 2 trường đó.

---

### 4.12. NTF – Thông báo (Thắng)

#### FR-NTF-01 · Tạo thông báo theo sự kiện · Must

**Mô tả & quyền.** Hệ thống tạo thông báo trong ứng dụng cho các sự kiện ở mục 8 (chi tiết hóa BRULE-56). BR-61.

| Trường của thông báo | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Người nhận | Một tài khoản | ✔ | Đúng người theo mục 8 |
| Loại | NTF-01 … NTF-18 | ✔ | – |
| Nội dung tóm tắt | – | ✔ | ≤ 200 ký tự, tiếng Việt |
| Đối tượng liên quan | Để điều hướng (FR-NTF-03) | ✔ | – |
| Thời điểm, trạng thái đã đọc | – | ✔ | Mặc định chưa đọc |

**Xử lý.** (1) Thông báo được tạo khi và chỉ khi sự kiện nghiệp vụ thành công. (2) Mỗi sự kiện tạo đúng 1 thông báo cho mỗi người nhận; một thao tác kích hoạt nhiều sự kiện cho cùng người nhận thì gộp thành 1 (AS-SRS-10). (3) Người thực hiện thao tác không nhận thông báo về chính thao tác đó. (4) Nội dung chỉ chứa dữ liệu người nhận được quyền xem; **không chứa giá** và không chứa tên hộ khác với người nhận là Artisan (BRULE-52). (5) Người nhận thấy thông báo trong ≤ 60 giây (AS-20). (6) Tài khoản bị khóa vẫn được tạo thông báo, xem được sau khi mở khóa.

**Kết quả / lỗi.** –

**AC.** (1) **G** từng sự kiện ở mục 8 xảy ra **W** người nhận tải lại hoặc chuyển trang **T** thấy thông báo tương ứng trong ≤ 60 giây, số chưa đọc tăng đúng 1. (2) **G** người không liên quan tới sự kiện **W** kiểm tra **T** không nhận thông báo. (3) **G** thông báo NTF-02 **W** kiểm tra nội dung **T** không có đơn giá.

#### FR-NTF-02 · Danh sách thông báo và bộ đếm chưa đọc · Must

**Mô tả & quyền.** Buyer, Artisan (mọi trạng thái hồ sơ), Admin xem thông báo của **chính mình**. BR-61.

| Dữ liệu | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Bộ đếm chưa đọc | Trên thanh điều hướng ở mọi trang | ✔ | Hiện "99+" khi > 99; làm mới khi chuyển trang và ít nhất mỗi 60 giây |
| Danh sách | Nội dung tóm tắt, thời điểm, trạng thái đã đọc | ✔ | Mới nhất trước; phân trang 20 |
| Lọc | Tất cả / Chưa đọc | – | – |

**Xử lý.** Người dùng chỉ thấy thông báo của mình.

**Kết quả / lỗi.** –

**AC.** **G** Artisan có 3 thông báo chưa đọc **W** mở bất kỳ trang nào **T** biểu tượng thông báo hiện số 3.

#### FR-NTF-03 · Mở trang liên quan từ thông báo · Must

**Mô tả & quyền.** Bấm thông báo dẫn tới đúng trang. BR-61.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Thông báo | – | ✔ | Của chính người dùng |

**Xử lý.** (1) Bấm vào thông báo: đánh dấu đã đọc và mở màn hình đích theo cột "Màn hình đích" ở mục 8. (2) Nếu đối tượng không còn truy cập được, hiện ERR-NTF-02 và vẫn đánh dấu đã đọc.

**Kết quả / lỗi.** ERR-NTF-01, ERR-NTF-02.

**AC.** **G** thông báo NTF-06 "Báo giá được chọn" **W** Artisan bấm **T** mở đúng trang phần việc (SCR-31).

#### FR-NTF-04 · Đánh dấu đã đọc · Should

**Mô tả & quyền.** Người dùng đánh dấu đã đọc từng thông báo hoặc tất cả thông báo **của mình**. BR-62.

| Trường | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Phạm vi | – | ✔ | Một thông báo / Tất cả |

**Xử lý.** "Tất cả" áp dụng cho mọi thông báo chưa đọc tại thời điểm bấm. Không có thao tác đánh dấu chưa đọc hay xóa thông báo.

**Kết quả / lỗi.** ERR-NTF-01.

**AC.** **G** có 5 thông báo chưa đọc **W** bấm "Đánh dấu tất cả đã đọc" **T** số chưa đọc về 0.

#### FR-NTF-05 · Gửi email cho sự kiện quan trọng · Đã hủy (v1.2, trước: Could)

> **Đã hủy ở v1.2.** Lý do: cần máy chủ gửi email; thông báo trong ứng dụng đã đủ. Nội dung bên dưới chỉ giữ để tra cứu, **không triển khai**.

**Mô tả & quyền.** Hệ thống gửi email song song với thông báo trong ứng dụng. BR-63.

| Tham số | Ý nghĩa | BB | Ràng buộc |
|---|---|:-:|---|
| Bật / tắt tính năng | Cấu hình hệ thống | ✔ | Mặc định tắt |
| Sự kiện gửi email | – | ✔ | NTF-06 (báo giá được chọn), NTF-16 (hồ sơ được duyệt) |

**Xử lý.** Gửi tới email đăng ký trong ≤ 5 phút; tiếng Việt; không chứa giá. Gửi email thất bại không ảnh hưởng tới nghiệp vụ và thông báo trong ứng dụng.

**Kết quả / lỗi.** –

**AC.** **G** tính năng email bật **W** hồ sơ Artisan được duyệt **T** email tới địa chỉ đăng ký trong ≤ 5 phút.

---

## 5. State machine chi tiết

Quy tắc chung: (1) chuyển trạng thái không có trong bảng thì bị từ chối (BRULE-36); (2) cột "Đồng thời / khóa" bổ sung cho FR-RFQ-14; (3) mọi dòng chuyển của yêu cầu, báo giá, phần việc đều ghi lịch sử (FR-RFQ-21); (4) mã `ST-xx` là ID của BRD §9.5, SRS giữ nguyên và bổ sung FR, mã lỗi.

### 5.1. Yêu cầu báo giá (Quote Request)

```mermaid
stateDiagram-v2
    state "Draft" as Draft
    state "Sent" as Sent
    state "Bidding" as Bidding
    state "Accepted" as Accepted
    state "In Production" as InProduction
    state "Delivered" as Delivered
    state "Cancelled" as Cancelled
    state "Expired" as Expired

    [*] --> Draft: ST-01 tạo nháp
    Draft --> [*]: xóa nháp
    Draft --> Sent: ST-02 đăng
    Sent --> Bidding: ST-03 báo giá đầu tiên
    Sent --> Cancelled: ST-04 Buyer hủy, ST-06 Admin hủy
    Bidding --> Cancelled: ST-05 Buyer hủy, ST-06 Admin hủy
    Sent --> Expired: ST-07 hết hạn, không có báo giá
    Bidding --> Expired: ST-07, ST-08 quá 7 ngày chưa chốt
    Bidding --> Accepted: ST-09 Buyer chốt
    Accepted --> InProduction: ST-10 phần việc đầu tiên bắt đầu
    InProduction --> Delivered: ST-11 mọi phần việc đã nhận
    Delivered --> [*]
    Cancelled --> [*]
    Expired --> [*]
```

| ID | From | To | Actor | Guard (lỗi khi không đạt) | Side-effect | Đồng thời / khóa | FR |
|---|---|---|---|---|---|---|---|
| ST-01 | – | Draft | Buyer | Tiêu đề hợp lệ (ERR-RFQ-01) | Nháp chỉ chủ thấy | Chỉ chủ sửa / xóa | FR-RFQ-01, 02 |
| ST-02 | Draft | Sent | Buyer chủ | BRULE-19 (ERR-RFQ-01, 02, 03) | Hiện trên sàn; NTF-01 tới hộ phù hợp | Bấm lặp: 1 lần chuyển. Từ đây không xóa (ERR-RFQ-25) | FR-RFQ-04, 05 |
| ST-03 | Sent | Bidding | Hệ thống (do ST-12 đầu tiên) | Chưa quá hạn nhận báo giá | Khóa nội dung yêu cầu | Hai báo giá đầu tiên cùng lúc: cả hai được nhận, chuyển 1 lần. Xung đột với sửa yêu cầu: 1 bên thắng (ERR-RFQ-13 / ERR-RFQ-05) | FR-BID-01, FR-RFQ-08 |
| ST-04 | Sent | Cancelled | Buyer chủ | – | Gỡ khỏi "Đang nhận báo giá" | Trạng thái kết thúc | FR-RFQ-09 |
| ST-05 | Bidding | Cancelled | Buyer chủ | Chưa chốt (ERR-RFQ-07) | ST-18 cho báo giá Submitted; kênh chỉ đọc; NTF-08 | Nguyên tử với ST-18. Xung đột với ST-12 / 13 / 14 / 15: 1 bên thắng | FR-RFQ-09 |
| ST-06 | Sent, Bidding | Cancelled | Admin | Lý do ≥ 10 ký tự (ERR-RFQ-14); chưa chốt (ERR-RFQ-07) | Như ST-05; ẩn khỏi sàn; audit log; NTF-09 | Như ST-05 | FR-RFQ-10 |
| ST-07 | Sent, Bidding | Expired | Hệ thống | Qua hạn nhận báo giá và số báo giá Submitted = 0 | NTF-10 cho Buyer | Kiểm tra lại điều kiện tại thời điểm chuyển | FR-RFQ-11 |
| ST-08 | Bidding | Expired | Hệ thống | Qua hạn nhận báo giá 7 ngày, chưa chốt | ST-18; kênh chỉ đọc; NTF-10 | Xung đột với ST-09: 1 bên thắng | FR-RFQ-11 |
| ST-09 | Bidding | Accepted | Buyer chủ | BRULE-27, BRULE-34 (ERR-RFQ-10, 11, 12, 16) | ST-16, ST-17, ST-19; cố định số báo giá; mở liên hệ Buyer; NTF-06, NTF-07 | **Nguyên tử, tất cả hoặc không.** Xung đột với ST-05, 06, 08, 12, 13, 14, 15, ST-09 khác, FR-BID-12: 1 bên thắng | FR-RFQ-13, 14 |
| ST-10 | Accepted | In Production | Hệ thống (do ST-20 đầu tiên) | ≥ 1 phần việc In Production | NTF-14 (gộp với NTF-11) | Chuyển đúng 1 lần | FR-RFQ-20 |
| ST-11 | In Production | Delivered | Hệ thống (do ST-22 cuối cùng) | 100% phần việc Delivered | NTF-15 | Trạng thái kết thúc; toàn bộ chỉ đọc | FR-RFQ-20 |

**Bảng khóa theo trạng thái yêu cầu** (chi tiết hóa BRD §9.5(e); "–" = không áp dụng)

| Trạng thái yêu cầu | Sửa nội dung | Xóa | Hủy | Báo giá mới / gửi lại | Sửa, rút báo giá | Chốt | Gửi tin nhắn | Thao tác phần việc |
|---|---|---|---|---|---|---|---|---|
| Draft | Chủ | Chủ | – | Không | – | – | – | – |
| Sent | Chủ | Không | Chủ, Admin | Có | – | – | – | – |
| Bidding, trước hạn | **Khóa** | Không | Chủ, Admin | Có | Có | Chủ | Có | – |
| Bidding, sau hạn | Khóa | Không | Chủ, Admin | **Không** | Có | Chủ | Có | – |
| Accepted | Khóa | Không | **Không** | Không | **Khóa** | Không | Chỉ với hộ được chọn | Bắt đầu sản xuất |
| In Production | Khóa | Không | Không | Không | Khóa | Không | Chỉ với hộ được chọn, tới khi phần việc đó Delivered | Tiến độ, gắn lô, bàn giao, xác nhận |
| Delivered, Cancelled, Expired | Chỉ đọc | Không | Không | Không | Chỉ đọc | Không | Chỉ đọc | Chỉ đọc |

### 5.2. Báo giá (Bid) và phiên bản

```mermaid
stateDiagram-v2
    state "Submitted" as Submitted
    state "Withdrawn" as Withdrawn
    state "Accepted" as BidAccepted
    state "Rejected" as Rejected
    state "Void" as Void

    [*] --> Submitted: ST-12 gửi, phiên bản 1
    Submitted --> Submitted: ST-13 sửa, phiên bản +1
    Submitted --> Withdrawn: ST-14 rút
    Withdrawn --> Submitted: ST-15 gửi lại, phiên bản +1
    Submitted --> BidAccepted: ST-16 được chọn
    Submitted --> Rejected: ST-17 không được chọn
    Submitted --> Void: ST-18 yêu cầu hủy hoặc hết hạn
    BidAccepted --> [*]
    Rejected --> [*]
    Void --> [*]
    Withdrawn --> [*]
```

| ID | From | To | Actor | Guard (lỗi khi không đạt) | Side-effect | Đồng thời / khóa | FR |
|---|---|---|---|---|---|---|---|
| ST-12 | – | Submitted | Artisan Đã duyệt | Yêu cầu Sent / Bidding (ERR-BID-07, 08); chưa quá hạn (ERR-BID-06); chưa có báo giá (ERR-BID-05); BRULE-21 (ERR-BID-02, 03, 04) | Phiên bản 1; số báo giá +1; mở kênh; NTF-02; có thể kích hoạt ST-03 | Bấm lặp: 1 báo giá | FR-BID-01 |
| ST-13 | Submitted | Submitted | Artisan chủ | Yêu cầu Bidding (ERR-BID-07, 08); BRULE-21; có thay đổi (ERR-BID-14) | Phiên bản +1; NTF-03 | Phiên bản cũ bất biến. Xung đột với ST-09: 1 bên thắng | FR-BID-02 |
| ST-14 | Submitted | Withdrawn | Artisan chủ | Yêu cầu Bidding (ERR-BID-07, 08) | Số báo giá −1; kênh chỉ đọc; NTF-04 | Xung đột với ST-09: 1 bên thắng | FR-BID-03 |
| ST-14 (biến thể) | Submitted | Withdrawn | Hệ thống (khi khóa Artisan) | Tài khoản hộ vừa bị khóa | Như ST-14; lý do "Tài khoản hộ bị khóa" | Nguyên tử với FR-ADM-09 | FR-BID-12 |
| ST-15 | Withdrawn | Submitted | Artisan chủ | Yêu cầu Bidding và chưa quá hạn (ERR-BID-06, 07, 08) | Phiên bản +1; số báo giá +1; mở lại kênh; NTF-03 | Như ST-12 | FR-BID-04 |
| ST-16 | Submitted | Accepted | Hệ thống (trong ST-09) | Được chọn, đúng phiên bản | NTF-06; ST-19 | **Khóa vĩnh viễn**: không sửa, không rút | FR-RFQ-13 |
| ST-17 | Submitted | Rejected | Hệ thống (trong ST-09) | Không được chọn | NTF-07; kênh chỉ đọc | Khóa vĩnh viễn | FR-RFQ-13 |
| ST-18 | Submitted | Void | Hệ thống (trong ST-05, 06, 08) | Yêu cầu bị hủy / hết hạn | NTF-08 / 09 / 10; kênh chỉ đọc | Khóa vĩnh viễn | FR-RFQ-09, 10, 11 |

**Quy tắc phiên bản**

| # | Quy tắc |
|---|---|
| V1 | Số phiên bản là số nguyên tăng dần từ 1, liên tục, riêng cho từng báo giá |
| V2 | Một phiên bản gồm: đơn giá, số lượng nhận, ngày hoàn thành, ghi chú, ảnh mẫu, thời điểm tạo. Sau khi tạo, không trường nào thay đổi được |
| V3 | Phiên bản hiệu lực = phiên bản có số lớn nhất. Rút báo giá không tạo phiên bản mới |
| V4 | Thao tác chốt mang theo số phiên bản Buyer đã thấy; chỉ thành công khi bằng phiên bản hiệu lực tại thời điểm xử lý (BRULE-34) |
| V5 | Phần việc ghi lại số phiên bản được chốt; số lượng, đơn giá, ngày hoàn thành của phần việc lấy đúng từ phiên bản đó |

### 5.3. Phần việc (Allotment) của từng hộ sau khi chốt

```mermaid
stateDiagram-v2
    state "Awarded" as Awarded
    state "In Production" as AllotProd
    state "Handed Over" as HandedOver
    state "Delivered" as AllotDelivered

    [*] --> Awarded: ST-19 sinh ra khi chốt
    Awarded --> AllotProd: ST-20 bắt đầu sản xuất
    AllotProd --> HandedOver: ST-21 báo bàn giao
    HandedOver --> AllotDelivered: ST-22 Buyer xác nhận
    AllotDelivered --> [*]
```

| ID | From | To | Actor | Guard (lỗi khi không đạt) | Side-effect | Đồng thời / khóa | FR |
|---|---|---|---|---|---|---|---|
| ST-19 | – | Awarded | Hệ thống (trong ST-09) | Mỗi báo giá Accepted đúng 1 phần việc | Ghi số lượng, đơn giá, ngày hoàn thành, số phiên bản | Ba giá trị này bất biến | FR-RFQ-13 |
| ST-20 | Awarded | In Production | Artisan được chọn | Phần việc của chính hộ (ERR-RFQ-17) | NTF-11; có thể kích hoạt ST-10 | Bấm lặp: 1 lần chuyển | FR-RFQ-15 |
| – | In Production | In Production | Artisan được chọn | Tiến độ 0–100 (ERR-RFQ-20); lô của chính hộ (ERR-RFQ-19) | Thêm bản ghi tiến độ; gắn / gỡ lô | Không đổi trạng thái | FR-RFQ-16, 17 |
| ST-21 | In Production | Handed Over | Artisan được chọn | Đã gắn ≥ 1 lô (ERR-RFQ-18) | Tiến độ = 100%; NTF-12 | Từ đây không sửa tiến độ, không gắn / gỡ lô (ERR-RFQ-21) | FR-RFQ-18 |
| ST-22 | Handed Over | Delivered | Buyer chủ | Phần việc đang Handed Over (ERR-RFQ-22) | NTF-13; kênh chỉ đọc; có thể kích hoạt ST-11 | Bấm lặp: ghi nhận 1 lần. Phần việc chỉ đọc | FR-RFQ-19 |

Không có dòng chuyển lùi, hủy hay phân bổ lại phần việc trong bản 1.0 (BRULE-32, X8). Khóa tài khoản hộ không đổi trạng thái phần việc (AS-17).

### 5.4. Lô sản xuất (Batch)

```mermaid
stateDiagram-v2
    state "Đang sản xuất" as DangSX
    state "Hoàn thành" as HoanThanh

    [*] --> DangSX: L1 tạo lô, sinh QR
    DangSX --> DangSX: L2 thêm, sửa, xóa mốc, sửa thông tin lô
    DangSX --> HoanThanh: L3 đánh dấu hoàn thành
    DangSX --> [*]: L5 xóa lô
```

Nhãn `L1 … L5` là nhãn cục bộ của bảng, không phải ID truy vết.

| Nhãn | From | To | Actor | Guard (lỗi khi không đạt) | Side-effect | Đồng thời / khóa | FR |
|---|---|---|---|---|---|---|---|
| L1 | – | Đang sản xuất | Artisan chủ sản phẩm | Sản phẩm của hộ, Công khai / Ẩn (ERR-BATCH-11); số lượng ≥ 1 (ERR-BATCH-01); ngày hợp lệ (ERR-BATCH-02) | Cấp mã lô, URL, QR | Mã lô không trùng khi tạo đồng thời | FR-BATCH-01, FR-QR-01 |
| L2 | Đang sản xuất | Đang sản xuất | Artisan chủ lô | BRULE-15 (ERR-BATCH-03, 04, 05) | Dòng thời gian trên trang QR cập nhật ≤ 1 phút | Mã lô, sản phẩm, URL, QR bất biến | FR-BATCH-03, 04, 05 |
| L3 | Đang sản xuất | Hoàn thành | Artisan chủ lô | Có ≥ 1 mốc (ERR-BATCH-07) | Ghi ngày hoàn thành; nhãn "Hoàn thành" trên trang QR | Xung đột với L2: 1 bên thắng. Từ đây khóa mốc và thông tin lô (ERR-BATCH-06) | FR-BATCH-07 |
| L4 *(Đã hủy v1.2)* | Hoàn thành | Hoàn thành | Artisan chủ lô | Nội dung hợp lệ (ERR-BATCH-12) | Ghi chú hiện trên trang QR kèm thời điểm | Ghi chú chỉ thêm, không sửa / xóa | FR-BATCH-08 |
| L5 | Đang sản xuất | (xóa) | Artisan chủ lô | Chưa có mốc **và** chưa gắn phần việc (ERR-BATCH-08) | URL của lô trả ERR-QR-01 | Xung đột với L2 hoặc gắn lô (FR-RFQ-17): 1 bên thắng | FR-BATCH-03 |

Trạng thái lô độc lập với trạng thái sản phẩm và trạng thái tài khoản hộ: sản phẩm Ẩn hoặc hộ bị khóa không đổi trạng thái lô; trang QR vẫn mở được (BRULE-18, BRULE-07). Lô không quay từ Hoàn thành về Đang sản xuất.

### 5.5. Tài khoản Artisan

Tài khoản Artisan có hai thuộc tính trạng thái độc lập: **trạng thái hồ sơ** (Chờ duyệt / Đã duyệt / Từ chối) và **trạng thái tài khoản** (Hoạt động / Bị khóa). Sơ đồ gộp hai thuộc tính; "Bị khóa" ghi nhớ trạng thái hồ sơ trước đó.

```mermaid
stateDiagram-v2
    state "Chờ duyệt" as ChoDuyet
    state "Đã duyệt" as DaDuyet
    state "Từ chối" as TuChoi
    state "Bị khóa" as BiKhoa

    [*] --> ChoDuyet: A1 tự đăng ký
    [*] --> DaDuyet: A2 Admin tạo trực tiếp
    ChoDuyet --> DaDuyet: A3 Admin duyệt
    ChoDuyet --> TuChoi: A4 Admin từ chối kèm lý do
    TuChoi --> ChoDuyet: A5 nộp lại
    ChoDuyet --> BiKhoa: A6 Admin khóa
    DaDuyet --> BiKhoa: A6 Admin khóa
    TuChoi --> BiKhoa: A6 Admin khóa
    BiKhoa --> ChoDuyet: A7 mở khóa
    BiKhoa --> DaDuyet: A7 mở khóa
    BiKhoa --> TuChoi: A7 mở khóa
```

Nhãn `A1 … A7` là nhãn cục bộ.

| Nhãn | From | To | Actor | Guard (lỗi khi không đạt) | Side-effect | Đồng thời / khóa | FR |
|---|---|---|---|---|---|---|---|
| A1 | – | Chờ duyệt | Guest | Hồ sơ hợp lệ; email, CCCD chưa dùng; CCCD không trùng Admin (ERR-AUTH-04, ERR-ADM-01 … 05) | Vào hàng chờ; NTF-18 | Cùng email / CCCD đồng thời: 1 thành công | FR-ADM-01 |
| A2 | – | Đã duyệt | Admin | Như A1 | Cờ "phải đổi mật khẩu"; tạo showroom Nháp; audit log | Như A1 | FR-ADM-11 |
| A3 | Chờ duyệt | Đã duyệt | Admin | Hồ sơ đang Chờ duyệt (ERR-ADM-07); tài khoản không bị khóa (ERR-ADM-12) | Mở quyền nghiệp vụ; tạo showroom Nháp; audit log; NTF-16 | Hai Admin cùng xử lý: 1 quyết định có hiệu lực | FR-ADM-05 |
| A4 | Chờ duyệt | Từ chối | Admin | Như A3; lý do ≥ 10 ký tự (ERR-ADM-06) | Lưu lý do; giải phóng CCCD; audit log; NTF-17 | Như A3 | FR-ADM-06 |
| A5 | Từ chối | Chờ duyệt | Artisan chủ hồ sơ | Hồ sơ đang Từ chối (ERR-ADM-08); kiểm tra lại như A1 | Lần nộp +1; giữ lịch sử; NTF-18 | CCCD được kiểm tra lại tại thời điểm nộp | FR-ADM-07 |
| A6 | Chờ duyệt, Đã duyệt, Từ chối | Bị khóa | Admin | Tài khoản đang Hoạt động (ERR-ADM-09); lý do ≥ 10 ký tự (ERR-ADM-06) | Hủy phiên; ẩn showroom, sản phẩm, pin; báo giá Submitted → Withdrawn; trang QR gắn nhãn; audit log | Nguyên tử. Xung đột với ST-09: xem FR-BID-12 | FR-ADM-09, FR-BID-12 |
| A7 | Bị khóa | Trạng thái hồ sơ trước khi khóa | Admin | Tài khoản đang Bị khóa (ERR-ADM-09) | Đăng nhập lại được; showroom, sản phẩm, pin hiện lại; báo giá đã rút không khôi phục; audit log | – | FR-ADM-10 |

Không có dòng chuyển Đã duyệt → Từ chối / Chờ duyệt. Muốn ngừng một hộ đã duyệt thì dùng A6. Khi tài khoản Bị khóa, hồ sơ không được duyệt / từ chối / nộp lại.

### 5.6. Các cặp thao tác xung đột phải kiểm thử

Với mỗi cặp: đúng một thao tác thành công, dữ liệu nhất quán sau ≥ 20 lần lặp (NFR-10.1). Cặp 1–6 là các cặp của BRULE-35; cặp 7–12 do SRS bổ sung.

| # | Thao tác X | Thao tác Y | Kết quả khi X thắng | Kết quả khi Y thắng |
|---|---|---|---|---|
| 1 | Chốt (ST-09) | Sửa giá (ST-13) | Y nhận ERR-BID-07; phần việc mang giá phiên bản Buyer đã thấy | X nhận ERR-RFQ-11 kèm phiên bản mới |
| 2 | Chốt | Rút (ST-14) | Y nhận ERR-BID-07 | X nhận ERR-RFQ-12 |
| 3 | Chốt | Gửi báo giá mới / gửi lại (ST-12, ST-15) | Y nhận ERR-BID-07 | X thành công nếu vẫn đạt điều kiện; báo giá mới thành Rejected |
| 4 | Chốt | Hủy (ST-05, ST-06) | Y nhận ERR-RFQ-07 | X nhận ERR-RFQ-09 |
| 5 | Chốt | Hết hạn (ST-08) | Y không thực hiện | X nhận ERR-RFQ-08 |
| 6 | Chốt | Chốt (2 lần bấm, 2 thiết bị) | Y nhận ERR-RFQ-07; chỉ 1 bộ phần việc | Đối xứng |
| 7 | Chốt | Khóa tài khoản hộ có báo giá được chọn (FR-BID-12) | Báo giá đã Accepted, giữ nguyên | X nhận ERR-RFQ-12 |
| 8 | Sửa yêu cầu (FR-RFQ-08) | Báo giá đầu tiên (ST-12 + ST-03) | Báo giá được nhận trên nội dung mới | X nhận ERR-RFQ-05 |
| 9 | Báo giá đầu tiên của hộ A | Báo giá đầu tiên của hộ B | Cả hai được nhận; ST-03 xảy ra 1 lần; số báo giá = 2 | Đối xứng |
| 10 | Bắt đầu sản xuất của hộ A (ST-20) | Bắt đầu sản xuất của hộ B | Cả hai thành công; ST-10 xảy ra 1 lần | Đối xứng |
| 11 | Buyer xác nhận phần việc cuối (ST-22) | Bấm lặp cùng thao tác | Lần lặp nhận ERR-RFQ-17; ST-11 xảy ra 1 lần | Đối xứng |
| 12 | Hoàn thành lô (L3) | Thêm / sửa mốc (L2) | Y nhận ERR-BATCH-06 | X thành công sau đó, hoặc nhận ERR-BATCH-07 nếu mốc cuối vừa bị xóa |

---

## 6. Phân quyền chi tiết

### 6.1. Ma trận vai trò × hành động × điều kiện

Lớp người dùng: **G** Guest · **B** Buyer · **Ap** Artisan Chờ duyệt / Từ chối · **A** Artisan Đã duyệt · **AD** Admin. Tài khoản Bị khóa không đăng nhập được nên tương đương Guest. Ký hiệu: ✔ được phép · ◐ có điều kiện (xem cột Điều kiện) · ✖ từ chối. Cột F dẫn tới BRD §5.3.

| # | Hành động | G | B | Ap | A | AD | Điều kiện sở hữu / trạng thái | FR | F |
|---|---|:-:|:-:|:-:|:-:|:-:|---|---|---|
| P01 | Xem trang chủ, danh bạ hộ, showroom, sản phẩm, trang QR | ✔ | ✔ | ✔ | ✔ | ✔ | Chỉ nội dung thỏa AS-SRS-19 / FR-SHOW-08 | FR-SHOW-08, 09, 11; FR-PROD-06, 07; FR-QR-03 | F01 |
| P02 | Xem bản đồ | ✔ | ✔ | ✔ | ✔ | ✔ | – | FR-MAP-01 … 05 | F02 |
| P03 | Xem tin công khai | ✔ | ✔ | ✔ | ✔ | ✔ | Tin Đã đăng | FR-NEWS-04, 05 | F03 |
| P04 | *(Đã hủy v1.2)* Xem tin "Chỉ Artisan" | ✖ | ✖ | ✖ | ✔ | ✔ | – | FR-NEWS-07 | F04 |
| P05 | Xem sàn (danh sách rút gọn) | ✔ | ✔ | ✔ | ✔ | ✔ | Không gồm Draft, yêu cầu bị Admin hủy | FR-RFQ-06 | F05 |
| P06 | Xem mô tả, hạn giao của yêu cầu | ✖ | ✔ | ✔ | ✔ | ✔ | Phải đăng nhập (BRULE-57) | FR-RFQ-07 | F05 |
| P07 | Xem tên Buyer, tệp đính kèm, ngân sách | ✖ | ◐ | ✖ | ✔ | ✔ | B: chỉ yêu cầu của mình | FR-RFQ-07, FR-MEDIA-08 | F06 |
| P08 | Đăng ký tài khoản | ✔ | – | – | – | – | Không cần đăng nhập. Không đường đăng ký nào tạo được tài khoản Admin; Admin chỉ do seed tạo (sửa ở v1.3) | FR-AUTH-01, FR-ADM-01, FR-AUTH-10 | F07 |
| P09 | Đăng nhập, đăng xuất, sửa hồ sơ cá nhân, đổi mật khẩu | – | ✔ | ✔ | ✔ | ✔ | Của chính mình | FR-AUTH-02 … 08 | – |
| P10 | Xem trạng thái hồ sơ, nộp lại hồ sơ | ✖ | ✖ | ◐ | ◐ | ✖ | Hồ sơ của chính mình; nộp lại chỉ khi Từ chối. A: chỉ xem hồ sơ của mình qua API, trang SCR-19 chuyển tới SCR-20 (sửa ở v1.3) | FR-ADM-02, 07 | F08 |
| P11 | Xem hàng chờ, chi tiết hồ sơ (có CCCD đầy đủ) | ✖ | ✖ | ✖ | ✖ | ✔ | – | FR-ADM-03, 04 | F09 |
| P12 | Duyệt / từ chối hồ sơ | ✖ | ✖ | ✖ | ✖ | ◐ | Hồ sơ Chờ duyệt; từ chối cần lý do | FR-ADM-05, 06 | F09 |
| P13 | Khóa / mở khóa tài khoản | ✖ | ✖ | ✖ | ✖ | ◐ | Đích là Buyer / Artisan; khóa cần lý do | FR-ADM-08 … 10 | F10 |
| P14 | Tạo tài khoản Artisan trực tiếp | ✖ | ✖ | ✖ | ✖ | ✔ | – | FR-ADM-11 | F09 |
| P15 | Quản lý showroom | ✖ | ✖ | ✖ | ◐ | ✖ | Showroom của chính mình | FR-SHOW-01 … 07, 10 | F11 |
| P16 | Quản lý sản phẩm | ✖ | ✖ | ✖ | ◐ | ✖ | Sản phẩm của chính mình | FR-PROD-02 … 05 | F12 |
| P17 | Quản lý lô, mốc, tải QR | ✖ | ✖ | ✖ | ◐ | ✖ | Lô của chính mình; mốc chỉ sửa khi lô Đang sản xuất | FR-BATCH-01 … 07, FR-QR-02 | F13 |
| P18 | Soạn, đăng, sửa, xóa nháp, hủy yêu cầu | ✖ | ◐ | ✖ | ✖ | ✖ | Yêu cầu của chính mình; theo bảng khóa 5.1 | FR-RFQ-01 … 04, 08, 09 | F14 |
| P19 | Gửi, sửa, rút, gửi lại báo giá | ✖ | ✖ | ✖ | ◐ | **✖** | Báo giá của chính mình; theo bảng 5.2 | FR-BID-01 … 04 | F15 |
| P20 | Xem nội dung, phiên bản báo giá | ✖ | ◐ | ✖ | ◐ | ◐ | B: mọi báo giá của yêu cầu mình. A: chỉ báo giá của mình. AD: chỉ sau khi yêu cầu đóng, có audit log | FR-BID-05 … 08, FR-RFQ-24 | F16 |
| P21 | Gửi tin nhắn bàn bạc | ✖ | ◐ | ✖ | ◐ | **✖** | Là một bên của kênh; kênh đang mở | FR-BID-09 | F17 |
| P22 | Đọc kênh bàn bạc | ✖ | ◐ | ✖ | ◐ | ◐ | B: mọi kênh của yêu cầu mình. A: kênh của mình. AD: sau khi đóng, có audit log | FR-BID-10, FR-RFQ-24 | F17 |
| P23 | Chốt báo giá | ✖ | ◐ | ✖ | ✖ | **✖** | Yêu cầu của chính mình, đang Bidding | FR-RFQ-13 | F18 |
| P24 | Bắt đầu sản xuất, cập nhật tiến độ, gắn lô, báo bàn giao | ✖ | ✖ | ✖ | ◐ | ✖ | Phần việc của chính mình; theo bảng 5.3 | FR-RFQ-15 … 18 | F19 |
| P25 | Xác nhận đã nhận hàng | ✖ | ◐ | ✖ | ✖ | ✖ | Phần việc thuộc yêu cầu của mình, đang Handed Over | FR-RFQ-19 | F20 |
| P26 | Xem phần việc, tiến độ, lô gắn kèm | ✖ | ◐ | ✖ | ◐ | ◐ | B: mọi phần việc của yêu cầu mình. A: phần việc của mình. AD: qua bảng điều phối | FR-RFQ-25, 23 | F16, F22 |
| P27 | Xem liên hệ (email, điện thoại) của Buyer | ✖ | ◐ | ✖ | ◐ | ◐ | B: của mình. A: chỉ khi báo giá của mình được chọn. AD: sau khi yêu cầu đóng | FR-BID-13 | – |
| P28 | Hủy / ẩn yêu cầu vi phạm | ✖ | ✖ | ✖ | ✖ | ◐ | Yêu cầu Sent / Bidding; bắt buộc lý do; audit log | FR-RFQ-10 | F21 |
| P29 | Xem bảng điều phối | ✖ | ✖ | ✖ | ✖ | ✔ | Chỉ đọc | FR-RFQ-23 | F22 |
| P30 | Xem lịch sử trạng thái | ✖ | ◐ | ✖ | ◐ | ◐ | Theo FR-RFQ-22 | FR-RFQ-22 | – |
| P31 | Quản lý tin tức (tạo, sửa, xóa, ghim) | ✖ | ✖ | ✖ | ✖ | ✔ | – | FR-NEWS-01 … 03, 06 | F23 |
| P32 | Xem audit log | ✖ | ✖ | ✖ | ✖ | ✔ | Chỉ đọc; không ai sửa / xóa | FR-ADM-13 | F24 |
| P33 | Nhận, xem, đánh dấu thông báo | ✖ | ✔ | ✔ | ✔ | ✔ | Của chính mình | FR-NTF-02 … 04 | F25 |
| P34 | Tải ảnh | ✖ | ◐ | ◐ | ✔ | ◐ | Theo ngữ cảnh ở FR-MEDIA-01 | FR-MEDIA-01 | F26 |
| P35 | Xem "Yêu cầu của tôi" / "Báo giá của tôi" | ✖ | ◐ | ✖ | ◐ | ✖ | B: yêu cầu của mình. A: báo giá của mình | FR-RFQ-12, FR-BID-07 | – |
| P36 | *(Đã hủy v1.2)* Thống kê, quản lý danh mục | ✖ | ✖ | ✖ | ✖ | ✔ | – | FR-ADM-14, FR-PROD-09 | – |

### 6.2. Quy tắc hiển thị công khai / kín trên sàn

**Bước 1 – Xác định lớp người xem** đối với một yêu cầu cụ thể. Hệ thống gán người xem vào đúng một lớp, xét từ trên xuống:

| Lớp | Điều kiện |
|---|---|
| V1 Buyer chủ | Buyer là người tạo yêu cầu |
| V2 Artisan được chọn | Artisan Đã duyệt có báo giá Accepted của yêu cầu |
| V3 Artisan chủ báo giá | Artisan Đã duyệt có báo giá của yêu cầu ở trạng thái khác Accepted |
| V4 Artisan Đã duyệt khác | Artisan Đã duyệt chưa có báo giá cho yêu cầu |
| V5 Admin, yêu cầu còn mở | Admin; yêu cầu ở Sent / Bidding |
| V6 Admin, yêu cầu đã đóng | Admin; yêu cầu ở Accepted, In Production, Delivered, Cancelled, Expired |
| V7 Người đã đăng nhập khác | Buyer khác, Artisan Chờ duyệt / Từ chối |
| V8 Guest | Chưa đăng nhập |

**Bước 2 – Trả dữ liệu theo lớp** (chi tiết hóa BRULE-46; ✔ có trong phản hồi · ✖ không có trong phản hồi · # chỉ con số · ◐ chỉ phần của chính mình)

| Nhóm dữ liệu | V1 | V2 | V3 | V4 | V5 | V6 | V7 | V8 |
|---|:-:|:-:|:-:|:-:|:-:|:-:|:-:|:-:|
| D1 Rút gọn: tiêu đề, danh mục, số lượng, hạn nhận báo giá, trạng thái | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| D2 Mô tả, hạn giao, sản phẩm mẫu, công đoạn cần gia công | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✖ |
| D3 Số báo giá | ✔ | # | # | # | # | ✔ | # | # |
| D4 Tên hiển thị của Buyer | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✖ | ✖ |
| D5 Tệp đính kèm, ngân sách | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✖ | ✖ |
| D6 Email, điện thoại của Buyer | ✔ | ✔ | ✖ | ✖ | ✖ | ✔ | ✖ | ✖ |
| D7 Danh tính các hộ đã báo giá | ✔ | ◐ | ◐ | ✖ | ✖ | ✔ | ✖ | ✖ |
| D8 Nội dung báo giá, ảnh mẫu, lịch sử phiên bản | ✔ | ◐ | ◐ | ✖ | ✖ | ✔ | ✖ | ✖ |
| D9 Kênh bàn bạc | ✔ | ◐ | ◐ | ✖ | ✖ | ✔ chỉ đọc | ✖ | ✖ |
| D10 Kết quả chốt chi tiết (hộ nào, số lượng) | ✔ | ◐ | ◐ | ✖ | – | ✔ | ✖ | ✖ |
| D11 Dòng "Đã chia cho n hộ" | ✔ | ✔ | ✔ | ✔ | – | ✔ | ✔ | ✖ |
| D12 Phần việc, tiến độ, lô gắn kèm | ✔ | ◐ | ✖ | ✖ | – | ✔ | ✖ | ✖ |
| D13 Lịch sử trạng thái | ✔ | ◐ | ◐ | ✖ | Chỉ của yêu cầu | ✔ | ✖ | ✖ |
| D14 Lý do hủy của Admin | ✔ | – | ✔ | ✖ | – | ✔ | ✖ | ✖ |

**Quy tắc bổ sung**

| # | Quy tắc | Căn cứ |
|---|---|---|
| R1 | Dữ liệu ngoài quyền **không được có mặt trong phản hồi**; ẩn trên giao diện là chưa đủ | BRULE-52, NFR-07 |
| R2 | Yêu cầu Draft: chỉ V1. Yêu cầu bị Admin hủy: chỉ V1, V3, V6; lớp khác nhận "không tìm thấy" | BRULE-51 |
| R3 | Một Artisan không bao giờ thuộc lớp nhìn thấy dữ liệu của Artisan khác, kể cả sau khi yêu cầu đóng | BRULE-48 |
| R4 | Số báo giá công khai = số báo giá Submitted; cố định tại thời điểm yêu cầu đóng | BRULE-47 |
| R5 | Chỉ phản hồi cho lớp V8 (và phần D1 + D3) được phép lưu đệm dùng chung, tối đa 60 giây. Mọi phản hồi khác phụ thuộc người xem, không lưu đệm dùng chung | BRULE-52, NFR-08.2 |
| R6 | Nội dung thông báo, kết quả tìm kiếm, trang chủ, bảng điều phối tuân theo cùng ma trận này | BRULE-52 |
| R7 | Tệp và ảnh kín được kiểm tra quyền ở mỗi lần truy cập | FR-MEDIA-08 |
| R8 | Số CCCD đầy đủ chỉ có trong phản hồi cho Admin ở FR-ADM-04; nơi khác chỉ 4 số cuối hoặc không có | BRULE-06 |

### 6.3. Nguyên tắc công bằng của Admin

Các kiểm soát dưới đây là **yêu cầu bắt buộc của hệ thống**, kiểm tra ở phía máy chủ.

| # | Kiểm soát | Cách hệ thống bảo đảm | Căn cứ | FR |
|---|---|---|---|---|
| C1 | Admin không gửi, sửa, rút báo giá | Mọi FR-BID-01 … 04 từ chối vai trò Admin (ERR-AUTH-03) | BRULE-39 | FR-AUTH-10, FR-BID-01 |
| C2 | Admin không sở hữu showroom, sản phẩm, lô | Các FR của SHOW, PROD, BATCH từ chối vai trò Admin; không có dữ liệu seed nào gắn Admin với showroom | BRULE-39 | FR-AUTH-10 |
| C3 | Admin không chốt, không chọn hộ, không phân bổ, không đổi kết quả chốt | Chỉ FR-RFQ-13 tạo được phần việc và chỉ Buyer chủ gọi được; bảng điều phối chỉ đọc; không tồn tại chức năng sửa phần việc cho Admin | BRULE-40 | FR-RFQ-13, FR-RFQ-23 |
| C4 | Một người không đồng thời là Admin và Artisan | Đối chiếu CCCD với CCCD của mọi Admin khi đăng ký, nộp lại, Admin tạo hộ | BRULE-41 | FR-ADM-01, 07, 11 |
| C5 | Khi yêu cầu còn mở, Admin chỉ thấy số lượng báo giá | Lớp V5 ở mục 6.2; FR-RFQ-24 từ chối (ERR-RFQ-24) | BRULE-42 | FR-RFQ-23, 24 |
| C6 | Sau khi yêu cầu đóng, Admin xem được toàn bộ nhưng chỉ đọc | Lớp V6; không có thao tác ghi | BRULE-42 | FR-RFQ-24 |
| C7 | Mọi thao tác của Admin trên sàn đều để lại dấu vết | Audit log bắt buộc, cùng thao tác nguyên tử; không ghi được log thì không trả dữ liệu kín | BRULE-43 | FR-ADM-12 |
| C8 | Audit log không sửa, không xóa được | Không tồn tại chức năng sửa / xóa cho bất kỳ vai trò nào | BRULE-43 | FR-ADM-13 |
| C9 | Can thiệp duy nhất của Admin vào sàn là hủy yêu cầu vi phạm ở Sent / Bidding, có lý do | FR-RFQ-10 là FR ghi duy nhất của Admin trong module RFQ / BID | BRULE-45 | FR-RFQ-10 |
| C10 | Hệ thống không thiên vị hộ nào | Ưu tiên hiển thị chỉ theo tiêu chí ghép khách quan; bảng báo giá mặc định theo thời điểm gửi; danh bạ theo tên; "Hộ tiêu biểu" xoay vòng | BRULE-44 | FR-RFQ-05, FR-BID-06, FR-SHOW-09, FR-SHOW-11 |
| C11 | Bản ghi đã khóa không sửa được, kể cả với Admin | Q6 của FR-RFQ-14 | BRULE-37 | FR-RFQ-14 |

---

## 7. Danh sách màn hình

Mọi màn hình tuân theo FR-MEDIA-09 và NFR-04 (dùng được từ 360 px). Thanh điều hướng chung có: logo, menu công khai, biểu tượng thông báo (FR-NTF-02), menu tài khoản.

### 7.1. Khu vực công khai

| ID | Màn hình | Mục đích | Vai trò | Thành phần chính | FR liên quan |
|---|---|---|---|---|---|
| SCR-01 | Trang chủ | Cửa vào triển lãm số | Tất cả | Ảnh lớn; lối vào 5 khu vực; hộ tiêu biểu; sản phẩm mới; tin mới; yêu cầu đang nhận báo giá | FR-SHOW-11, FR-AUTH-06 |
| SCR-02 | Danh bạ hộ | Tìm showroom | Tất cả | Lưới thẻ hộ; lọc danh mục, công đoạn; phân trang | FR-SHOW-09 |
| SCR-03 | Showroom | Kể câu chuyện của một hộ | Tất cả | 11 khối nội dung; ảnh bìa lớn; bản đồ nhỏ; nhãn mở cửa | FR-SHOW-08, FR-QR-05, FR-MAP-03 |
| SCR-04 | Danh sách sản phẩm | Duyệt sản phẩm theo Hộ / Phân loại | Tất cả | Lưới thẻ; lọc phân loại, hộ; ô tìm kiếm; sắp xếp; phân trang | FR-PROD-06, FR-PROD-08, FR-MEDIA-05 |
| SCR-05 | Chi tiết sản phẩm | Xem một mẫu quạt | Tất cả | Thư viện ảnh; thông tin; "Giá tham khảo"; link showroom; lô gần đây; nút "Yêu cầu báo giá theo mẫu này" | FR-PROD-07, FR-QR-05, FR-RFQ-03 |
| SCR-06 | **Trang QR của lô** (ưu tiên di động) | Truy xuất nguồn gốc sau khi quét QR | Tất cả, không cần đăng nhập | Một cột; ảnh bìa + tóm tắt hộ; thẻ sản phẩm và lô; dòng thời gian dọc có ảnh; nút lớn tới showroom, bản đồ; nhãn trạng thái đặc biệt | FR-QR-03, FR-QR-04 |
| SCR-07 | Bản đồ làng nghề | Tìm xưởng đang mở cửa | Tất cả | Bản đồ toàn màn hình; pin 2 trạng thái; thanh lọc; popup | FR-MAP-01 … FR-MAP-04 |
| SCR-08 | Danh sách tin tức | Đọc tin cộng đồng | Tất cả | Tin ghim; thẻ tin; lọc loại; phân trang | FR-NEWS-04 |
| SCR-09 | Chi tiết tin | Đọc một tin | Tất cả | Tiêu đề, loại, ngày, nội dung, ảnh | FR-NEWS-05 |
| SCR-10 | Sàn yêu cầu | Xem các yêu cầu báo giá | Tất cả | Danh sách rút gọn; lọc trạng thái, danh mục; nhãn "Phù hợp", "Bạn đã báo giá"; nút "Đăng yêu cầu" | FR-RFQ-06, FR-RFQ-05 |
| SCR-11 | Chi tiết yêu cầu | Xem một yêu cầu theo lớp người xem | Tất cả | Phần rút gọn; phần chi tiết (đã đăng nhập); tệp, ngân sách (đủ quyền); số báo giá; "Đã chia cho n hộ"; nút hành động theo quyền | FR-RFQ-07, FR-AUTH-06 |
| SCR-12 | Đăng nhập | Vào hệ thống | Guest | Form email, mật khẩu; link đăng ký Buyer / Artisan; thông báo khóa tạm, bị khóa | FR-AUTH-02, FR-AUTH-03, FR-AUTH-06 |
| SCR-13 | Đăng ký Buyer | Tạo tài khoản Buyer | Guest | Form 4 trường | FR-AUTH-01 |
| SCR-14 | Đăng ký Artisan | Tạo tài khoản kèm hồ sơ | Guest | Form nhiều bước: tài khoản → hồ sơ → ảnh; lỗi theo từng trường | FR-ADM-01 |
| SCR-15 | Trang lỗi | Báo không tìm thấy / không có quyền | Tất cả | Thông điệp tiếng Việt; link về trang danh sách phù hợp | ERR-SYS-01, ERR-SHOW-06, ERR-QR-01 … |

### 7.2. Dùng chung sau đăng nhập

| ID | Màn hình | Mục đích | Vai trò | Thành phần chính | FR liên quan |
|---|---|---|---|---|---|
| SCR-16 | Hồ sơ cá nhân | Sửa hồ sơ, đổi mật khẩu | Buyer, Artisan, Admin | Form hồ sơ; form đổi mật khẩu (chế độ bắt buộc ở lần đầu) | FR-AUTH-07, FR-AUTH-08 |
| SCR-17 | Thông báo | Xem thông báo | Buyer, Artisan, Admin | Danh sách thả xuống + trang đầy đủ; lọc chưa đọc; "Đánh dấu tất cả đã đọc" | FR-NTF-02 … FR-NTF-04 |
| SCR-18 | *(Đã hủy v1.2)* Quên / đặt lại mật khẩu | Đặt lại qua email | Guest | Form email; form mật khẩu mới | FR-AUTH-09 |

### 7.3. Khu vực Artisan

| ID | Màn hình | Mục đích | Vai trò | Thành phần chính | FR liên quan |
|---|---|---|---|---|---|
| SCR-19 | Trạng thái hồ sơ | Theo dõi xét duyệt, nộp lại | Artisan Chờ duyệt / Từ chối | Nhãn trạng thái; lý do từ chối; hồ sơ đã nộp; form sửa và nộp lại | FR-ADM-02, FR-ADM-07 |
| SCR-20 | Bảng làm việc Artisan | Tổng quan việc cần làm | Artisan | Trạng thái showroom; yêu cầu phù hợp mới; báo giá đang chờ; phần việc đang làm; lối tắt | FR-RFQ-05, FR-BID-07, FR-RFQ-25 |
| SCR-21 | Quản lý showroom | Dựng và công khai showroom | Artisan | Các thẻ: Hồ sơ xưởng · Chứng nhận · Thư viện ảnh · Chuyên môn · Vị trí & giờ mở cửa · Tùy biến; danh sách mục còn thiếu; nút Công khai; xem trước | FR-SHOW-01 … FR-SHOW-07, FR-SHOW-10 |
| SCR-22 | Sản phẩm của tôi | Quản lý sản phẩm | Artisan | Bảng / lưới sản phẩm; lọc trạng thái; lối tắt tạo lô | FR-PROD-05, FR-PROD-04 |
| SCR-23 | Form sản phẩm | Tạo / sửa sản phẩm | Artisan | Trường nội dung; bộ tải ảnh; chọn trạng thái | FR-PROD-02, FR-PROD-03, FR-MEDIA-01, FR-MEDIA-04 |
| SCR-24 | Lô của tôi | Quản lý lô | Artisan | Bảng lô; lọc sản phẩm, trạng thái; nút tạo lô | FR-BATCH-01, FR-BATCH-02 |
| SCR-25 | Chi tiết lô | Ghi nhật ký, lấy QR | Artisan | Thông tin lô; ảnh QR + nút tải; dòng thời gian; nút thêm mốc, Hoàn thành; phần việc đã gắn | FR-BATCH-02, 03, 05, 07; FR-QR-01, FR-QR-02 |
| SCR-26 | Form mốc nhật ký | Thêm / sửa mốc | Artisan | Chọn công đoạn (gợi ý + tự đặt); ngày; mô tả; bộ tải ảnh | FR-BATCH-04, 05, 06; FR-MEDIA-01 |
| SCR-27 | Báo giá của tôi | Theo dõi báo giá | Artisan | Bảng báo giá; lọc trạng thái | FR-BID-07 |
| SCR-28 | Form báo giá | Gửi / sửa / gửi lại báo giá | Artisan | Tóm tắt yêu cầu; đơn giá, số lượng nhận, ngày hoàn thành, ghi chú, ảnh mẫu; thành tiền tự tính; cảnh báo trễ hạn giao | FR-BID-01, FR-BID-02, FR-BID-04 |
| SCR-29 | Chi tiết báo giá và bàn bạc (Artisan) | Xem báo giá của mình, trao đổi với Buyer | Artisan chủ báo giá | Phiên bản hiệu lực; lịch sử phiên bản; nút Sửa, Rút, Gửi lại; kênh tin nhắn; trạng thái kênh | FR-BID-03, 05, 09, 10 |
| SCR-30 | Phần việc của tôi | Danh sách phần việc được giao | Artisan | Bảng phần việc; lọc trạng thái; nhãn trễ hạn | FR-RFQ-25 |
| SCR-31 | Chi tiết phần việc | Thực hiện và bàn giao | Artisan được chọn | Số lượng, đơn giá, hạn; liên hệ Buyer; nút Bắt đầu sản xuất; form tiến độ; gắn / gỡ lô; nút Báo bàn giao; kênh bàn bạc | FR-RFQ-15 … FR-RFQ-18, FR-BID-13 |

### 7.4. Khu vực Buyer

| ID | Màn hình | Mục đích | Vai trò | Thành phần chính | FR liên quan |
|---|---|---|---|---|---|
| SCR-32 | Yêu cầu của tôi | Theo dõi yêu cầu | Buyer | Bảng yêu cầu; lọc trạng thái; số báo giá; nút tạo yêu cầu | FR-RFQ-12 |
| SCR-33 | Form yêu cầu | Soạn / sửa yêu cầu | Buyer | Các trường của FR-RFQ-01; bộ tải tệp; nút Lưu nháp, Đăng | FR-RFQ-01 … 04, 08; FR-MEDIA-06 |
| SCR-34 | Quản lý yêu cầu | So sánh, chốt, theo dõi | Buyer chủ | Tóm tắt yêu cầu; **bảng so sánh báo giá** có ô chọn; thanh tổng số lượng đã chọn / còn thiếu; nút Chốt + hộp xác nhận; sau chốt: thẻ phần việc (tiến độ, lô, nút "Đã nhận hàng"); lịch sử trạng thái; nút Sửa, Hủy | FR-BID-06, FR-RFQ-13, 19, 22, 25, 09 |
| SCR-35 | Chi tiết báo giá và bàn bạc (Buyer) | Xem một báo giá, trao đổi với hộ | Buyer chủ | Nội dung báo giá; lịch sử phiên bản; link showroom; kênh tin nhắn | FR-BID-05, 09, 10 |

### 7.5. Khu vực Admin

| ID | Màn hình | Mục đích | Vai trò | Thành phần chính | FR liên quan |
|---|---|---|---|---|---|
| SCR-36 | Bảng làm việc Admin | Tổng quan | Admin | Số hồ sơ chờ duyệt; lối tắt | FR-ADM-03 |
| SCR-37 | Hàng chờ duyệt | Danh sách hồ sơ | Admin | Bảng hồ sơ; lọc trạng thái; CCCD che | FR-ADM-03 |
| SCR-38 | Chi tiết hồ sơ | Xét duyệt một hồ sơ | Admin | Hồ sơ đầy đủ; ảnh; lịch sử các lần nộp; nút Duyệt, Từ chối (hộp nhập lý do) | FR-ADM-04 … FR-ADM-06 |
| SCR-39 | Quản lý tài khoản | Khóa / mở khóa | Admin | Bảng tài khoản; tìm, lọc; nút Khóa (hộp lý do), Mở khóa | FR-ADM-08 … FR-ADM-10 |
| SCR-40 | Tạo tài khoản Artisan | Cấp tài khoản cho hộ | Admin | Form như SCR-14 không có mật khẩu; màn hình hiện mật khẩu ban đầu một lần | FR-ADM-11 |
| SCR-41 | Quản lý tin tức | Danh sách tin | Admin | Bảng tin (cả nháp); nút Tạo, Sửa, Xóa, Ghim | FR-NEWS-02, 03, 06 |
| SCR-42 | Form tin tức | Soạn / sửa tin | Admin | Tiêu đề, loại, nội dung, ảnh; Lưu nháp, Đăng | FR-NEWS-01, 02 |
| SCR-43 | Bảng điều phối đơn | Theo dõi chia đơn và tiến độ | Admin | Bảng yêu cầu; hàng mở rộng hiện phân bổ theo hộ; **không có nút thay đổi phân bổ** | FR-RFQ-23 |
| SCR-44 | Chi tiết yêu cầu (Admin) | Xem chỉ đọc, hủy yêu cầu vi phạm | Admin | Nội dung yêu cầu; khi còn mở: số báo giá + nút Hủy vi phạm; khi đã đóng: báo giá, kênh, phần việc, lịch sử (chỉ đọc), kèm ghi chú "lượt xem được ghi audit log" | FR-RFQ-10, 22, 24 |
| SCR-45 | Audit log | Tra cứu thao tác của Admin | Admin | Bảng log; lọc thời gian, loại, người thực hiện; không có nút sửa / xóa | FR-ADM-13 |
| SCR-46 | *(Đã hủy v1.2)* Quản lý danh mục | Thêm, sửa, ẩn danh mục | Admin | Bảng danh mục; form | FR-PROD-09 |

### 7.6. Sitemap

```mermaid
flowchart TD
    HOME["SCR-01 Trang chủ"]

    HOME --> S02["SCR-02 Danh bạ hộ"]
    S02 --> S03["SCR-03 Showroom"]
    HOME --> S04["SCR-04 Sản phẩm"]
    S04 --> S05["SCR-05 Chi tiết sản phẩm"]
    S03 --> S05
    S05 --> S06["SCR-06 Trang QR của lô"]
    S03 --> S06
    S06 --> S03
    HOME --> S07["SCR-07 Bản đồ"]
    S07 --> S03
    HOME --> S08["SCR-08 Tin tức"]
    S08 --> S09["SCR-09 Chi tiết tin"]
    HOME --> S10["SCR-10 Sàn yêu cầu"]
    S10 --> S11["SCR-11 Chi tiết yêu cầu"]
    HOME --> S12["SCR-12 Đăng nhập"]
    S12 --> S13["SCR-13 Đăng ký Buyer"]
    S12 --> S14["SCR-14 Đăng ký Artisan"]
    S12 --> S18["SCR-18 Quên mật khẩu (đã hủy)"]
    QRSCAN(["Quét QR"]) --> S06

    S12 --> COMMON["Sau đăng nhập"]
    COMMON --> S16["SCR-16 Hồ sơ cá nhân"]
    COMMON --> S17["SCR-17 Thông báo"]

    COMMON --> ART["Khu vực Artisan"]
    ART --> S19["SCR-19 Trạng thái hồ sơ"]
    ART --> S20["SCR-20 Bảng làm việc"]
    S20 --> S21["SCR-21 Quản lý showroom"]
    S20 --> S22["SCR-22 Sản phẩm của tôi"]
    S22 --> S23["SCR-23 Form sản phẩm"]
    S20 --> S24["SCR-24 Lô của tôi"]
    S24 --> S25["SCR-25 Chi tiết lô"]
    S25 --> S26["SCR-26 Form mốc nhật ký"]
    S20 --> S27["SCR-27 Báo giá của tôi"]
    S27 --> S29["SCR-29 Chi tiết báo giá và bàn bạc"]
    S11 --> S28["SCR-28 Form báo giá"]
    S29 --> S28
    S20 --> S30["SCR-30 Phần việc của tôi"]
    S30 --> S31["SCR-31 Chi tiết phần việc"]

    COMMON --> BUY["Khu vực Buyer"]
    BUY --> S32["SCR-32 Yêu cầu của tôi"]
    S32 --> S33["SCR-33 Form yêu cầu"]
    S05 --> S33
    S32 --> S34["SCR-34 Quản lý yêu cầu"]
    S34 --> S35["SCR-35 Chi tiết báo giá và bàn bạc"]

    COMMON --> ADM["Khu vực Admin"]
    ADM --> S36["SCR-36 Bảng làm việc"]
    S36 --> S37["SCR-37 Hàng chờ duyệt"]
    S37 --> S38["SCR-38 Chi tiết hồ sơ"]
    S36 --> S39["SCR-39 Quản lý tài khoản"]
    S36 --> S40["SCR-40 Tạo tài khoản Artisan"]
    S36 --> S41["SCR-41 Quản lý tin tức"]
    S41 --> S42["SCR-42 Form tin tức"]
    S36 --> S43["SCR-43 Bảng điều phối"]
    S43 --> S44["SCR-44 Chi tiết yêu cầu Admin"]
    S36 --> S45["SCR-45 Audit log"]
    S36 --> S46["SCR-46 Quản lý danh mục (đã hủy)"]
```

---

## 8. Thông báo

Kênh: **App** = thông báo trong ứng dụng (Must, FR-NTF-01). **Email**: đã hủy ở v1.2 (FR-NTF-05). Cột N dẫn tới bảng BRULE-56. Nội dung dùng `{…}` cho phần thay thế; không thông báo nào chứa giá.

| ID | Sự kiện kích hoạt | Người nhận | Nội dung tóm tắt | Màn hình đích | Kênh | N |
|---|---|---|---|---|---|---|
| NTF-01 | Yêu cầu chuyển Sent (ST-02) | Artisan Đã duyệt phù hợp (FR-RFQ-05) | "Có yêu cầu mới phù hợp với xưởng của bạn: {tiêu đề}, {số lượng} chiếc" | SCR-11 | App | N01 |
| NTF-02 | Báo giá mới (ST-12) | Buyer chủ | "{tên hộ} vừa gửi báo giá cho yêu cầu {tiêu đề}" | SCR-34 | App | N02 |
| NTF-03 | Báo giá được cập nhật hoặc gửi lại (ST-13, ST-15) | Buyer chủ | "{tên hộ} đã cập nhật báo giá (phiên bản {n}) cho {tiêu đề}" | SCR-35 | App | N02 |
| NTF-04 | Báo giá bị rút (ST-14, kể cả do khóa tài khoản) | Buyer chủ | "{tên hộ} đã rút báo giá cho {tiêu đề}" | SCR-34 | App | N02 |
| NTF-05 | Tin nhắn mới (FR-BID-09) | Bên còn lại của kênh | "{tên người gửi} gửi tin nhắn về {tiêu đề}" | SCR-35 (Buyer) / SCR-29 hoặc SCR-31 (Artisan) | App | N03 |
| NTF-06 | Báo giá được chọn (ST-16) | Artisan chủ báo giá | "Báo giá của bạn cho {tiêu đề} đã được chọn: {số lượng} chiếc" | SCR-31 | App | N04 |
| NTF-07 | Báo giá không được chọn (ST-17) | Artisan chủ báo giá | "Báo giá của bạn cho {tiêu đề} không được chọn" | SCR-29 | App | N04 |
| NTF-08 | Buyer hủy yêu cầu (ST-04, ST-05) | Artisan có báo giá Submitted / Withdrawn | "Yêu cầu {tiêu đề} đã bị người mua hủy" | SCR-29 | App | N05 |
| NTF-09 | Admin hủy yêu cầu (ST-06) | Buyer chủ; Artisan đã báo giá | "Yêu cầu {tiêu đề} đã bị Ban quản lý hủy. Lý do: {lý do}" | SCR-34 (Buyer) / SCR-29 (Artisan) | App | N05 |
| NTF-10 | Yêu cầu hết hạn (ST-07, ST-08) | Buyer chủ; Artisan có báo giá bị Void | "Yêu cầu {tiêu đề} đã hết hạn" | SCR-34 / SCR-29 | App | N05 |
| NTF-11 | Phần việc bắt đầu sản xuất (ST-20) | Buyer chủ | "{tên hộ} đã bắt đầu sản xuất phần việc của {tiêu đề}" | SCR-34 | App | N06 |
| NTF-12 | Phần việc đã bàn giao (ST-21) | Buyer chủ | "{tên hộ} báo đã bàn giao {số lượng} chiếc của {tiêu đề}. Vui lòng xác nhận khi nhận hàng" | SCR-34 | App | N06 |
| NTF-13 | Buyer xác nhận đã nhận (ST-22) | Artisan thực hiện phần việc | "Người mua đã xác nhận nhận hàng phần việc của {tiêu đề}" | SCR-31 | App | N06 |
| NTF-14 | Yêu cầu chuyển In Production (ST-10) | Buyer chủ; các Artisan được chọn (trừ hộ vừa thao tác) | "Yêu cầu {tiêu đề} đã chuyển sang Đang sản xuất" | SCR-34 / SCR-31 | App | N07 |
| NTF-15 | Yêu cầu chuyển Delivered (ST-11) | Các Artisan được chọn | "Yêu cầu {tiêu đề} đã hoàn tất giao hàng" | SCR-31 | App | N07 |
| NTF-16 | Hồ sơ được duyệt (FR-ADM-05) | Artisan nộp hồ sơ | "Hồ sơ của bạn đã được duyệt. Hãy bắt đầu dựng showroom" | SCR-21 | App | N08 |
| NTF-17 | Hồ sơ bị từ chối (FR-ADM-06) | Artisan nộp hồ sơ | "Hồ sơ của bạn chưa được duyệt. Lý do: {lý do}" | SCR-19 | App | N08 |
| NTF-18 | Hồ sơ mới hoặc nộp lại chờ duyệt (FR-ADM-01, 07) | Mọi Admin | "Có hồ sơ chờ duyệt: {tên chủ hộ}" | SCR-38 | App | N09 |

**Quy tắc gộp** (AS-SRS-10): một thao tác chỉ tạo 1 thông báo cho mỗi người nhận.

| Thao tác | Sự kiện đồng thời | Thông báo thực nhận |
|---|---|---|
| ST-12 đầu tiên kích hoạt ST-03 | Báo giá mới + yêu cầu sang Bidding | Buyer: 1 × NTF-02 |
| ST-20 đầu tiên kích hoạt ST-10 | Phần việc bắt đầu + yêu cầu In Production | Buyer: 1 × NTF-11 (nội dung thêm "yêu cầu đã chuyển sang Đang sản xuất"). Các Artisan được chọn khác: 1 × NTF-14 |
| ST-22 cuối cùng kích hoạt ST-11 | Phần việc đã nhận + yêu cầu Delivered | Hộ của phần việc: 1 × NTF-13 (nội dung thêm "yêu cầu đã hoàn tất"). Các Artisan được chọn khác: 1 × NTF-15. Buyer là người thao tác nên không nhận |
| ST-05 / ST-06 / ST-08 kèm ST-18 | Yêu cầu đóng + báo giá Void | Artisan: 1 × NTF-08 / 09 / 10 |

---

## 9. Yêu cầu phi chức năng chi tiết

Mã `NFR-xx.n` tinh chỉnh `NFR-xx` của BRD §11. NFR của BRD không được nhắc lại ở đây thì giữ nguyên chỉ tiêu.

### 9.1. Ảnh

| ID | Yêu cầu | Chỉ tiêu đo | Cách đo |
|---|---|---|---|
| NFR-02.1 | Định dạng đầu vào | Chỉ JPG, PNG, WebP; ≤ 10 MB mỗi tệp; ≤ 10 tệp mỗi lần; cạnh dài ≤ 12.000 px | Ca kiểm thử FR-MEDIA-02 |
| NFR-02.2 | Phiên bản đầu ra | 3 phiên bản WebP, cạnh dài 300 / 800 / 1.600 px (± 1 px), giữ tỉ lệ, không phóng to, đã loại siêu dữ liệu | Đo tệp sinh ra |
| NFR-02.3 | Dung lượng đầu ra | Trung bình trên bộ ảnh demo: thumbnail ≤ 40 KB (không ảnh nào > 80 KB); medium ≤ 150 KB; large ≤ 400 KB | Thống kê thư mục ảnh |
| NFR-02.4 | Ảnh trên trang danh sách | 100% ảnh là thumbnail; tổng dung lượng ảnh của màn hình đầu tiên ≤ 1 MB; ảnh ngoài màn hình chưa được tải | Công cụ mạng của trình duyệt |
| NFR-02.5 | Thời gian tải ảnh | Trên 4G giả lập: thumbnail đầu tiên hiển thị ≤ 1,5 giây sau khi khung trang hiện; ảnh bìa (large) ≤ 3 giây | Công cụ của trình duyệt |
| NFR-02.6 | Ổn định bố cục | Khung ảnh giữ chỗ đúng tỉ lệ; trang không xô lệch khi ảnh tải xong | Rà soát thủ công ở 360 px |
| NFR-03.1 | Thời gian xử lý ảnh tải lên | 1 ảnh 10 MB ≤ 5 giây; 10 ảnh × 10 MB ≤ 30 giây; có chỉ báo tiến trình theo từng tệp | Bấm giờ kịch bản thử |
| NFR-03.2 | Ảnh gốc | 0 yêu cầu tải ảnh gốc từ bất kỳ màn hình nào | Công cụ mạng của trình duyệt |

### 9.2. Hiệu năng

| ID | Yêu cầu | Chỉ tiêu đo | Cách đo |
|---|---|---|---|
| NFR-01.1 | Trang danh sách (SCR-02, SCR-04, SCR-10) | Nội dung chính hiển thị ≤ 3 giây trên 4G giả lập, dữ liệu 500 sản phẩm / 50 hộ / 20 yêu cầu | Công cụ của trình duyệt, 3 lần đo, lấy giá trị giữa |
| NFR-01.2 | Trang QR (SCR-06) | Nội dung chính (tóm tắt hộ + thông tin lô + mốc đầu tiên) ≤ 3 giây trên 4G giả lập, lô có 9 mốc × 2 ảnh; quét QR tới khi thấy nội dung ≤ 3 giây trên 2 điện thoại thật | Như trên + bấm giờ |
| NFR-01.3 | Thời gian phản hồi phía máy chủ | Thao tác đọc: 95% ≤ 500 ms. Thao tác ghi: 95% ≤ 1 giây. Thao tác chốt với 20 báo giá: ≤ 2 giây. Không tính thời gian xử lý ảnh | Đo bằng bộ kiểm thử API gửi 20 yêu cầu song song trên dữ liệu demo; không cần công cụ kiểm thử tải riêng |
| NFR-01.4 | Độ trễ dữ liệu công khai | Thay đổi nội dung công khai (showroom, sản phẩm, mốc, tin, yêu cầu mới) hiện ra với người xem ≤ 60 giây | Bấm giờ |
| NFR-01.5 | Độ trễ thông báo | Người nhận thấy thông báo ≤ 60 giây sau sự kiện | Bấm giờ |
| NFR-01.6 | Phân trang | Không danh sách nào trả về quá kích thước trang ở AS-SRS-18 trong một lần | Rà soát |
| NFR-10.1 | Nhất quán khi đồng thời | Với mỗi cặp ở mục 5.6: 0 lần cả hai cùng thành công, 0 trạng thái không nhất quán qua ≥ 20 lần lặp | Kiểm thử đồng thời tự động |
| NFR-16.1 | Phủ kiểm thử state machine | Mỗi dòng ST-01 … ST-22, L1 … L5, A1 … A7 có ≥ 1 ca thành công và ≥ 1 ca bị từ chối | Báo cáo kiểm thử |

### 9.3. Bảo mật

| ID | Yêu cầu | Chỉ tiêu đo | Cách đo |
|---|---|---|---|
| NFR-06.1 | Lưu mật khẩu | Mật khẩu chỉ lưu ở dạng băm một chiều có muối riêng cho từng tài khoản; không xuất hiện trong log, audit log, thông báo, phản hồi | Rà soát dữ liệu và log |
| NFR-06.2 | Chính sách mật khẩu | 8–72 ký tự, có ≥ 1 chữ cái và ≥ 1 chữ số; kiểm tra ở cả giao diện và máy chủ | Ca kiểm thử FR-AUTH-01 |
| NFR-06.3 | Chống dò mật khẩu | 5 lần sai liên tiếp / 15 phút theo email → khóa tạm 15 phút; 20 lần sai / 15 phút theo địa chỉ mạng → từ chối 15 phút; thông báo lỗi không phân biệt sai email hay sai mật khẩu | Ca kiểm thử FR-AUTH-03 |
| NFR-06.4 | Phiên đăng nhập | Hết hạn sau 7 ngày không hoạt động; đăng xuất hủy phiên ngay ở máy chủ; khóa tài khoản hoặc đổi mật khẩu làm mất hiệu lực các phiên liên quan ≤ 1 phút | Ca kiểm thử FR-AUTH-04 |
| NFR-06.5 | Bảo vệ thông tin phiên | Thông tin phiên không đọc được bởi mã chạy trong trang của bên thứ ba; chỉ truyền qua kết nối mã hóa trên môi trường demo công khai | Rà soát cấu hình triển khai |
| NFR-07.1 | Kiểm tra quyền phía máy chủ | 100% dòng P01 … P36 còn hiệu lực có ≥ 1 ca kiểm thử bị từ chối cho một lớp không có quyền; 0 trường hợp vượt quyền bằng truy cập trực tiếp | Bộ kiểm thử phân quyền tự động |
| NFR-08.1 | Dữ liệu kín | Mọi ô ✖ của các nhóm D5 … D9 ở ma trận 6.2 (tệp, ngân sách, liên hệ Buyer, danh tính hộ, nội dung báo giá, kênh bàn bạc) và R8 (CCCD) có ca kiểm thử trên **nội dung phản hồi**; 0 lần lộ | Bộ kiểm thử phân quyền tự động |
| NFR-08.2 | Bộ đệm | Chỉ nội dung giống nhau cho mọi người xem mới được lưu đệm dùng chung, tối đa 60 giây; phản hồi phụ thuộc người xem và tệp kín không lưu đệm dùng chung | Rà soát + ca kiểm thử: 2 lớp người xem mở cùng trang liên tiếp |
| NFR-08.3 | Số CCCD | Chỉ có đủ 12 số trong FR-ADM-04; nơi khác tối đa 4 số cuối; dữ liệu demo dùng số giả | Rà soát phản hồi |
| NFR-09.1 | Giới hạn tần suất | *(v1.2: mức Should, đi cùng FR-AUTH-03)* Đăng nhập theo NFR-06.3. Đăng ký: 5 lần / giờ / địa chỉ mạng. Vượt ngưỡng → từ chối kèm thời gian chờ. Giới hạn tải tệp, tin nhắn, đặt lại mật khẩu đã hủy | Ca kiểm thử |
| NFR-09.2 | Kiểm tra tệp | Loại tệp xác định theo nội dung; tệp sai loại / quá cỡ bị từ chối 100% | Ca kiểm thử FR-MEDIA-02 |
| NFR-09.3 | Dữ liệu đầu vào | Mọi dữ liệu vào được kiểm tra ở máy chủ theo bảng trường của FR; nội dung người dùng nhập luôn hiển thị dưới dạng văn bản, không thực thi | Ca kiểm thử với chuỗi chứa thẻ đánh dấu và ký tự đặc biệt |
| NFR-12.1 | Thông báo lỗi | 100% mã lỗi ở mục 10 có thông điệp tiếng Việt nêu nguyên nhân và cách xử lý; lỗi kỹ thuật không lộ chi tiết nội bộ; form giữ nguyên dữ liệu khi lỗi | Rà soát danh mục lỗi |

### 9.4. Audit log và lịch sử

| ID | Yêu cầu | Chỉ tiêu đo | Cách đo |
|---|---|---|---|
| NFR-15.1 | Độ phủ | 100% loại thao tác ở FR-ADM-12 sinh bản ghi; 0 thao tác thành công của Admin thuộc các loại đó mà thiếu bản ghi | Kiểm thử tự động: đếm bản ghi sau mỗi thao tác |
| NFR-15.2 | Tính nguyên tử | Thao tác ghi thất bại → 0 bản ghi; thao tác thành công → đúng 1 bản ghi | Kiểm thử tự động |
| NFR-15.3 | Bất biến | Không tồn tại chức năng sửa / xóa audit log và lịch sử trạng thái cho bất kỳ vai trò nào; mọi truy cập trực tiếp bị từ chối. Ngoại lệ duy nhất: lịch sử của yêu cầu Draft bị xóa cùng nháp (FR-RFQ-02) | Rà soát + ca kiểm thử |
| NFR-15.4 | Nội dung | Mỗi bản ghi có: người thực hiện, thời điểm (chính xác đến giây), loại thao tác, đối tượng, lý do (khi bắt buộc). Không chứa mật khẩu, CCCD đầy đủ, nội dung báo giá | Rà soát dữ liệu |
| NFR-15.5 | Lưu giữ | Lưu suốt vòng đời hệ thống (trừ lịch sử của nháp đã xóa, NFR-15.3); không bị mất khi khôi phục dữ liệu demo trừ khi chủ động đặt lại toàn bộ | Rà soát quy trình đặt lại dữ liệu |
| NFR-15.6 | *(Đã hủy v1.2)* Tra cứu | Lọc 10.000 bản ghi theo thời gian + loại trả kết quả ≤ 1 giây | Đo với dữ liệu sinh tự động |

### 9.5. Giao diện, trải nghiệm và nhập liệu (thêm ở v1.2)

Tinh chỉnh NFR-18, NFR-19, NFR-20 của BRD v1.3, bám tiêu chí chấm điểm 3, 4, 6, 8 (§11.4).

| ID | Yêu cầu | Chỉ tiêu đo | Cách đo |
|---|---|---|---|
| NFR-18.1 | Hệ thống nhận diện vCraft | Có logo vCraft; bảng màu gồm màu chủ đạo và màu nhấn lấy cảm hứng từ chất liệu quạt Chàng Sơn (tre, giấy dó, sơn son); 1–2 kiểu chữ hiển thị tốt tiếng Việt; họa tiết nan quạt làm điểm nhấn. Định nghĩa một lần, mọi màn hình dùng chung | Rà soát mã giao diện: không có màu, cỡ chữ ghi cứng ngoài bộ token chung |
| NFR-18.2 | Giao diện hiện đại, lấy ảnh làm trung tâm | Áp dụng FR-MEDIA-09; mọi danh sách có trạng thái đang tải (khung xương), trạng thái trống, trạng thái lỗi; hiệu ứng chuyển tiếp nhẹ, không cản thao tác | Rà soát các màn hình còn hiệu lực ở mục 7 |
| NFR-19.1 | Không tải lại trang | Sau lần tải đầu, mọi điều hướng nội bộ, lọc, phân trang, gửi form, chốt báo giá chỉ cập nhật phần trang liên quan | Công cụ mạng của trình duyệt: 0 lần tải lại tài liệu HTML trong kịch bản demo |
| NFR-19.2 | Giao tiếp qua API | Giao diện chỉ lấy và gửi dữ liệu qua API của máy chủ, định dạng JSON; lỗi nghiệp vụ trả theo mã ở mục 10 | Rà soát hợp đồng API |
| NFR-19.3 | URL có nghĩa | Mỗi màn hình ở mục 7 có URL riêng theo sitemap 7.6, đọc được (vd. showroom theo tên hộ, FR-SHOW-07; trang QR theo mã lô, FR-QR-01). Dán URL vào tab mới mở đúng màn hình và bộ lọc đang chọn. URL không tồn tại → trang "Không tìm thấy" thân thiện | Ca kiểm thử theo sitemap |
| NFR-20.1 | Kiểm tra hợp lệ tại chỗ | Mọi form kiểm tra theo bảng trường của FR khi rời trường và khi gửi, ở cả giao diện và máy chủ (NFR-09.3); lỗi hiện ngay tại trường | Ca kiểm thử form |
| NFR-20.2 | Trợ giúp nhập liệu | **Bắt buộc:** gợi ý công đoạn khi ghi mốc (FR-BATCH-06); chọn tọa độ trên bản đồ (FR-SHOW-05); tự sinh đường dẫn showroom (FR-SHOW-07); tự định dạng tiền VND có dấu chấm và số điện thoại khi gõ; chọn ngày bằng lịch. **Nên có:** tự điền yêu cầu từ sản phẩm mẫu (FR-RFQ-03), gợi ý khi tìm kiếm (FR-PROD-08) | Rà soát |

---

## 10. Danh mục mã lỗi

Mọi thông điệp hiển thị bằng tiếng Việt, nêu nguyên nhân và cách xử lý (NFR-12.1). `{…}` là phần thay thế. Lỗi kiểm tra dữ liệu luôn kèm danh sách trường lỗi để giao diện đánh dấu đúng trường.

### 10.1. AUTH và SYS (lỗi dùng chung, AS-SRS-17)

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-AUTH-01 | Gọi chức năng cần đăng nhập khi chưa đăng nhập, hoặc phiên không hợp lệ | Vui lòng đăng nhập để tiếp tục. |
| ERR-AUTH-02 | Phiên đã quá 7 ngày không hoạt động | Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại. |
| ERR-AUTH-03 | Vai trò, trạng thái hồ sơ hoặc quyền sở hữu không cho phép thao tác | Bạn không có quyền thực hiện thao tác này. |
| ERR-AUTH-04 | Email đã thuộc một tài khoản | Email đã được sử dụng. |
| ERR-AUTH-05 | Mật khẩu không đạt chính sách | Mật khẩu cần 8–72 ký tự, gồm cả chữ và số. |
| ERR-AUTH-06 | Sai email hoặc mật khẩu | Email hoặc mật khẩu không đúng. |
| ERR-AUTH-07 | Đang trong thời gian khóa tạm do nhập sai nhiều lần | Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau {n} phút. |
| ERR-AUTH-08 | Tài khoản bị Admin khóa | Tài khoản đã bị khóa. Lý do: {lý do}. Vui lòng liên hệ Ban quản lý làng nghề. |
| ERR-AUTH-09 | Mật khẩu hiện tại không khớp khi đổi mật khẩu | Mật khẩu hiện tại không đúng. |
| ERR-AUTH-10 | Tài khoản còn cờ "phải đổi mật khẩu" mà gọi chức năng khác | Bạn cần đổi mật khẩu trước khi tiếp tục. |
| ERR-AUTH-11 | Tên hiển thị, số điện thoại hoặc email sai định dạng / độ dài | Thông tin chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu. |
| ERR-AUTH-12 | *(Đã hủy v1.2)* Liên kết đặt lại mật khẩu hết hạn, đã dùng hoặc không tồn tại | Liên kết đặt lại mật khẩu không còn hiệu lực. Vui lòng yêu cầu liên kết mới. |
| ERR-AUTH-13 | Mật khẩu mới trùng mật khẩu hiện tại | Mật khẩu mới phải khác mật khẩu hiện tại. |
| ERR-SYS-01 | Đối tượng không tồn tại, hoặc người dùng không được biết tới sự tồn tại của nó (khi module không có mã riêng) | Không tìm thấy nội dung bạn yêu cầu. |
| ERR-SYS-02 | Vượt giới hạn tần suất (đăng ký, tin nhắn, đặt lại mật khẩu) | Bạn thao tác quá nhanh. Vui lòng thử lại sau {n} phút. |
| ERR-SYS-03 | Lỗi không lường trước của hệ thống | Hệ thống đang gặp sự cố. Nội dung bạn nhập vẫn được giữ, vui lòng thử lại sau ít phút. |
| ERR-SYS-04 | Dữ liệu vừa bị thay đổi bởi phiên khác (ngoài luồng báo giá) | Dữ liệu vừa được thay đổi ở nơi khác. Vui lòng tải lại trang. |

### 10.2. ADM

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-ADM-01 | Hồ sơ xét duyệt thiếu trường bắt buộc hoặc sai độ dài | Hồ sơ chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu. |
| ERR-ADM-02 | Số CCCD không gồm đúng 12 chữ số | Số CCCD phải gồm đúng 12 chữ số. |
| ERR-ADM-03 | CCCD đã thuộc một hồ sơ Chờ duyệt / Đã duyệt | CCCD đã được đăng ký. |
| ERR-ADM-04 | CCCD trùng CCCD của một tài khoản Admin | Số CCCD này không thể dùng để đăng ký tài khoản hộ làm nghề. |
| ERR-ADM-05 | Hồ sơ không có ảnh xưởng | Cần ít nhất 1 ảnh xưởng. |
| ERR-ADM-06 | Lý do từ chối / khóa trống hoặc dưới 10 ký tự | Vui lòng nhập lý do (ít nhất 10 ký tự). |
| ERR-ADM-07 | Duyệt / từ chối hồ sơ không còn ở Chờ duyệt | Hồ sơ này đã được xử lý trước đó. Vui lòng tải lại để xem kết quả. |
| ERR-ADM-08 | Nộp lại hồ sơ không ở trạng thái Từ chối | Chỉ hồ sơ bị từ chối mới được nộp lại. |
| ERR-ADM-09 | Khóa tài khoản đã bị khóa, hoặc mở khóa tài khoản đang hoạt động | Tài khoản đang ở trạng thái không phù hợp với thao tác này. |
| ERR-ADM-10 | Khóa / mở khóa tài khoản Admin | Không thể khóa tài khoản quản trị. |
| ERR-ADM-11 | Bộ lọc audit log sai (từ ngày sau đến ngày, loại không tồn tại) | Bộ lọc không hợp lệ. Vui lòng kiểm tra khoảng thời gian. |
| ERR-ADM-12 | Duyệt / từ chối hồ sơ của tài khoản đang bị khóa | Tài khoản đang bị khóa. Hãy mở khóa trước khi xét duyệt hồ sơ. |

### 10.3. NEWS

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-NEWS-01 | Tiêu đề, nội dung, ảnh sai độ dài / số lượng | Tin tức chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu. |
| ERR-NEWS-02 | Loại tin ngoài tập cho phép | Vui lòng chọn loại tin hợp lệ. |
| ERR-NEWS-03 | Ghim khi đã có 3 tin ghim | Chỉ được ghim tối đa 3 tin. Hãy gỡ ghim một tin khác trước. |
| ERR-NEWS-04 | Tin không tồn tại, đã xóa, là nháp | Không tìm thấy tin tức. |
| ERR-NEWS-05 | Ghim tin chưa đăng, hoặc đưa tin đang ghim về Nháp | Chỉ ghim được tin đã đăng. Hãy gỡ ghim trước khi chuyển tin về nháp. |

### 10.4. MAP

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-MAP-01 | Không tải được nền bản đồ | Không tải được bản đồ. Bạn vẫn có thể xem danh sách xưởng bên dưới. |
| ERR-MAP-02 | Tham số bộ lọc bản đồ không hợp lệ | Bộ lọc không hợp lệ. Vui lòng chọn lại. |

### 10.5. SHOW

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-SHOW-01 | Trường của hồ sơ xưởng / chứng nhận sai độ dài, định dạng | Thông tin xưởng chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu. |
| ERR-SHOW-02 | Công khai khi thiếu thông tin tối thiểu (BRULE-09) | Showroom chưa đủ thông tin để công khai. Còn thiếu: {danh sách mục}. |
| ERR-SHOW-03 | Tọa độ ngoài bán kính 5 km quanh tâm làng | Vị trí xưởng phải nằm trong phạm vi làng Chàng Sơn (bán kính 5 km). |
| ERR-SHOW-04 | Giờ đóng ≤ giờ mở, hoặc giờ sai định dạng | Giờ đóng cửa phải sau giờ mở cửa. |
| ERR-SHOW-05 | Chọn quá 6 sản phẩm nổi bật | Chỉ chọn tối đa 6 sản phẩm nổi bật. |
| ERR-SHOW-06 | Showroom không tồn tại, chưa công khai, hoặc hộ đang bị khóa | Không tìm thấy showroom. Mời bạn xem danh bạ các hộ làm nghề. |
| ERR-SHOW-07 | Sản phẩm nổi bật / thứ tự bộ sưu tập chứa sản phẩm không thuộc hộ hoặc không Công khai | Chỉ chọn được sản phẩm đang công khai của xưởng bạn. |
| ERR-SHOW-08 | Showroom đang công khai mà bỏ trống trường tối thiểu | Showroom đang công khai nên không thể bỏ trống {tên trường}. |
| ERR-SHOW-09 | Vượt số lượng tối đa (10 chứng nhận, 10 nghệ nhân, 30 ảnh thư viện) | Đã đạt số lượng tối đa ({n}) cho mục này. |
| ERR-SHOW-10 | Danh mục / công đoạn chuyên môn không tồn tại hoặc đã ẩn | Danh mục hoặc công đoạn đã chọn không hợp lệ. |

### 10.6. PROD

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-PROD-01 | Trường của sản phẩm sai độ dài / khoảng giá trị (gồm thiếu giá khi công khai); từ khóa tìm kiếm sai độ dài | Thông tin sản phẩm chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu. |
| ERR-PROD-02 | Đặt Công khai khi chưa có ảnh | Cần ít nhất 1 ảnh để công khai sản phẩm. |
| ERR-PROD-03 | Xóa sản phẩm đã có lô | Sản phẩm đã có lô sản xuất nên không thể xóa. Bạn có thể chuyển sang trạng thái Ẩn. |
| ERR-PROD-04 | Sản phẩm không tồn tại, không công khai (với người xem), hoặc không thuộc Artisan (khi quản lý) | Không tìm thấy sản phẩm. |
| ERR-PROD-05 | Danh mục không tồn tại hoặc đã ẩn | Vui lòng chọn một danh mục hợp lệ. |
| ERR-PROD-06 | Quá 10 ảnh cho một sản phẩm | Mỗi sản phẩm tối đa 10 ảnh. |
| ERR-PROD-07 | *(Đã hủy v1.2)* Xóa danh mục đã có sản phẩm hoặc yêu cầu | Danh mục đang được sử dụng nên không thể xóa. Bạn có thể ẩn danh mục. |
| ERR-PROD-08 | *(Đã hủy v1.2)* Tên danh mục trùng | Tên danh mục đã tồn tại. |
| ERR-PROD-09 | Chuyển trạng thái sản phẩm không hợp lệ (vd. Công khai → Nháp) | Không thể chuyển sản phẩm từ {trạng thái hiện tại} sang {trạng thái mới}. |

### 10.7. BATCH

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-BATCH-01 | Số lượng lô không phải số nguyên trong 1 … 1.000.000 | Số lượng lô phải là số nguyên từ 1 đến 1.000.000. |
| ERR-BATCH-02 | Ngày bắt đầu sai định dạng hoặc ở tương lai | Ngày bắt đầu không hợp lệ hoặc ở tương lai. |
| ERR-BATCH-03 | Mốc nhật ký không có ảnh | Mỗi mốc nhật ký cần ít nhất 1 ảnh minh chứng. |
| ERR-BATCH-04 | Ngày thực hiện của mốc ở tương lai | Ngày thực hiện không được ở tương lai. |
| ERR-BATCH-05 | Công đoạn, mô tả của mốc sai độ dài; quá 10 ảnh | Thông tin mốc chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu. |
| ERR-BATCH-06 | Thêm / sửa / xóa mốc hoặc sửa thông tin của lô đã Hoàn thành | Lô đã hoàn thành nên nhật ký đã khóa. |
| ERR-BATCH-07 | Đánh dấu Hoàn thành khi lô chưa có mốc | Lô cần ít nhất 1 mốc nhật ký trước khi đánh dấu hoàn thành. |
| ERR-BATCH-08 | Xóa lô đã có mốc hoặc đã gắn vào phần việc | Không thể xóa lô đã có nhật ký hoặc đã gắn vào phần việc. |
| ERR-BATCH-09 | Lô không tồn tại hoặc không thuộc Artisan | Không tìm thấy lô. |
| ERR-BATCH-10 | *(Đã hủy v1.2)* Thêm ghi chú đính chính khi lô chưa Hoàn thành | Chỉ thêm ghi chú đính chính khi lô đã hoàn thành. Lúc này bạn vẫn sửa được mốc nhật ký. |
| ERR-BATCH-11 | Tạo lô cho sản phẩm của hộ khác hoặc sản phẩm còn Nháp | Chỉ tạo lô cho sản phẩm đã công khai hoặc đang ẩn của xưởng bạn. |
| ERR-BATCH-12 | *(Đã hủy v1.2)* Nội dung đính chính sai độ dài, hoặc mốc liên quan không thuộc lô | Ghi chú đính chính chưa hợp lệ (10–1.000 ký tự). |

### 10.8. QR

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-QR-01 | Mã lô trong URL không tồn tại hoặc lô đã bị xóa | Không tìm thấy lô sản phẩm. Mã QR có thể đã hỏng hoặc không thuộc vCraft. |
| ERR-QR-02 | Không dựng được ảnh QR | Không tạo được ảnh QR. Vui lòng thử lại. |

### 10.9. MEDIA

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-MEDIA-01 | Tệp không phải JPG / PNG / WebP (hoặc PDF ở ngữ cảnh cho phép) | Tệp {tên tệp} không đúng định dạng. Chỉ nhận JPG, PNG, WebP. |
| ERR-MEDIA-02 | Tệp lớn hơn 10 MB | Tệp {tên tệp} vượt quá 10 MB. |
| ERR-MEDIA-03 | Hơn 10 tệp trong một lần tải | Mỗi lần chỉ tải tối đa 10 ảnh. |
| ERR-MEDIA-04 | *(Đã hủy v1.2)* Hơn 20 lần tải trong 10 phút | Bạn đã tải lên quá nhiều lần. Vui lòng thử lại sau {n} phút. |
| ERR-MEDIA-05 | Tệp hỏng, không giải mã được, hoặc cạnh dài > 12.000 px | Tệp {tên tệp} bị hỏng hoặc quá lớn để xử lý. |
| ERR-MEDIA-06 | Truy cập ảnh / tệp kín khi không có quyền | Bạn không có quyền xem tệp này. |
| ERR-MEDIA-07 | Vượt số ảnh tối đa của đối tượng | Đã đạt số ảnh tối đa ({n}) cho mục này. |
| ERR-MEDIA-08 | Xử lý ảnh thất bại hoặc quá thời gian | Xử lý ảnh {tên tệp} chưa thành công. Vui lòng tải lại. |
| ERR-MEDIA-09 | Tải PDF ở ngữ cảnh không phải tệp đính kèm yêu cầu | Tệp PDF chỉ dùng làm tệp đính kèm của yêu cầu báo giá. |
| ERR-MEDIA-10 | Gắn vào đối tượng một ảnh không tồn tại, không do mình tải, hoặc sai ngữ cảnh | Ảnh không hợp lệ. Vui lòng tải lại ảnh. |

### 10.10. RFQ

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-RFQ-01 | Trường của yêu cầu thiếu hoặc sai độ dài / khoảng giá trị | Yêu cầu chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu. |
| ERR-RFQ-02 | Hạn nhận báo giá ngoài khoảng 1–30 ngày kể từ ngày đăng, hoặc ở quá khứ | Hạn nhận báo giá phải cách ngày đăng từ 1 đến 30 ngày. |
| ERR-RFQ-03 | Hạn giao hàng không sau hạn nhận báo giá ít nhất 1 ngày | Hạn giao hàng phải sau hạn nhận báo giá ít nhất 1 ngày. |
| ERR-RFQ-04 | Quá 5 tệp đính kèm | Mỗi yêu cầu tối đa 5 tệp đính kèm. |
| ERR-RFQ-05 | Sửa nội dung yêu cầu đã có báo giá (từ Bidding) | Yêu cầu đã có báo giá nên không thể sửa. Bạn có thể hủy và đăng lại yêu cầu mới. |
| ERR-RFQ-06 | Chuyển trạng thái không có trong bảng 5.1 | Thao tác không hợp lệ khi yêu cầu đang ở trạng thái {trạng thái}. |
| ERR-RFQ-07 | Chốt, hủy khi yêu cầu đã chốt (Accepted trở đi) | Yêu cầu đã chốt. |
| ERR-RFQ-08 | Thao tác trên yêu cầu đã Expired | Yêu cầu đã hết hạn. |
| ERR-RFQ-09 | Thao tác trên yêu cầu đã Cancelled | Yêu cầu đã bị hủy. |
| ERR-RFQ-10 | Tổng số lượng các báo giá được chọn < số lượng yêu cầu | Chưa đủ số lượng: còn thiếu {n} chiếc. Hãy chọn thêm báo giá. |
| ERR-RFQ-11 | Một báo giá được chọn đã có phiên bản mới hơn phiên bản Buyer đã thấy | Báo giá của {tên hộ} đã thay đổi. Vui lòng xem lại phiên bản mới nhất trước khi chốt. |
| ERR-RFQ-12 | Một báo giá được chọn không còn Submitted | Báo giá của {tên hộ} không còn hiệu lực. Vui lòng chọn lại. |
| ERR-RFQ-13 | Thua một thao tác đồng thời trên cùng yêu cầu | Yêu cầu vừa được cập nhật bởi một thao tác khác. Trạng thái hiện tại: {trạng thái}. |
| ERR-RFQ-14 | Admin hủy yêu cầu mà lý do trống hoặc dưới 10 ký tự | Vui lòng nhập lý do hủy (ít nhất 10 ký tự). |
| ERR-RFQ-15 | Yêu cầu không tồn tại, hoặc người xem không được biết tới (Draft của người khác, yêu cầu bị Admin hủy) | Không tìm thấy yêu cầu. |
| ERR-RFQ-16 | Chốt mà không chọn báo giá nào, hoặc danh sách trùng lặp | Hãy chọn ít nhất 1 báo giá. |
| ERR-RFQ-17 | Phần việc không ở đúng trạng thái nguồn của thao tác, hoặc không thuộc người thao tác | Phần việc đang ở trạng thái {trạng thái} nên không thể thực hiện thao tác này. |
| ERR-RFQ-18 | Báo bàn giao khi chưa gắn lô nào | Cần gắn ít nhất 1 lô sản xuất trước khi báo bàn giao. |
| ERR-RFQ-19 | Gắn lô không thuộc hộ thực hiện | Chỉ gắn được lô của chính xưởng bạn. |
| ERR-RFQ-20 | Phần trăm tiến độ ngoài 0–100, ghi chú quá dài | Tiến độ phải là số nguyên từ 0 đến 100. |
| ERR-RFQ-21 | Gắn / gỡ lô, sửa tiến độ sau khi đã bàn giao | Phần việc đã bàn giao nên không thể thay đổi lô hay tiến độ. |
| ERR-RFQ-22 | Buyer xác nhận phần việc chưa Handed Over | Hộ chưa báo bàn giao phần việc này. |
| ERR-RFQ-23 | Sản phẩm mẫu không tồn tại hoặc không còn công khai | Sản phẩm mẫu không còn khả dụng. Vui lòng chọn sản phẩm khác hoặc bỏ trống. |
| ERR-RFQ-24 | Admin mở chi tiết báo giá / kênh khi yêu cầu còn Sent / Bidding | Chỉ xem được chi tiết báo giá sau khi yêu cầu đã đóng. |
| ERR-RFQ-25 | Xóa yêu cầu không còn ở Draft | Yêu cầu đã đăng không thể xóa. Bạn có thể hủy yêu cầu. |

### 10.11. BID

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-BID-01 | Trường của báo giá sai kiểu, ghi chú quá 1.000 ký tự | Báo giá chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu. |
| ERR-BID-02 | Đơn giá ≤ 0 hoặc vượt giới hạn | Đơn giá phải lớn hơn 0. |
| ERR-BID-03 | Số lượng nhận < 1 hoặc > số lượng yêu cầu | Số lượng nhận phải từ 1 đến {n} chiếc. |
| ERR-BID-04 | Ngày hoàn thành ở quá khứ | Ngày hoàn thành không được ở quá khứ. |
| ERR-BID-05 | Artisan đã có báo giá cho yêu cầu này | Bạn đã có báo giá cho yêu cầu này. Hãy sửa hoặc gửi lại báo giá hiện có. |
| ERR-BID-06 | Gửi mới / gửi lại sau hạn nhận báo giá | Yêu cầu đã hết hạn nhận báo giá. |
| ERR-BID-07 | Gửi, sửa, rút khi yêu cầu đã chốt | Yêu cầu đã chốt. |
| ERR-BID-08 | Gửi, sửa, rút khi yêu cầu đã hủy / hết hạn / chưa đăng | Yêu cầu không còn nhận báo giá. |
| ERR-BID-09 | Báo giá không ở đúng trạng thái nguồn của thao tác | Báo giá đang ở trạng thái {trạng thái} nên không thể thực hiện thao tác này. |
| ERR-BID-10 | Báo giá / kênh không tồn tại hoặc người dùng không được xem | Không tìm thấy báo giá. |
| ERR-BID-11 | Gửi tin vào kênh chỉ đọc | Kênh bàn bạc đã đóng, bạn chỉ còn xem được nội dung. |
| ERR-BID-12 | Tin nhắn rỗng, quá 2.000 ký tự, hoặc quá 3 ảnh | Tin nhắn cần có nội dung (tối đa 2.000 ký tự) hoặc ảnh (tối đa 3 ảnh). |
| ERR-BID-13 | Quá 5 ảnh mẫu | Mỗi báo giá tối đa 5 ảnh mẫu. |
| ERR-BID-14 | Lưu báo giá không có thay đổi so với phiên bản hiệu lực | Báo giá không có thay đổi so với phiên bản hiện tại. |
| ERR-BID-15 | Thua một thao tác đồng thời trên cùng yêu cầu / báo giá | Báo giá vừa được cập nhật ở nơi khác. Vui lòng tải lại để xem trạng thái mới nhất. |

### 10.12. NTF

| Mã | Điều kiện xảy ra | Thông điệp hiển thị |
|---|---|---|
| ERR-NTF-01 | Thông báo không tồn tại hoặc không thuộc người dùng | Không tìm thấy thông báo. |
| ERR-NTF-02 | Đối tượng liên quan của thông báo không còn truy cập được | Nội dung liên quan không còn khả dụng. |

---

## 11. Ma trận truy vết

### 11.1. BR → UC → FR → SCR

| BR | Mức | UC | FR | SCR |
|---|---|---|---|---|
| BR-01 | Must | UC-11, 13, 16, 19, 31, 33 | FR-AUTH-06; FR-SHOW-08, 09, 11; FR-PROD-06, 07; FR-QR-03; FR-MAP-01; FR-NEWS-04; FR-RFQ-06, 07 | SCR-01 … SCR-11 |
| BR-02 | Must | UC-01 | FR-AUTH-01 | SCR-13 |
| BR-03 | Must | UC-02 | FR-AUTH-02, 03, 04 | SCR-12 |
| BR-04 | Must | UC-02 (và mọi UC) | FR-AUTH-05, FR-AUTH-10; mục 6.1 | Tất cả |
| BR-05 | Should | UC-03 | FR-AUTH-07, 08 | SCR-16 |
| BR-06 | Should | UC-07 | FR-ADM-08, 09, 10; FR-BID-12; FR-QR-04 | SCR-39, SCR-12 |
| BR-07 | Đã hủy | UC-03 | FR-AUTH-09 | SCR-18 |
| BR-08 | Must | UC-04 | FR-ADM-01 | SCR-14 |
| BR-09 | Must | UC-05 | FR-ADM-03, 04, 05, 06 | SCR-37, SCR-38 |
| BR-10 | Must | UC-04, UC-05 | FR-ADM-02, FR-AUTH-05 | SCR-19 |
| BR-11 | Should | UC-06 | FR-ADM-07 | SCR-19 |
| BR-12 | Must | UC-04 | FR-ADM-01, 04; FR-AUTH-10 | SCR-14, SCR-38 |
| BR-13 | Must | UC-10 | FR-SHOW-01, 02, 03, 04 | SCR-21 |
| BR-14 | Must | UC-10, UC-11 | FR-SHOW-07, 08 | SCR-21, SCR-03, SCR-15 |
| BR-15 | Must | UC-11 | FR-SHOW-09 | SCR-02 |
| BR-16 | Must | UC-10 | FR-SHOW-05, 06 | SCR-21, SCR-07 |
| BR-17 | Should | UC-10 | FR-SHOW-10 | SCR-21, SCR-03 |
| BR-18 | Must | UC-13 | FR-PROD-01 | SCR-04, SCR-02, SCR-33 |
| BR-19 | Must | UC-12 | FR-PROD-02, 03, 04, 05 | SCR-22, SCR-23 |
| BR-20 | Must | UC-13 | FR-PROD-06 | SCR-04 |
| BR-21 | Must | UC-13 | FR-PROD-07 | SCR-05 |
| BR-22 | Should | UC-13 | FR-PROD-08 | SCR-04 |
| BR-23 | Đã hủy | – | FR-PROD-09 | SCR-46 |
| BR-24 | Must | UC-14 | FR-BATCH-01, 02, 03 | SCR-24, SCR-25 |
| BR-25 | Must | UC-14 | FR-BATCH-04, 05 | SCR-26, SCR-25 |
| BR-26 | Must | UC-14 | FR-BATCH-06, FR-PROD-01 | SCR-26 |
| BR-27 | Must | UC-15 | FR-QR-01, 02 | SCR-25 |
| BR-28 | Must | UC-16 | FR-QR-03, 04 | SCR-06 |
| BR-29 | Should | UC-14 | FR-BATCH-07 | SCR-25, SCR-06 |
| BR-30 | Should | UC-11 | FR-QR-05 | SCR-03, SCR-05 |
| BR-31 | Đã hủy | UC-14 | FR-BATCH-09 | SCR-26 |
| BR-32 | Must | UC-18 | FR-RFQ-01, 02; FR-MEDIA-06 | SCR-33 |
| BR-33 | Should | UC-18 | FR-RFQ-03 | SCR-05, SCR-33 |
| BR-34 | Must | UC-18 | FR-RFQ-04 | SCR-33 |
| BR-35 | Must | UC-18, UC-19 | FR-RFQ-05 | SCR-10, SCR-20 |
| BR-36 | Must | UC-19 | FR-RFQ-06, 07 | SCR-10, SCR-11 |
| BR-37 | Must | UC-21 | FR-BID-01 | SCR-28 |
| BR-38 | Must | UC-22 | FR-BID-02, 03, 04, 05 | SCR-28, SCR-29 |
| BR-39 | Must | UC-23 | FR-BID-06, 05, 08 | SCR-34, SCR-35 |
| BR-40 | Must | UC-20 | FR-RFQ-08, 09 | SCR-33, SCR-34 |
| BR-41 | Must | UC-28 | FR-RFQ-11 | SCR-34, SCR-29 (hiển thị kết quả) |
| BR-42 | Must | UC-35 | FR-RFQ-12, FR-BID-07 | SCR-32, SCR-27 |
| BR-43 | Should | UC-29 | FR-RFQ-10 | SCR-44 |
| BR-44 | Đã hủy | UC-18 | FR-RFQ-26 | SCR-33 |
| BR-45 | Must | UC-24 | FR-BID-09, 10, 08 | SCR-29, SCR-35, SCR-31 |
| BR-46 | Đã hủy | UC-24 | FR-BID-11 | SCR-27, SCR-32, SCR-34 |
| BR-47 | Must | UC-25 | FR-RFQ-13, FR-BID-13 | SCR-34 |
| BR-48 | Must | UC-25 | FR-RFQ-14, 13; mục 5.6 | SCR-34 |
| BR-49 | Must | UC-26 | FR-RFQ-15, 16, 20, 25 | SCR-30, SCR-31, SCR-34 |
| BR-50 | Must | UC-26 | FR-RFQ-17 | SCR-31, SCR-34 |
| BR-51 | Must | UC-26, UC-27 | FR-RFQ-18, 19, 20 | SCR-31, SCR-34 |
| BR-52 | Should | UC-30 | FR-RFQ-22 (ghi: FR-RFQ-21) | SCR-34, SCR-44 |
| BR-53 | Must | UC-30 | FR-RFQ-23, 24 | SCR-43, SCR-44 |
| BR-54 | Must | UC-31 | FR-MAP-01, 05 | SCR-07 |
| BR-55 | Must | UC-31 | FR-MAP-02 | SCR-07 |
| BR-56 | Must | UC-31 | FR-MAP-03, 04 | SCR-07 |
| BR-57 | Must | UC-32 | FR-NEWS-01, 02, 03 | SCR-41, SCR-42 |
| BR-58 | Must | UC-33 | FR-NEWS-04, 05 | SCR-08, SCR-09 |
| BR-59 | Should | UC-32 | FR-NEWS-06 | SCR-41, SCR-08 |
| BR-60 | Đã hủy | UC-32, UC-33 | FR-NEWS-07 | SCR-42, SCR-08, SCR-09 |
| BR-61 | Must | UC-34 | FR-NTF-01, 02, 03; mục 8 | SCR-17 |
| BR-62 | Should | UC-34 | FR-NTF-04 | SCR-17 |
| BR-63 | Đã hủy | – | FR-NTF-05 | – |
| BR-64 | Must | UC-17 | FR-MEDIA-01, 02, 04, 07 | Bộ tải ảnh trong SCR-14, 21, 23, 26, 28, 33, 42 |
| BR-65 | Must | UC-17 | FR-MEDIA-03, 05 | SCR-02, SCR-04, SCR-05, SCR-06 |
| BR-66 | Must | – (xuyên suốt) | FR-MEDIA-09, FR-SHOW-11 | Tất cả |
| BR-67 | Must | UC-09, UC-30 | FR-ADM-12, FR-RFQ-24 | SCR-45, SCR-44 |
| BR-68 | Should | UC-09 | FR-ADM-13 | SCR-45 |
| BR-69 | Đã hủy | – | FR-ADM-14 | SCR-36 |
| BR-70 | Đã hủy | – | FR-ADM-15 | Tất cả |
| BR-71 | Should | UC-08 | FR-ADM-11, FR-AUTH-08 | SCR-40, SCR-16 |

**Kết quả kiểm tra độ phủ:** 71 / 71 BR có ít nhất một FR; 50 / 50 BR mức Must được phủ bởi FR mức Must. Không có BR nào chưa được phủ.

### 11.2. FR xuất phát từ BRULE / NFR (không gắn trực tiếp một BR)

| FR | Căn cứ |
|---|---|
| FR-AUTH-10 | BRULE-01, BRULE-39, AS-27 |
| FR-MEDIA-08 | BRULE-50, BRULE-52, NFR-08 |
| FR-RFQ-20 | BRULE-30 |
| FR-RFQ-21 | BRULE-38, NFR-15, NFR-16 |
| FR-BID-08 | BRULE-46, BRULE-48, BRULE-52 |
| FR-BID-12 | BRULE-07 |
| FR-BID-13 | BRULE-49 |
| FR-ADM-08 | Điều kiện cần của BR-06 |

### 11.3. Tổng hợp số lượng

| Module | Phụ trách | FR hiệu lực | Must | Should | Could | Đã hủy | ERR hiệu lực |
|---|---|:-:|:-:|:-:|:-:|:-:|:-:|
| AUTH | Thắng | 9 | 6 | 3 | 0 | 1 | 12 |
| SYS | Thắng | 0 | 0 | 0 | 0 | 0 | 4 |
| ADM | Thắng | 13 | 7 | 6 | 0 | 2 | 12 |
| NEWS | Thắng | 6 | 5 | 1 | 0 | 1 | 5 |
| MAP | Thắng | 4 | 4 | 0 | 0 | 1 | 2 |
| SHOW | Trí (riêng FR-SHOW-11: Thắng) | 11 | 10 | 1 | 0 | 0 | 10 |
| PROD | Trí | 8 | 7 | 1 | 0 | 1 | 7 |
| BATCH | Trí | 7 | 6 | 1 | 0 | 2 | 10 |
| QR | Trí | 5 | 4 | 1 | 0 | 0 | 2 |
| MEDIA | Trí | 8 | 7 | 1 | 0 | 1 | 9 |
| RFQ | Huy | 25 | 21 | 4 | 0 | 1 | 25 |
| BID | Huy | 12 | 9 | 3 | 0 | 1 | 15 |
| NTF | Thắng | 4 | 3 | 1 | 0 | 1 | 2 |
| **Tổng** | | **112** | **89** | **23** | **0** | **12** | **115** |

Số lượng khác: 35 UC · 44 SCR hiệu lực (2 đã hủy) · 18 NTF · 20 AS-SRS.

FR mức Must theo người phụ trách (v1.2): **Thắng 26 · Trí 33 · Huy 30** (v1.1: Thắng 30 · Trí 35 · Huy 35).

### 11.4. Đối chiếu tiêu chí chấm điểm (thêm ở v1.2)

Tiêu chí lấy từ `00-de-bai.md` (mục "Tiêu chí chấm điểm"). Tiêu chí 5 và 9 thuộc cách xây dựng mã, được xử lý ở bước Design.

| # | Tiêu chí | Hệ số | Đáp ứng trong SRS | Ghi chú |
|:-:|---|:-:|---|---|
| 1 | Chức năng và các features đã cài đặt | 0,35 | 89 FR Must ở mục 4; 23 FR Should làm khi Must đã xong | Ưu tiên kịch bản demo trọn luồng "5.000 quạt in logo" |
| 2 | Thiết kế: logic, dễ sử dụng | 0,1 | Use case mục 3; sitemap 7.6; FR-AUTH-06 (quay lại đúng trang); FR-NTF-03 (thông báo mở đúng trang); NFR-12.1 (lỗi thân thiện); state machine mục 5 | – |
| 3 | Giao diện: responsive, đẹp, hiện đại, có bản sắc thương hiệu | 0,2 | NFR-04 (360–1.920 px); NFR-18.1, NFR-18.2; FR-MEDIA-09; NFR-14 | Chi tiết ở `05-ui-spec.md`. Phần thời gian tiết kiệm được ở v1.2 dồn vào đây |
| 4 | Hiệu năng: fetch / AJAX, không tải lại, backend API, JSON, cập nhật DOM | 0,1 | NFR-19.1, NFR-19.2; FR-MEDIA-03, FR-MEDIA-05 (thumbnail, tải dần); NFR-01.x; phân trang (§4.0) | – |
| 5 | Phong cách lập trình | 0,05 | – | Design: kiến trúc phân lớp, tách giao diện và nghiệp vụ, quy ước mã |
| 6 | Xử lý nhập liệu: kiểm tra hợp thức, tự động điền, gợi ý, chuyển đổi | 0,05 | §4.0 kiểu dữ liệu chung; bảng trường của từng FR; NFR-20.1, NFR-20.2; NFR-09.3 | – |
| 7 | An ninh: xác thực, quản lý phiên, điều khiển truy cập, mã hóa | 0,05 | FR-AUTH-01 … FR-AUTH-05, FR-AUTH-08; mục 6 (phân quyền, dữ liệu kín); FR-MEDIA-08; NFR-06.1 (băm mật khẩu), NFR-06.4 (phiên), NFR-06.5 (kết nối mã hóa); FR-AUTH-03 (Should) | – |
| 8 | Viết lại và / hoặc định tuyến URL | 0,05 | NFR-19.3; sitemap 7.6; FR-SHOW-07 (đường dẫn theo tên hộ); FR-QR-01 | – |
| 9 | Thao tác CSDL hướng đối tượng, độc lập CSDL | 0,05 | – | Design: ORM theo CON-05 của BRD; không viết truy vấn phụ thuộc CSDL ngoài các chỗ cần khóa bản ghi |

---

## 12. Open Issues

**v1.1:** nhóm đã xử lý toàn bộ, xem cột "Quyết định".

| ID | Loại | Vấn đề | SRS hiện xử lý | Cần ai quyết | Hạn | Quyết định (v1.1) |
|---|---|---|---|---|---|---|
| OI-SRS-01 | Lệch trong BRD | Tiêu chí chấp nhận (1) của BR-36 và mô tả BR-01 viết Guest thấy cả mô tả, hạn giao của yêu cầu; trong khi BRULE-57 và chú thích ⁽¹⁾ của BRULE-46 (thêm ở v1.1) quy định Guest chỉ thấy danh sách rút gọn | Theo BRULE-57 (quyết định mới hơn): FR-RFQ-06, FR-RFQ-07, lớp V8 ở mục 6.2. Ca kiểm thử của BR-36 (1) được hiểu là "Buyer khác đã đăng nhập". Đề nghị sửa lời BR-36 ở bản BRD kế tiếp | Nhóm (Huy) | 21/11/2026 | ✅ Theo BRULE-57. Đã sửa lời BR-01 và BR-36 ở BRD v1.2 |
| OI-SRS-02 | Kế thừa từ BRD | OI-03 của BRD còn chờ giảng viên ("giá bán" và phương án dự phòng nút "Đặt nhanh") | SRS chỉ có "giá tham khảo", không có FR cho "Đặt nhanh". Nếu phải làm: thêm FR-RFQ-27 (yêu cầu gửi thẳng tới một hộ), ảnh hưởng FR-RFQ-05, FR-RFQ-06 và mục 6.2 | Nhóm hỏi giảng viên | 18/11/2026 | ✅ **Chốt không bán lẻ.** Chỉ có giá tham khảo. "Đặt nhanh" (FR-RFQ-27) chỉ thêm nếu giảng viên yêu cầu |
| OI-SRS-03 | Thiếu thông tin | Tọa độ tâm làng Chàng Sơn dùng cho BRULE-53 và vị trí mặc định của bản đồ chưa được xác minh | Để là tham số cấu hình (AS-SRS-15); FR-SHOW-05, FR-MAP-01 không ghi cứng giá trị | Thắng | 21/11/2026 | ✅ Giữ là tham số cấu hình; Thắng tra tọa độ trên OpenStreetMap khi seed dữ liệu |
| OI-SRS-04 | Bổ sung so với BRD | BR-35 yêu cầu ghép theo "công đoạn chuyên môn", nhưng BR-32 không có trường nào của yêu cầu mang thông tin công đoạn | Thêm trường tùy chọn "Công đoạn cần gia công" vào yêu cầu (AS-SRS-05, FR-RFQ-01, FR-RFQ-05). Nếu nhóm không đồng ý: bỏ trường, ghép chỉ theo danh mục và sản phẩm mẫu | Nhóm (Huy, Trí) | 21/11/2026 | ✅ Giữ trường tùy chọn "Công đoạn cần gia công" |
| OI-SRS-05 | Thiếu thông tin | BRD quy định side-effect khi khóa Artisan (BRULE-07) nhưng không quy định khi khóa **Buyer** đang có yêu cầu mở hoặc phần việc đang thực hiện | Giữ nguyên mọi bản ghi (AS-SRS-11); Admin muốn gỡ yêu cầu thì dùng FR-RFQ-10 | Nhóm (Thắng, Huy) | 21/11/2026 | ✅ Giữ nguyên bản ghi khi khóa Buyer; Admin hủy yêu cầu bằng FR-RFQ-10 nếu cần |
| OI-SRS-06 | Diễn giải | BR-61 (1) viết mỗi sự kiện làm số chưa đọc "tăng đúng 1", nhưng ST-20 + ST-10 và ST-22 + ST-11 là hai sự kiện của cùng một thao tác, cùng người nhận | Gộp thành 1 thông báo cho mỗi người nhận (AS-SRS-10, bảng gộp ở mục 8). Nếu nhóm muốn tách: sửa FR-NTF-01 | Huy | 21/11/2026 | ✅ Gộp thành 1 thông báo cho mỗi người nhận |
| OI-SRS-07 | Bảo mật | BR-71 nói hộ "nhận mật khẩu ban đầu" nhưng không nêu cách trao | Hệ thống sinh, hiển thị một lần cho Admin để trao trực tiếp (AS-SRS-13). Hệ quả: Admin biết mật khẩu cho tới khi hộ đổi ở lần đăng nhập đầu | Thắng | 21/11/2026 | ✅ Giữ cách hệ thống sinh, hiển thị một lần. Bổ sung: chưa đổi mật khẩu thì không gửi được báo giá; audit log ghi lần đổi mật khẩu đầu (FR-ADM-11) |
| OI-SRS-08 | Quy ước | `CLAUDE.md` không có mã module cho lỗi dùng chung (không tìm thấy, quá tần suất, lỗi hệ thống) | Đặt vào nhóm `9x` của AUTH (AS-SRS-17 bản 1.0). Nếu nhóm muốn mã module riêng thì cần cập nhật `CLAUDE.md` trước | Thắng | 21/11/2026 | ✅ Dùng mã module riêng `SYS`: ERR-SYS-01 … 04 (thay ERR-AUTH-90 … 93). Đã thêm vào `CLAUDE.md` |
| OI-SRS-09 | Ưu tiên | BRD gắn BRULE-38 (ghi lịch sử trạng thái) với BR-52 mức Should, nhưng NFR-15, NFR-16 và kiểm thử state machine cần lịch sử | Tách: **ghi** lịch sử là Must (FR-RFQ-21); **hiển thị** là Should (FR-RFQ-22) | Huy | 21/11/2026 | ✅ Ghi lịch sử là Must, hiển thị là Should |
| OI-SRS-10 | Diễn giải | BRULE-19 viết hạn nhận báo giá "cách thời điểm đăng từ 1 đến 30 ngày" nhưng không nói hạn là ngày hay ngày giờ | Hạn là ngày lịch, hiệu lực đến 23:59:59 giờ Việt Nam (AS-SRS-04) | Huy | 21/11/2026 | ✅ Hạn là ngày lịch, hiệu lực đến 23:59:59 giờ Việt Nam |
| OI-SRS-11 | Bổ sung so với BRD | BRD §7.7 nhắc "tin nháp" nhưng mô hình dữ liệu §10 không có trạng thái cho tin tức | Thêm trạng thái Nháp / Đã đăng (AS-SRS-09). Nếu muốn giản lược: bỏ Nháp, tin tạo ra là đăng ngay | Thắng | 21/11/2026 | ✅ Giữ trạng thái Nháp / Đã đăng |
| OI-SRS-12 | Khối lượng | 100 FR mức Must cho 3 người trong tuần 2–3 (khoảng 14 ngày làm việc mỗi người): Thắng 26, Trí 36, Huy 38. Mỗi FR ≤ 1 ngày nhưng tổng của Trí và Huy vượt số ngày | Nhiều FR Must nhỏ hơn nửa ngày (FR chỉ đọc, FR quy tắc). Đề nghị bước Tasks ước lượng lại; thứ tự cắt giảm theo RISK-01. Ứng viên rút gọn: FR-MAP-05, FR-SHOW-11 (bản tối thiểu), FR-RFQ-22, FR-BID-11 | Cả nhóm | 21/11/2026 | ✅ Chia lại việc thay vì cắt: module NTF (Huy → Thắng), FR-SHOW-11 (Trí → Thắng). Must: Thắng 30 · Trí 35 · Huy 35. Bước Tasks ước lượng lại |
| OI-SRS-13 | Bổ sung so với BRD | SRS thêm các ràng buộc không có trong BRD: sản phẩm chỉ hiện công khai khi showroom đã công khai (AS-SRS-19); lô không tạo được cho sản phẩm Nháp (AS-SRS-07); showroom không tự ẩn được (AS-SRS-14) | Áp dụng như giả định; không mâu thuẫn BR nào | Trí | 21/11/2026 | ✅ Chấp nhận cả 3 ràng buộc |
