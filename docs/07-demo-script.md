# 07 – Kịch bản demo K1 … K8

| Mục | Giá trị |
|---|---|
| Task | TASK-SYS-08 (Thắng chủ trì, cả nhóm) |
| Căn cứ | `04-design.md` §12.1 (seed), §12.2 (K1 … K8); RISK-08; M4 (10/12), M5 (12/12) |
| Phiên bản | 0.9 Draft, 24/12/2026: §5.4 in QR theo cổng cố định trên GitHub Pages; §5.2 thêm bước làm mới hạn báo giá trước ngày vấn đáp (hạn trong seed chỉ dài 14 ngày). 0.8 Draft, 24/12/2026: §5.1 thay số ước tính bằng thời gian đo ở lượt diễn tập K1 … K8 ngày 24/12 (script tự động trên `main` + #222 … #229), kèm chỗ phải chờ và chỗ dễ bấm nhầm; §3 thêm dòng 24/12; §5.3 mức 3 thêm bộ ảnh dự phòng 81 trang; K1 bước 5 ghi kết quả đo (danh bạ, bản đồ cập nhật ngay); cảnh báo reseed sau khi diễn tập K1 (#243). 0.7 Draft, 23/12/2026: thêm §5 checklist ngày vấn đáp: thời lượng từng kịch bản (ước tính, tổng 15 phút, xen K5 trước bước chốt của K3), việc cần làm trước giờ vào phòng (khôi phục bản lưu `k6`, làm ấm cache trang lô K2, chạy sẵn test K4 / K8), ba mức xử lý khi mất mạng, cách in QR cho K2. 0.6 Draft, 23/12/2026: rà K1 … K8 theo giao diện sau đợt UX 35–42 (#203 … #213), ghi đúng tên nút và tiêu đề màn hình (K1 hàng chờ có chip và phím J / K, K2 nút "Tải ảnh QR (PNG)", K3 "Bến sông phần việc" và khối chỉ đọc sau khi chốt, K6 khối hủy vi phạm gập ở cuối trang, K7 sổ tài khoản). 0.5 Draft, 23/12/2026: chuẩn bị vấn đáp 14/01/2027. Sửa K1 bước 4 theo "Quạt hoàn thiện showroom" (#206), K3 thêm "Quạt báo giá"; thêm §2.9 các điểm nhấn giao diện sau 12/12; ghi kết quả tổng duyệt 10/12 vào §3; §4 thêm sự cố khi chưa có VPS. Lộ trình trả lời theo tiêu chí chấm ở `08-van-dap.md`. 0.4 Draft, 12/12/2026: thêm §1.4 bảng "Đổi vai" và màn hình tự cập nhật. 0.3 Draft, 02/12/2026: sửa K4 (đủ 4 file test, lệnh chạy và kết quả theo từng cặp), K6 bước 2 (tự tải báo giá đã đóng), K8 (tách phần UI chuyển `Expired` + `NTF-10` và bằng chứng API/test cho lỗi quá hạn) theo review của Huy |
| Người đọc | Cả nhóm, khi chạy thử 29–30/11, diễn tập 12/12 và vấn đáp 14/01/2027 |

## 1. Chuẩn bị chung

### 1.1. Máy và vai

| Máy | Vai | Đăng nhập | Ai cầm |
|---|---|---|---|
| Laptop 1 | Buyer | `buyer1@demo.vcraft.vn` | Huy |
| Laptop 2 | Artisan (hộ A, B, C đổi bằng cửa sổ ẩn danh) | xem §1.2 | Trí |
| Laptop 3 | Admin, chiếu màn hình chính | `admin1@vcraft.local` | Thắng |
| 2 điện thoại (Android + iPhone) | Guest quét QR | – | bất kỳ |

Mỗi vai một trình duyệt hoặc cửa sổ ẩn danh riêng, vì cookie phiên `vc_rt` dùng chung theo tên miền.

### 1.2. Tài khoản demo

Mật khẩu Artisan, Buyer: `ChangSonDemo3306!`. Mật khẩu Admin: `admin2026`, hoặc giá trị `SEED_ADMIN_PASSWORD` đã đặt trên VPS. Danh sách đầy đủ ở `README.md` mục "Tài khoản demo sau khi seed".

| Vai trong kịch bản | Email | Trạng thái sau seed |
|---|---|---|
| Hộ A | `quat-chang-son@demo.vcraft.vn` | Đã duyệt, showroom công khai, có lô K2 |
| Hộ B | `quat-tu-tam@demo.vcraft.vn` | Đã duyệt, showroom công khai |
| Hộ C | `quat-nghe-thuat-duong-van-doan@demo.vcraft.vn` | Đã duyệt, showroom công khai |
| Hộ bị khóa ở K7 | `xuong-quat-hoa-an@demo.vcraft.vn` | Xưởng **hư cấu** "Xưởng quạt Hòa An" (#104, #109): đã duyệt, showroom công khai, 1 lô. Không khóa xưởng thật nào trước người chấm, vì nhóm chỉ xin phép dùng ảnh và thông tin |
| Hộ mới ở K1 | `artisan-cho1@demo.vcraft.vn` | Hồ sơ Chờ duyệt, nộp hôm nay |
| Buyer chính | `buyer1@demo.vcraft.vn` | Hoạt động |
| Buyer khác ở K5 | `buyer2@demo.vcraft.vn` | Hoạt động |

Dữ liệu RFQ do seed của TASK-RFQ-12 (Huy) tạo, đã có trên `main` (#108, #111, #113, #146). `buyer1` là chủ cả 26 yêu cầu. Các yêu cầu dùng trong kịch bản (tìm theo tiêu đề):

| Kịch bản | Tiêu đề yêu cầu | Trạng thái sau seed |
|---|---|---|
| K3, K5 | "Đặt 5.000 quạt giấy Chàng Sơn cho hội nghị" | Bidding, 3 báo giá: A 3.000, B 2.000, C 1.000 |
| K6 bước 2 | "Quạt in logo cho hội nghị khách hàng" | Accepted |
| K7 bước 4 | "Quạt vẽ phong cảnh làm quà lưu niệm du lịch" | Bidding, có báo giá Submitted của Hòa An (yêu cầu thứ hai có báo giá của Hòa An cũng ở Bidding) |
| K7 | "Quạt múa cho chương trình biểu diễn Tết" | In Production, có 1 phần việc của Hòa An |
| K8 | "Quạt trang trí treo tường cho chuỗi nhà hàng" | Sent, hạn nhận báo giá là hôm qua (`bidClosesAt` = thời điểm seed; lần mở chi tiết hoặc job 5 phút chuyển sang Expired) |

Seed lại (`npm run seed`) đặt lại các yêu cầu này về trạng thái ban đầu và không xóa yêu cầu do người dùng tạo; `demo-restore` khôi phục nguyên bản lưu (kể cả mốc thời gian lúc chụp snapshot).

### 1.3. Trước mỗi lần chạy

1. Đưa dữ liệu về trạng thái ban đầu: `bash deploy/demo-restore.sh` trên VPS, hoặc `.\deploy\demo-restore.ps1` trên laptop. Mất khoảng 20 giây (NFR-11).
2. `curl -fsS https://<tên miền hoặc link tunnel>/api/v1/health` trả `{"status":"ok","db":true,"redis":true}`.
3. Đăng nhập sẵn 3 vai. Mở sẵn DevTools, thẻ Network trên laptop 3 (dùng cho K5).
4. Tắt thông báo hệ điều hành, đặt độ phóng to trình duyệt 100 %.

**Không** chạy `npm run seed` trên một DB mới tinh sau khi đã in QR: mã lô được sinh ngẫu nhiên ở lần seed đầu, nên DB mới sẽ có mã khác và QR đã in thành vô hiệu. Seed lại trên DB cũ thì vẫn giữ mã. Bản lưu `initial` cũng giữ mã.

### 1.4. Chạy qua LAN (khi chưa có VPS)

Một laptop chạy `docker compose -f docker-compose.prod.yml up -d` với `NGINX_MODE=http`, `COOKIE_SECURE=false`, `PUBLIC_BASE_URL=http://<IP LAN>`. Các máy còn lại mở `http://<IP LAN>`. Không in QR từ cấu hình này, vì URL trong QR sẽ là IP LAN.

### 1.5. Bảng "Đổi vai" và màn hình tự cập nhật (tùy chọn)

- **Đổi vai trên một máy:** build hoặc chạy web với `VITE_DEMO_PASSWORD='ChangSonDemo3306!'` (thêm `VITE_DEMO_ADMIN_PASSWORD` nếu muốn có Admin). Mép trái màn hình hiện thẻ "Đổi vai". Chạm một vai, hoặc bấm Alt+1 … Alt+7 (Khách, Buyer 1, Buyer 2, Hộ A, Hộ B, Hộ chờ duyệt, Admin), thì trang **giữ nguyên** và chỉ đổi người xem. Cách này dùng để cho thấy cùng một yêu cầu dưới góc nhìn V1 … V8 (SRS §6.2). Bản thật không đặt biến này nên không có mã của bảng. **Lưu ý:** biến `VITE_*` được nhúng thẳng vào bundle JS, ai mở bundle cũng đọc được. Mật khẩu member đã công khai trong README nên không sao, nhưng **không bao giờ đặt `VITE_DEMO_ADMIN_PASSWORD` khi build bản chạy trên VPS công khai**, nếu không thì ai cũng có quyền Admin. Nháp yêu cầu báo giá lưu theo từng tài khoản (`rfq-new:<id>`), nên đổi vai không thấy nháp của người khác; phím Alt+số không chạy khi đang gõ trong ô nhập.
- **Tự cập nhật (tiêu chí "không tải lại"):** trang quản lý yêu cầu của Buyer (8 giây), trang chi tiết trên sàn (10 giây), kênh bàn bạc (6 giây), "Báo giá của tôi" và phần việc của hộ (15 giây) tự lấy dữ liệu mới khi tab đang mở, có nhãn "Tự cập nhật" và thông báo ngắn khi có báo giá mới, sửa giá, rút giá, được chọn hoặc đã nhận hàng. Gợi ý trình diễn K3: Laptop 1 mở trang quản lý yêu cầu, Laptop 2 gửi báo giá, màn hình Buyer hiện phong bì mới mà không ai bấm tải lại.

## 2. Kịch bản

Thứ tự trình bày đề xuất: K2 → K1 → K3 → K5 → K4 → K6 → K7 → K8 (khoảng 15 phút). K2 mở màn vì là điểm khác biệt của sản phẩm. K7 làm gần cuối vì thay đổi dữ liệu nhiều nhất.

### K1 · Hộ mới lên sàn (BO-01, A1 → A3)

| Bước | Ai | Màn hình | Thao tác | Kết quả cần chỉ ra |
|---|---|---|---|---|
| 1 | Admin | `/quan-tri` (SCR-36) → `/quan-tri/ho-so` (SCR-37) | Trên "Sân đình", ô "Hồ sơ chờ duyệt", bấm **Mở hàng chờ duyệt**. Ở hàng chờ, bấm chip **Chờ duyệt**, rồi bấm `J` / `K` để chọn và `Enter` để mở hồ sơ `artisan-cho1` (nhãn "Nộp hôm nay") | Ô việc ghi 4 hồ sơ và hồ sơ chờ lâu nhất 6 ngày (tô son vì ≥ 3 ngày). Hàng chờ có 4 hồ sơ; 1 hồ sơ mang nhãn "Nộp lại" (lần 3) |
| 2 | Admin | `/quan-tri/ho-so/:profileId` (SCR-38, "Chi tiết hồ sơ xét duyệt") | Xem CCCD đầy đủ, khối "Ảnh xưởng", lịch sử "Lần nộp", bấm **Duyệt** → hộp thoại "Duyệt hồ sơ" → xác nhận | Hồ sơ chuyển Đã duyệt. Audit log có dòng `PROFILE_APPROVE`; "Sổ bộ gần đây" ở SCR-36 có dòng mới đóng triện "Ấn" |
| 3 | Hộ mới | SCR-19 → `/thong-bao` (SCR-17) | Nếu đã mở sẵn trang "Lá đơn vào phường nghề" của `artisan-cho1` trước bước 2: bấm **Xem lại kết quả**, phiên được làm mới và chuyển sang `/xuong`. Nếu chưa: đăng nhập `artisan-cho1`. Sau đó mở chuông thông báo | Có thông báo NTF-16 "Hồ sơ của bạn đã được duyệt". Gợi ý: mở SCR-19 trước bước 2 để thấy lá đơn đang ở bước "Làng xét đơn" |
| 4 | Hộ mới | `/xuong/showroom` (SCR-21) | Thẻ **Hồ sơ xưởng**: viết câu chuyện làm nghề, tải ảnh bìa. Thẻ **Vị trí & giờ mở cửa**: chọn điểm trên bản đồ, đặt giờ mở cửa. Thẻ **Thư viện ảnh**: thêm 2 ảnh (tùy chọn). Ảnh lấy ở `apps/api/prisma/seed/assets/showroom/04-qcs-51.jpg`, `05-qcs-52.jpg`, `06-qcs-53.jpg` (chưa xưởng nào trong seed dùng), chép sẵn vào laptop 2. Bấm **Công khai** | Trước khi điền: thẻ "Quạt hoàn thiện showroom" có 12 nan, 5 nan bắt buộc lấy từ `missingForPublish` do máy chủ tính (ảnh bìa, câu chuyện, tọa độ…, BRULE-09) còn trống, nút Công khai bị tắt. Bấm từng mục dưới quạt để nhảy tới thẻ tương ứng; thẻ "Khách sẽ thấy" cập nhật sau mỗi lần lưu. Đủ 5 nan bắt buộc thì công khai được và nhận slug (7 nan còn lại chỉ là gợi ý). Danh sách "Thông tin còn thiếu" chỉ hiện khi máy chủ từ chối (ERR-SHOW-02) |
| 5 | Guest | `/showroom`, `/ban-do` | Tải lại danh bạ, bản đồ | Hộ mới có trong danh bạ và có pin. Theo thiết kế có thể chờ tối đa 60 giây cache; lượt đo 24/12 thấy ngay khi tải lại |

Dữ liệu: có sẵn. Muốn thể hiện cả bước đăng ký thì dùng `/dang-ky/nghe-nhan` (SCR-14) với CCCD giả `000000999999` và 1 ảnh xưởng (một trong 3 ảnh ở bước 4).

### K2 · Truy xuất nguồn gốc (BO-02, NFR-01.2)

| Bước | Ai | Màn hình | Thao tác | Kết quả cần chỉ ra |
|---|---|---|---|---|
| 1 | Hộ A | `/xuong/lo` (SCR-24, "Sân phơi quạt") → `/xuong/lo/:batchId` (SCR-25) | Chạm quạt của lô 9 mốc trên sân phơi. Ở trang lô, bấm **Tải ảnh QR (PNG)**; muốn in tem thì dùng **Tem treo cán quạt** (A4, QR 2 / 3 / 4 cm) | Ảnh QR tải về, in được cỡ 2 × 2 cm. Nhật ký trên trang xưởng dùng ảnh nhỏ cạnh mô tả (#209), trang công khai vẫn dùng ảnh lớn |
| 2 | Guest | Điện thoại | Quét QR đã in sẵn | Mở `/lo/:code` (SCR-06) trong ≤ 3 giây trên 4G |
| 3 | Guest | `/lo/:code` | Cuộn qua 9 mốc, mỗi mốc 2 ảnh. Nếu còn thời gian: **In phiếu nguồn gốc**, **Thiệp khoe lô**, **Chia sẻ lô này**, **Lưu mã QR** | Có tên hộ, sản phẩm, link về showroom |

Dữ liệu: có sẵn. URL lô K2 được in ra ở dòng `[seed] K2 trace URL:` khi seed. Tạo trang in QR (cỡ 2 / 2,5 / 3 cm, kèm vạch 100 mm để kiểm tỉ lệ): `node tools/demo/print-qr.mjs <URL công khai> --out qr-k2.html`, mở file bằng trình duyệt và in 100 %. Script báo lỗi nếu API chưa đặt `PUBLIC_BASE_URL` theo URL đó; dùng quick tunnel thì mỗi lần đổi link phải in lại. **In QR trên VPS thật trước 10/12 (M4)** và quét bằng cả 2 điện thoại. Ghi kết quả vào §3.

### K3 · Chia đơn cho nhiều hộ (BO-03, FR-RFQ-13 … 20)

| Bước | Ai | Màn hình | Thao tác | Kết quả cần chỉ ra |
|---|---|---|---|---|
| 1 | Buyer | `/mua-si/yeu-cau/:requestId` (SCR-34) | Mở yêu cầu "Đặt 5.000 quạt giấy Chàng Sơn cho hội nghị" (Bidding) | Bảng so sánh: A 3.000, B 2.000, C 1.000. "Quạt báo giá": mỗi báo giá một nan, chạm nan để chọn, viền vàng theo tổng số lượng đã chọn |
| 2 | Buyer | SCR-34 | Chỉ chọn A, bấm **Chốt báo giá** | Bị từ chối ERR-RFQ-10 (tổng 3.000 < 5.000), không có gì thay đổi |
| 3 | Buyer | SCR-34 | Chọn A + B, bấm **Chốt báo giá** → hộp xác nhận "Chốt 2 báo giá với tổng 5.000 chiếc?" → **Chốt báo giá** | Dấu son "Đã chốt". Yêu cầu Accepted, C Rejected, sinh 2 phần việc. Khối báo giá thành "Các báo giá đã nhận" chỉ đọc (không còn cột chọn); tóm tắt hiện "Hạn giao hàng" |
| 4 | Hộ A, B | `/xuong/phan-viec` (SCR-30) → `/xuong/phan-viec/:allotmentId` (SCR-31) | Trên "Bến sông phần việc", chạm bến Awarded rồi mở phần việc (tiêu đề trang là tên yêu cầu). Bấm **Bắt đầu sản xuất**. Ở **Cập nhật tiến độ**, kéo quạt hoặc chạm chip 25 / 50 / 75 / 100 %, bấm **Lưu tiến độ**. **Gắn lô**, rồi điền khối **Báo bàn giao** và bấm **Báo bàn giao** | Thuyền trên sông đi sang bến kế tiếp. Yêu cầu chuyển In Production đúng 1 lần. Báo bàn giao xong có dấu son "Đã bàn giao" |
| 5 | Buyer | SCR-34 | Bấm **Xác nhận đã nhận hàng** ở từng phần việc → xác nhận "Xác nhận đã nhận … chiếc từ xưởng …?" | Yêu cầu Delivered. Lịch sử trạng thái đủ các bước (hiện 6 mốc mới nhất, bấm "Xem n mốc trước đó" để mở thêm) |

Dữ liệu: có sẵn trong seed (yêu cầu "Đặt 5.000 quạt giấy Chàng Sơn cho hội nghị"). Huy đã chạy PASS từ Draft đến Delivered ngày 28/11. Sau K3 chạy `demo-restore` nếu còn làm K5 trên cùng yêu cầu.

### K4 · Đồng thời (BO-03 (b), SRS §5.6, design §5)

| Bước | Ai | Thao tác | Kết quả cần chỉ ra |
|---|---|---|---|
| 1 | Thắng | Mở các file test đồng thời của TASK-RFQ-14 (11 cặp xung đột SRS §5.6, mỗi cặp lặp 20 lượt, phần lớn bắn trực tiếp bằng `Promise.all` — cặp 1 và 8 giữ khóa qua `withRequestLock` rồi thả đồng thời, không gọi `test/race.ts`), chỉ ví dụ cặp 1 ("Chốt" vs "Sửa giá") | Giải thích `SELECT … FOR UPDATE` trên yêu cầu và cột `version`. Kết quả theo từng nhóm cặp: các cặp loại trừ (1, 2, 4, 5, 6, 7, 8, 11) chỉ một bên hoặc một chuyển trạng thái thắng (ví dụ cặp 1: `ERR-RFQ-11` / `ERR-BID-07`); cặp 3 (Chốt vs Gửi lại) có thể cả hai thành công nếu gửi lại trước khi chốt (báo giá gửi lại thành `Rejected`), hoặc gửi lại nhận `ERR-BID-07`; cặp 9 (hai báo giá đầu tiên) và cặp 10 (hai hộ cùng bắt đầu sản xuất) mong đợi **cả hai đều thành công**, nhưng chuyển trạng thái chung (`ST-03`, `ST-10`) chỉ ghi đúng 1 lần |
| 2 | Thắng | Từ thư mục gốc chạy đủ 4 file: `npm test -w apps/api -- src/modules/rfq/rfq.accept.int.test.ts src/modules/rfq/rfq.int.test.ts src/modules/bid/bid.int.test.ts src/modules/rfq/rfq.allotments.int.test.ts` (cần DB test), hoặc mở lần chạy CI gần nhất | Toàn bộ PASS (11 cặp × 20 lượt = 220 lượt). Mỗi ca kiểm tra các bất biến tương ứng về trạng thái / `StatusHistory`, phiên bản báo giá (`BidVersion`), `bidCount`, phần việc (`Allotment`), hoặc thông báo (`Notification`) |

Phân bố 11 cặp xung đột (TASK-RFQ-14, 220/220 PASS, Huy, 26/11): cặp 1–6 ở `rfq.accept.int.test.ts`; cặp 7 và 9 ở `bid.int.test.ts`; cặp 8 ở `rfq.int.test.ts`; cặp 10–11 ở `rfq.allotments.int.test.ts` (lọc riêng `rfq.accept` chỉ chạy cặp 1–6). Không có script bấm trực tiếp trên giao diện, vì hai thao tác bằng tay không đủ đồng thời. Chạy trước bộ 4 file trên laptop 3 để khỏi đợi lúc demo.

### K5 · Báo giá kín (NFR-08.1, SRS §6.2)

| Bước | Ai | Thao tác | Kết quả cần chỉ ra |
|---|---|---|---|
| 1 | Hộ C | Mở yêu cầu K3 trên sàn | Chỉ thấy báo giá của mình, không thấy giá hay tên hộ A, B |
| 2 | `buyer2` | Mở cùng yêu cầu | Không thấy báo giá nào, không thấy tên `buyer1` |
| 3 | Guest | Mở `/san-yeu-cau` | Chỉ thấy danh sách rút gọn, không có mô tả và hạn giao |
| 4 | Thắng | DevTools → Network → phản hồi JSON của bước 1 | Trường ngoài quyền **không có trong JSON**, chứ không chỉ bị ẩn trên giao diện |

Dữ liệu: dùng yêu cầu 5.000 chiếc của K3 khi còn Bidding (thứ tự trình bày đã đặt K5 sau K3, nên `demo-restore` sau K3 hoặc làm K5 trước bước 3 của K3). Hộ C là `quat-nghe-thuat-duong-van-doan`, có báo giá 1.000 chiếc trên yêu cầu này.

### K6 · Công bằng của Admin (BRULE-51, design §4.3)

| Bước | Ai | Màn hình | Thao tác | Kết quả cần chỉ ra |
|---|---|---|---|---|
| 1 | Admin | `/quan-tri/dieu-phoi` (SCR-43) | Xem yêu cầu đang Bidding | Chỉ có **số** báo giá, không có giá, không có nút chọn hộ |
| 2 | Admin | `/quan-tri/dieu-phoi/:requestId` (SCR-44) | Mở yêu cầu đã chốt ("Quạt in logo cho hội nghị khách hàng"), xem báo giá đã đóng | Mục "Báo giá và phần việc đã đóng" tự tải ở chế độ chỉ đọc (không có bước xác nhận trên UI); API tự ghi `RFQ_VIEW_CLOSED_BIDS` trước khi trả dữ liệu |
| 3 | Admin | `/quan-tri/nhat-ky` (SCR-45) | Lọc hành động | Có dòng `RFQ_VIEW_CLOSED_BIDS` ghi trước khi đọc |
| 4 | Admin | SCR-44 | Cuộn xuống cuối trang, mở khối **Hủy yêu cầu vi phạm** (đang gập), nhập lý do, bấm nút màu đỏ | Yêu cầu biến khỏi sàn; audit `RFQ_CANCEL_VIOLATION`; "Sổ bộ gần đây" ở SCR-36 có triện "Bác" |

Dữ liệu: yêu cầu đã chốt có sẵn ("Quạt in logo cho hội nghị khách hàng"). Seed không có yêu cầu vi phạm: trước buổi demo cho `buyer2` tạo và đăng một yêu cầu có tiêu đề vi phạm, rồi chụp bản lưu riêng (`demo-snapshot.sh k6`).

### K7 · Khóa hộ (FR-ADM-09, ST-14 biến thể)

| Bước | Ai | Màn hình | Thao tác | Kết quả cần chỉ ra |
|---|---|---|---|---|
| 1 | Admin | `/quan-tri/tai-khoan` (SCR-39) | Tìm `xuong-quat-hoa-an` trong sổ tài khoản (ô tìm kiếm → **Tìm kiếm**), bấm **Khóa** cỡ nhỏ ở cuối dòng, nhập "Lý do khóa", bấm **Xác nhận khóa** | Dòng tài khoản ghi Bị khóa, "Lý do khóa" hiện ngay dưới dòng |
| 2 | Hộ đó | bất kỳ trang nào | Thao tác tiếp trên phiên cũ | Bị đăng xuất; đăng nhập lại báo tài khoản bị khóa kèm lý do |
| 3 | Guest | `/showroom`, `/ban-do` | Tải lại | Showroom và pin biến mất |
| 4 | Buyer | SCR-34 của yêu cầu hộ này đã báo giá ("Quạt vẽ phong cảnh làm quà lưu niệm du lịch") | Xem bảng so sánh | Báo giá của hộ có nhãn "Đã rút" (Withdrawn) |
| 5 | Guest | `/lo/:code` của lô K7 | Mở URL ở dòng `[seed] K7 trace URL:` | Trang vẫn mở, có nhãn "Hộ đang tạm ngừng hoạt động" |
| 6 | Admin | SCR-39 | Bấm **Mở khóa** trên dòng đó, nhập "Ghi chú mở khóa", bấm **Xác nhận mở khóa** | Tài khoản ACTIVE trở lại; báo giá đã rút **không** tự khôi phục |

Dữ liệu: có sẵn. Showroom và lô K7 từ #104, #109; 2 báo giá Submitted và 1 phần việc của Hòa An từ seed RFQ-12. Phần việc đang sản xuất được giữ nguyên khi khóa. Huy đã chạy PASS ngày 28/11; chưa đo phiên cũ bị từ chối sau bao lâu, nên đo ở lần chạy thử. Khôi phục bản lưu sau K7 nếu còn chạy tiếp.

### K8 · Hết hạn (ADR-04, FR-RFQ-11)

| Bước | Ai | Thao tác | Kết quả cần chỉ ra |
|---|---|---|---|
| 1 | Hộ B (hoặc `buyer1`) | Sau `demo-restore`, mở chi tiết yêu cầu "Quạt trang trí treo tường cho chuỗi nhà hàng" (`sent-4`, hạn nhận báo giá là hôm qua, `bidClosesAt` đã qua từ lúc seed) trên `/san-yeu-cau/:requestId` hoặc `/mua-si/yeu-cau/:requestId` | Yêu cầu chuyển sang **Hết hạn** (`EXPIRED`, `ST-07`) ngay khi mở chi tiết (qua `applyReadExpiry`) hoặc đã được job 5 phút chuyển trước đó; giao diện không hiện nút **Gửi báo giá** vì đã quá `bidClosesAt` |
| 2 | `buyer1` | Mở `/thong-bao` (SCR-17) | Có thông báo `NTF-10` ("Yêu cầu Quạt trang trí treo tường cho chuỗi nhà hàng đã hết hạn"); lịch sử trạng thái có dòng `ST-07` |
| 3 | Thắng | Trình bày bằng chứng API / test cho lỗi từ chối quá hạn và job 5 phút: chạy `npm test -w apps/api -- src/modules/rfq/rfq.state.int.test.ts src/jobs/expireQuoteRequests.int.test.ts src/modules/bid/bid.int.test.ts` (hoặc mở lần chạy CI gần nhất) | `bid.int.test.ts` xác nhận gửi báo giá sau hạn bị từ chối `ERR-BID-06` và chuyển `EXPIRED`, sửa báo giá sau 7 ngày bị `ERR-BID-08`; `rfq.state.int.test.ts` xác nhận mốc 00:00 giờ VN và commit `EXPIRED` + `NTF-10` trước khi trả `ERR-RFQ-08`; `expireQuoteRequests.int.test.ts` xác nhận job 5 phút xử lý `ST-07`/`ST-08`, bỏ qua bản ghi đang khóa (`skipLocked`) và không nhân đôi `NTF-10` |

Dữ liệu: fixture `sent-4` ("Quạt trang trí treo tường cho chuỗi nhà hàng") được seed ở trạng thái `SENT` với `bidDeadline` là hôm qua và `bidClosesAt` bằng thời điểm seed, nên ngay sau khi seed thì `bidClosesAt` đã qua và UI không còn nút **Gửi báo giá** (bước bấm gửi báo giá trên UI để nhận lỗi hết hạn không diễn tập được với fixture hiện tại). Lưu ý `demo-restore` khôi phục nguyên bản lưu, không tính lại hạn, nên `sent-4` giữ trạng thái `SENT` quá hạn cho tới lần mở chi tiết đầu tiên hoặc lần chạy kế tiếp của job 5 phút.

### 2.9. Điểm nhấn giao diện sau 12/12 (lướt qua nếu còn thời gian, mỗi mục ≤ 30 giây)

Dùng khi giảng viên hỏi về tiêu chí "giao diện có bản sắc" (0,2). Tất cả đã có trên `main`.

| Màn hình | Điểm cần chỉ | PR |
|---|---|---|
| `/` (SCR-01) | Quạt lớn đầu trang mở ra theo cuộn chuột; hoạt cảnh "Chín công đoạn" làm quạt | #184 |
| `/treo-thu` (SCR-04 phụ) | "Treo thử quạt": chọn mẫu trong sổ mẫu, treo lên tường để Buyer hình dung trước khi đặt sỉ | #189 |
| `/lo/:code` (SCR-06) | Nút "In phiếu nguồn gốc" (tờ A5 có QR và dấu vân tay SHA-256 của nhật ký), "Thiệp khoe lô" 1080 × 1350 để chia sẻ | #186, #191 |
| `/showroom/:slug` (SCR-03) | "Tải catalogue sỉ": in các trang A4 (bìa lá quạt, 9 mẫu mỗi trang, QR về showroom) | #187 |
| `/xuong/lo/:batchId/moc/moi` (SCR-26) | Chụp ảnh trước, "Kể cho máy ghi" (đọc để nhập nội dung mốc) | #190, #207 |
| `/mua-si/yeu-cau/moi` (SCR-33) | Form yêu cầu dạng phiếu đặt hàng, xem trước ngay trên bảng sàn | #195 |
| `/xuong/bao-gia/:bidId` (SCR-29) | "Bàn trà": tin nhắn giữa Buyer và từng hộ, tự cập nhật 6 giây | #188 |
| `/san-yeu-cau/:requestId/bao-gia` (SCR-28) | Xem trước thư báo giá, thước ngân sách | #210 |
| Khu làm việc | Màu riêng cho khu Buyer / Artisan / Admin, thẻ có màu theo trạng thái | #194, #199 |

## 3. Nhật ký chạy thử

| Ngày | Môi trường | Kịch bản | Kết quả | Lỗi / chỗ trống (ghi kèm ID, chép sang `context.md` §8) |
|---|---|---|---|---|
| 28/11 | Laptop Huy | K3, K7 | PASS | K7: chưa đo thời gian phiên cũ bị từ chối |
| 29–30/11 | LAN | K1 … K8 | | |
| 03/12 | Cloudflare Tunnel tạm (laptop Thắng) | K2: quét QR in 2 cm bằng 2 iPhone và 1 Android | PASS một phần (Trí): quét mở đúng trang | Lô `CS-3NTS9-6QWCG`; cả ba mở đúng SCR-06 (Android: Samsung Internet tự bật giao diện tối, vẫn đọc rõ). Bấm giờ (video iPhone, Chrome đang tắt, Wi-Fi): quét tới nội dung 5,0 s, **vượt 3 s**; tải trang 2,1 s, còn lại là Chrome khởi động lạnh. Lần 2 Chrome mở sẵn: 4,1 s, vẫn vượt; tải trang 1,8 s, 2,3 s là iOS chuyển sang Chrome. Hôm demo nên quét bằng trình duyệt mặc định của máy; link tunnel đổi thì phải in lại |
| trước 10/12 | VPS | K2: quét QR in 2 cm bằng Android, iPhone | Chưa làm | SYS-09 (VPS + tên miền) chưa xong, M4 chưa đạt. Kết quả quét qua tunnel ở dòng 03/12 |
| 10/12 | Laptop Trí, `main` (c20b96f), DB riêng seed mới, Chromium | K1 … K8 | PASS (Trí) | K2: trang truy xuất 1,55–1,65 s (bản build, RTT 150 ms / 1,6 Mbps); lần đầu sau khi khôi phục DB 3,08 s do cache nguội, nên mở trang trước buổi demo. QR PNG giải đúng URL. K4 / K8: 6 file test tích hợp, 67/67 PASS |
| 14/12 | Laptop Trí, `origin/main` (dff2b1c) | Quét 38 trang × 1.440 / 375 px, 4 vai trò | PASS (Trí) | Không lỗi console, ảnh vỡ hay cuộn ngang |
| 24/12 | Laptop Trí, `main` 0cce27f + #222 … #229 (bản gộp tạm), `vite preview` + API dev, DB riêng sau `npm run seed` | K1 … K8 theo thứ tự §5.1, script tự động 1440 × 900, chụp từng bước | PASS (Trí): 69 bước, không lỗi, không HTTP 5xx | Thời gian từng kịch bản ở §5.1. Lượt đầu lộ lỗi: reseed sau khi đã duyệt `artisan-cho1` làm lần duyệt sau trả HTTP 500 (showroom cũ còn sót), sửa ở #243. K7: phiên cũ của hộ bị đưa về Đăng nhập ngay ở lần tải trang kế tiếp (đóng dòng 28/11). Test K4 4 file 57/57 PASS trong 109 giây, test K8 3 file 40/40 PASS trong 42 giây |
| trước 14/01/2027 | Máy demo chính thức | Diễn tập toàn bộ theo thứ tự §2, bấm giờ (mục tiêu ≤ 15 phút) | | |

## 4. Phương án dự phòng

| Sự cố | Cách xử lý |
|---|---|
| Chưa có VPS (tình trạng 23/12) | Chạy trên laptop và mở quick tunnel. Link tunnel đổi mỗi lần bật, nên in lại QR bằng `tools/demo/print-qr.mjs` **sau khi** bật tunnel và đặt `PUBLIC_BASE_URL`. Nếu không có mạng: chạy LAN (§1.4), mở URL lô bằng tay |
| `npm ci` chạy khi Vite dev đang mở | Tab đang mở hỏng tới khi Ctrl+F5. Không cài lại gói trong buổi demo; dùng bản build (`docker-compose.prod.yml`) |
| Chỉ còn một máy chạy được | Dùng bảng "Đổi vai" (§1.5) để đổi Buyer / Artisan / Admin trên cùng một máy |
| VPS hoặc mạng hội trường lỗi | Bật Cloudflare Tunnel từ laptop (README, mục "Dự phòng: Cloudflare Tunnel từ laptop"). Tên miền giữ nguyên nên QR đã in vẫn dùng được |
| Dữ liệu bị thao tác hỏng giữa buổi | `demo-restore` (khoảng 20 giây) |
| Điện thoại không quét được QR | Mở URL lô trên điện thoại bằng tay; mang theo bản in QR cỡ lớn 5 × 5 cm |
| Fixture `sent-4` ở K8 đã chuyển `EXPIRED` trước khi tới lượt (do job 5 phút chạy trước) | Chỉ thẳng trạng thái `EXPIRED`, lịch sử `ST-07` và thông báo `NTF-10` của `buyer1`; giải thích cơ chế kép ADR-04 (job 5 phút + kiểm tra khi truy cập) và mở kết quả test ở K8 bước 3 |

## 5. Checklist ngày vấn đáp (14/01/2027)

### 5.1. Thời lượng từng kịch bản

Cột "Máy" là thời gian thao tác đo ở lượt diễn tập 24/12 (§3): script bấm liền tay, chưa tính lời nói. Hai lượt chạy cho hai số, lượt sau chậm hơn do máy bận. Cột "Dự kiến" là tổng gồm lời giải thích, giữ trong 15 phút. Phần máy chỉ khoảng 4 phút, còn khoảng 11 phút để nói.

| Thứ tự | Kịch bản | Người dẫn | Máy (24/12) | Dự kiến | Chỗ phải chờ, chỗ dễ bấm nhầm |
|---|---|---|---|---|---|
| 1 | K2 Truy xuất | Trí | 11–18 giây | 2 phút | Quét QR in sẵn bằng 2 điện thoại. Trang lô đã mở sẵn một lần để cache ấm (§5.2). Khối "Tem treo cán quạt" gồm ô **Cỡ mã QR**, ô **Số tem** và nút **In tờ tem** |
| 2 | K1 Hộ mới lên sàn | Thắng, Trí | 46–49 giây (duyệt 22–24, điền showroom và công khai 25) | 2,5 phút | "Sân đình" tải chậm nhất buổi (4,5–6,5 giây lần đầu). Ở hàng chờ, `artisan-cho1` (Nguyễn Thu Hà) là dòng thứ 4: bấm `J` 4 lần, nhìn đúng tên rồi mới `Enter`. Nút trong hộp thoại là **Xác nhận duyệt**. Hộ mới vào sẽ gặp "Thẻ dẫn đường" (**Xem hồ sơ** / **Hoàn tất**): bấm **Hoàn tất** cho gọn. Tải ảnh bìa mất khoảng 4–5 giây. Danh bạ và bản đồ có hộ mới ngay khi tải lại |
| 3 | K3 Chia đơn | Huy, Trí | 53–74 giây (Buyer chốt 14–15, mỗi hộ 12–21, Buyer nhận hàng 8; phần còn lại là đổi vai) | 3 phút | Xen K5 vào **trước bước 3**. Bước 2: nút **Chốt báo giá** vẫn bấm được khi chỉ chọn A. Lỗi ERR-RFQ-10 ("Chưa đủ số lượng: còn thiếu 2.000 chiếc") hiện ở **đầu trang**, cuộn lên để chỉ. Bước 3: nút mở hộp thoại và nút xác nhận cùng tên **Chốt báo giá**. Bước 4: vào phần việc qua liên kết **Bến nhận việc** trên "Bến sông phần việc". **Báo bàn giao** cũng mở hộp thoại, phải bấm **Báo bàn giao** lần nữa. Bước 5: hộp thoại tên "Xác nhận", nút là **Đã nhận hàng** (cạnh nút **Hủy**) |
| 4 | K5 Báo giá kín | Huy, Thắng | 8–9 giây | 1,5 phút | DevTools → Network đã mở sẵn trên laptop 3. JSON của Hộ C **có** tên Buyer: đúng thiết kế, hộ được biết ai đặt hàng. Thứ không có là giá và tên của hộ A, B. `buyer2` không thấy báo giá nào; Guest không có mô tả, hạn giao, công đoạn |
| 5 | K4 Đồng thời | Thắng | không có thao tác (test chạy sẵn: 109 giây) | 1,5 phút | Chỉ mở kết quả test đã chạy sẵn. Chạy lại tại chỗ mất gần 2 phút |
| 6 | K6 Công bằng của Admin | Thắng | 21–26 giây | 1,5 phút | Cần yêu cầu vi phạm có trong bản lưu `k6` (§5.2). Khối hủy là dòng gập **Hủy yêu cầu vi phạm…** ở cuối trang. Hộp xác nhận có hai nút **Hủy** (đóng hộp thoại) và **Hủy yêu cầu** (xác nhận): dễ bấm nhầm, phải bấm **Hủy yêu cầu** |
| 7 | K7 Khóa hộ | Thắng, Trí | 54 giây | 2 phút | Nút trên dòng tài khoản là **Khóa**, ô nhập là **Lý do khóa**, rồi **Xác nhận khóa**. Phiên cũ của hộ bị đưa về Đăng nhập ngay ở lần tải trang kế tiếp; đăng nhập lại báo "Tài khoản đã bị khóa. Lý do: …". Bước 4: nhãn **Đã rút** nằm ở cột "Trạng thái" của bảng so sánh, phải cuộn qua quạt báo giá mới thấy. Sau K7 chỉ còn K8 nên không cần khôi phục |
| 8 | K8 Hết hạn | Huy, Thắng | 12–13 giây (test chạy sẵn: 42 giây) | 1 phút | Sau khi khôi phục hoặc seed khoảng 5 phút, job đã chuyển `sent-4` sang `EXPIRED`: theo dòng cuối của §4 |
| | **Tổng** | | **khoảng 4 phút** | **15 phút** | §2.9 chỉ làm nếu còn thời gian, mỗi mục ≤ 30 giây |

Bản cũ hơn #243: đừng chạy lại `npm run seed` sau khi đã diễn tập K1 trên cùng DB, vì lần duyệt `artisan-cho1` sau đó trả HTTP 500 (showroom cũ còn sót). Từ #243 thì seed lại được.

### 5.2. Trước giờ vào phòng (theo thứ tự)

**Hôm trước (13/01): làm mới hạn báo giá.** Hạn nhận báo giá trong seed tính từ lúc chạy seed: yêu cầu 5.000 quạt của K3 / K5 và phần lớn yêu cầu đang mở chỉ còn hạn 14 ngày. `demo-restore` đưa về đúng mốc thời gian cũ, nên bản lưu tạo trước 31/12 sẽ có K3 quá hạn vào ngày 14/01. Làm theo thứ tự:

1. Khôi phục `initial`, rồi seed lại trên chính DB đó: `docker compose -f docker-compose.prod.yml run --rm api node dist/prisma/seed/index.js`. Mã lô và tem QR giữ nguyên.
2. Mở yêu cầu K3, xem hạn nhận báo giá còn sau ngày 14/01.
3. Cho `buyer2` đăng yêu cầu vi phạm của K6, đổi tên thư mục `deploy/snapshots/k6` cũ (lệnh chụp không ghi đè), rồi chụp lại bản `k6`.

| # | Việc | Lệnh / cách làm |
|---|---|---|
| 1 | Đưa dữ liệu về bản lưu có sẵn yêu cầu vi phạm của K6 | `bash deploy/demo-restore.sh k6` (VPS) hoặc `.\deploy\demo-restore.ps1 k6` (laptop). Chưa có bản `k6` thì khôi phục `initial`, cho `buyer2` đăng yêu cầu vi phạm, rồi chạy `demo-snapshot` với tên `k6` |
| 2 | Kiểm tra API | `curl -fsS https://<tên miền>/api/v1/health` trả `{"status":"ok","db":true,"redis":true}`. Lần gọi đầu sau khi để yên có thể báo `"db":false` vì phép thử chỉ chờ 2 giây (README); gọi lại một lần trước khi kết luận là lỗi |
| 3 | Làm ấm cache trang lô K2 | Mở URL `K2 trace URL` một lần trên laptop. Lần đầu sau khi khôi phục mất khoảng 3 giây, các lần sau khoảng 1,6 giây (§3, dòng 10/12) |
| 4 | Chạy sẵn test K4 và K8 trên laptop 3 | Lệnh ở K4 và K8 bước 3. Để nguyên cửa sổ kết quả |
| 5 | Đăng nhập 3 vai | Theo §1.1. Mỗi vai một trình duyệt hoặc một cửa sổ ẩn danh |
| 6 | Màn hình | Tắt thông báo hệ điều hành, độ phóng to 100 %, đóng tab không liên quan |
| 7 | Đồ mang theo | 3 laptop kèm sạc, 2 điện thoại (Android + iPhone), điện thoại phát Wi-Fi, bản in QR K2 (§5.4), bản in `08-van-dap` để tra nhanh |

Giữa buổi, nếu dữ liệu bị thao tác hỏng: khôi phục lại bản `k6` (khoảng 20 giây), rồi làm lại bước 3.

### 5.3. Khi mất mạng hoặc tunnel lỗi

Xử lý theo từng mức. Chỉ xuống mức dưới khi mức trên không dùng được.

| Mức | Tình huống | Cách làm | Điều thay đổi khi demo |
|---|---|---|---|
| 1 | VPS lỗi nhưng còn Internet | Bật Cloudflare Tunnel từ laptop: README, mục "Dự phòng: Cloudflare Tunnel từ laptop" | Không có gì. Tên miền giữ nguyên nên QR đã in vẫn dùng được |
| 2 | Không có Internet | Một laptop chạy `docker compose -f docker-compose.prod.yml up -d` với `NGINX_MODE=http` (§1.4). Laptop và điện thoại nối chung Wi-Fi phát từ một điện thoại | Mã QR đã in trỏ tới tên miền công khai nên không mở được: nhập URL lô bằng tay trên điện thoại (`http://<IP LAN>/lo/<mã lô>`). Font Google không tải được, chữ hiện bằng font hệ thống. Nền bản đồ OpenStreetMap để trống, nhưng ghim và popup vẫn hiện |
| 3 | Không chạy được bản nào | Mở bộ ảnh dự phòng: mỗi bước K1 … K8 một trang có chú thích, chụp ở lượt diễn tập 24/12 (81 trang, 1440 × 900). Bản PDF và ảnh rời nằm ngoài repo, xem dòng ngay dưới bảng. Kèm theo đó: ảnh màn hình trong slide vấn đáp ("vCraft – Slide vấn đáp") và kết quả test K4 / K8 trên laptop 3 | Nói theo `08-van-dap.md` §1 và §3, lật ảnh theo từng bước |

Bộ ảnh dự phòng (ngoài repo, không commit): trên máy Trí ở `vcraft-pdf/demo-anh-du-phong/` cạnh thư mục repo, gồm `vcraft-demo-anh-du-phong.pdf` (9 MB), ảnh PNG rời đặt tên theo bước và `README.md` liệt kê từng bước. Bản trên mạng (riêng tư, Trí chia sẻ cho nhóm): artifact "vCraft · Ảnh dự phòng K1–K8", https://claude.ai/artifact/C42YwR72gpYEEYuU3tFek7. Chép bản PDF vào cả 3 laptop và 2 điện thoại từ hôm trước.

Để mức 2 chạy được khi không có mạng, phải chuẩn bị từ hôm trước, vì lúc mất mạng thì không cài hay tải gì được nữa:
- Build sẵn image trên laptop dự phòng: `docker compose -f docker-compose.prod.yml build`.
- Chạy `up -d` thử một lần khi còn mạng, để image `postgres` và `redis` đã được kéo về máy.
- Sao chép bản lưu `k6` sang laptop dự phòng.

### 5.4. In QR cho K2

1. Chốt URL công khai trước, vì URL nằm trong mã. URL có thể là tên miền VPS, hoặc link tunnel nếu dùng tunnel. API phải đặt `PUBLIC_BASE_URL` đúng bằng URL đó.
2. Tạo trang in: `node tools/demo/print-qr.mjs <URL công khai> --out qr-k2.html`.
   - Script đăng nhập bằng tài khoản hộ của K2, chọn lô có 9 mốc và kiểm tra `publicUrl` của lô khớp với URL vừa nhập.
   - Đã chạy thử ngày 23/12 trên một bản cài cục bộ, kết quả đúng.
3. Mở `qr-k2.html` và in ở tỉ lệ 100 % ("Actual size"). Đo vạch 100 mm trên giấy để chắc tỉ lệ đúng.
4. Cắt sẵn các mã cỡ 2, 2,5 và 3 cm để dán lên quạt. Mang thêm một bản 5 × 5 cm phòng khi điện thoại khó quét (§4).
5. Quét thử bằng cả 2 điện thoại, dùng trình duyệt mặc định của máy (§3, dòng 03/12). Ghi kết quả vào §3.
6. Dùng quick tunnel thì in theo **cổng cố định** `https://messionly1.github.io/vcraft` (README, mục "Cổng cố định cho QR"): bước 2 thêm `--public https://messionly1.github.io/vcraft`. Tunnel đổi link thì chỉ sửa `target.json` của cổng, không in lại. Không dùng cổng thì phải in lại sau mỗi lần bật tunnel.
7. Sau khi in **không seed trên DB trống**, vì mã lô sẽ khác. Seed lại trên cùng DB, hoặc DB khôi phục từ bản lưu, thì mã giữ nguyên (§1); đây cũng là cách làm mới hạn báo giá ở §5.2.
