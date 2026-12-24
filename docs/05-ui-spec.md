# Đặc tả giao diện (UI Spec)

**Dự án vCraft – làng quạt Chàng Sơn · Nhóm 7**

| Mục | Nội dung |
|---|---|
| Mã tài liệu | `docs/05-ui-spec.md` |
| Phiên bản | 0.49 |
| Ngày | 24/12/2026 |
| Trạng thái | Bản nháp gồm bảng route (§1), nhận diện và thành phần (§2–3), bố cục màn hình chính (§4) và quy tắc chung (§5). Rà soát danh sách sau khi hợp nhất các PR màn hình (TASK-MEDIA-05, phần 2). |
| Tài liệu nguồn | `docs/03-SRS.md` §7 (màn hình, sitemap), §9.5 (NFR-18 … 20) · `docs/04-design.md` §17 |

**Lịch sử thay đổi**

| Phiên bản | Ngày | Người sửa | Nội dung |
|---|---|---|---|
| 0.1 | 19/11/2026 | Thắng | Khung tài liệu, §1 bảng route (TASK-SYS-03) |
| 0.2 | 20/11/2026 | Trí | §2 design token, §3 thành phần dùng chung, §5 quy tắc responsive, trợ năng, trạng thái (TASK-MEDIA-01) |
| 0.3 | 21/11/2026 | Trí | Hoàn thiện logo, họa tiết nan quạt và đặc tả bố cục màn hình chính (TASK-MEDIA-05, phần 1). |
| 0.4 | 23/11/2026 | Trí | Bổ sung danh mục rà soát ảnh và trạng thái trong §5 (TASK-MEDIA-05, phần 2). |
| 0.5 | 25/11/2026 | Trí | §3 thêm useConfirm (hộp xác nhận) thay window.confirm (TASK-MEDIA-07). |
| 0.6 | 09/12/2026 | Trí | §4.1 SCR-01: thay ảnh bìa và 5 lối vào bằng quạt mở tay có 7 chương, thêm phần Câu chuyện làng và Chín công đoạn có quạt tự dựng theo cuộn trang; chuyển trang bằng View Transitions: quạt thu vào logo, ảnh thẻ sản phẩm / hộ chuyển thành ảnh chính của trang chi tiết (TASK-SHOW-05, FR-SHOW-11). |
| 0.7 | 09/12/2026 | Trí | §3 thêm `FanLoader` (biểu tượng tải hình quạt, dùng trong `Button` khi `loading`), thanh tiến trình chuyển trang, tải trước khi rê chuột / focus liên kết; §4.1 SCR-06 thêm quạt theo mốc sản xuất (TASK-QR-01, TASK-MEDIA-05). |
| 0.8 | 10/12/2026 | Trí | SCR-01: quạt nghiêng nhẹ theo chuột, nút bật / tắt tiếng "xoạt" (mặc định tắt, lưu localStorage); §3 thêm `celebrate()` (mưa quạt khi Buyer chốt báo giá, SCR-12); thông báo: "Đánh dấu tất cả đã đọc" cập nhật ngay, làm mới nền không hiện lại khung xương. Số đo Lighthouse ở `docs/perf/ux-lighthouse.md` (TASK-MEDIA-05, TASK-MEDIA-06). |
| 0.9 | 10/12/2026 | Trí | Đợt UX 6. §3 thêm `useToast()` (toast đóng dấu son), khung xương vân giấy dó, vòng focus màu sơn son. Danh bạ: chia đôi danh sách và bản đồ, SCR-02 thành "Phiên chợ" (mỗi hộ một gian hàng mái ngói treo quạt thật của hộ, đèn lồng sáng khi đang mở cửa, chợ đêm sau 18 giờ); lọc danh mục và công đoạn (FR-SHOW-09) là hai biển gỗ dưới biển chợ, biển chợ đếm số gian sau mỗi lần lọc; bỏ lưới thẻ, bản đồ phụ và tranh cuộn (đã có trang Bản đồ). Tin tức kiểu báo làng: măng-sét, bài đinh, quạt tiến độ đọc, ảnh dán sổ tay mở lightbox, tin cùng chuyên mục. RFQ: quạt trạng thái, nén nhang đếm ngược hạn báo giá, phong bì niêm sáp (số báo giá kín; Buyer mở báo giá mới ở SCR-34 thì sáp vỡ một lần), sổ cái ở bảng làm việc xưởng. Đăng nhập / đăng ký: chia đôi, ảnh làng quạt bên cạnh form. SCR-15: 404 quạt rách, 403 quạt buộc dây. |
| 0.10 | 10/12/2026 | Trí | §4.1 SCR-04: kiểu trưng bày "Tường quạt" (mặc định) bên cạnh "Lưới", quạt "Mới treo lên sạp", nút "Xếp theo màu"; SCR-04 / SCR-05 thêm "Sổ mẫu" thay giỏ hàng (TASK-PROD-03, FR-RFQ-01). Đánh số 0.10 để không trùng 0.9 của đợt UX 6 (#137). |
| 0.11 | 10/12/2026 | Trí | §4.1 SCR-05: quạt xòe khi mở trang, dấu son của hộ, "Bàn tính sỉ" (`?soLuong=` điền sẵn SCR-13), lô gần đây thành thẻ QR treo quét được trên màn hình, "Cùng treo ở …" (TASK-PROD-03, FR-PROD-07, FR-RFQ-01). |
| 0.12 | 10/12/2026 | Trí | §4.1 SCR-10: "Loa làng" chạy chữ tin mới (polling 30 giây), ba kiểu xem "Bảng cáo thị" (mặc định), "Bến hạn", "Danh sách" (TASK-RFQ-06, FR-RFQ-06). Đánh số 0.12 vì 0.10, 0.11 đã dùng ở #142, #143. |
| 0.13 | 10/12/2026 | Trí | §4.1 SCR-07 bản đồ làng: trời đổi theo giờ Việt Nam (ngày giấy dó, hoàng hôn hổ phách, đêm xanh), xưởng đang mở treo đèn lồng sau 18 giờ; thanh "Xem làng lúc…" xem trước trạng thái mở cửa ở giờ khác theo giờ mở cửa thật (FR-MAP-03), nút "Tua một ngày". Hành trình: người đội nón lá đi giữa các điểm, để lại dấu chân; bưu thiếp ở mỗi điểm dừng; "Hộ chiếu làng nghề" đóng dấu son mỗi xưởng đã ghé (lưu localStorage `vcraft:ho-chieu`); cuối hành trình có bưu thiếp vẽ canvas tải về PNG (TASK-MAP-01). |
| 0.14 | 11/12/2026 | Trí | §2.1 thêm màu nhấn thứ hai `cham` (xanh chàm) và vân sợi dó rất nhạt trên nền trang. §4.1 SCR-01: ảnh Chương 01 phủ "bản nháp" nét mực dựng từ chính ảnh (lọc Sobel trên canvas), rê chuột nhanh hoặc vuốt ngang tạo gió thổi bay giấy nháp, có nút "Quạt một cái" cho bàn phím; Xưởng quạt: lớp cấu tạo phát tiếng tre / giấy / cọ / chốt (Web Audio, theo nút âm thanh chung, mặc định tắt), chế độ Thiết kế thêm cọ mực vẽ tay lên mặt quạt (4 màu mực, 3 cỡ cọ, hoàn tác) hiện ngay trên quạt 3D và vào ảnh mẫu gửi SCR-13, kèm ước lượng giờ công làm tay theo từng lớp (TASK-SHOW-05, FR-SHOW-11, FR-RFQ-01). |
| 0.15 | 11/12/2026 | Trí | Thanh điều hướng: chuông thông báo lắc và tóe mực khi số chưa đọc tăng (không lắc lúc tải trang, tắt khi giảm chuyển động). SCR-05: nút "Soi đèn" trên ảnh chính, làm tối trang (lớp phủ khoét lỗ quanh ảnh), đèn ấm sau mặt quạt theo con trỏ, ghi rõ "mô phỏng", Esc để tắt. SCR-13: "Phiếu đặt chế tác" với bản vẽ kỹ thuật nền chàm (số nan, chiều dài nan, mặt giấy dó / lụa / vải, vị trí logo), ghi thông số thành một câu trong mô tả vì hợp đồng không có trường riêng; thanh tỉ trọng công theo công đoạn đã chọn, chỉ là tỉ lệ, không hiện giá vì giá đến từ báo giá kín. SCR-07: nét khắc gỗ trên nền bản đồ, thẻ rê chuột có dải lụa bay, danh mục hộ làm, trạng thái mở cửa, đón khách (TASK-NTF-02, TASK-PROD-03, TASK-RFQ-03, TASK-MAP-01). |
| 0.16 | 11/12/2026 | Trí | Chuyển động chung: chuyển trang qua menu và logo bằng View Transitions (trang cũ mờ đi, trang mới nhích lên 10 px, header đứng yên), vệt mực dưới mục menu đang chọn trượt sang mục mới; thẻ danh sách hiện dần khi cuộn tới (CSS scroll-driven, thẻ đã trong khung thì hiện ngay); nút lún nhẹ khi bấm; ảnh không ưu tiên "hiện hình" từ nhòe sang nét. Tất cả tắt khi giảm chuyển động. Nút âm thanh: trên điện thoại nằm trong thanh điều hướng, từ sm trở lên chỉ còn biểu tượng, chữ trượt ra khi rê chuột / focus. SCR-04: bộ lọc gọn trên điện thoại. Đầu trang công khai (Sản phẩm, chi tiết sản phẩm, Sàn yêu cầu, chi tiết yêu cầu) có dòng nhỏ viết hoa và tiêu đề cỡ lớn như các trang còn lại (`PageHeader.eyebrow`). Loa làng mờ hai mép 2,5rem. SCR-07 trên điện thoại: bỏ thẻ "Bây giờ" trùng với vòng giờ, vòng giờ xuống dưới bản đồ để bản đồ lên màn hình đầu Trang chủ, xưởng quạt 3D, "Soi đèn sau quạt": khung sân khấu tối hẳn, đèn dầu ấm chập chờn sau quạt, giấy tự sáng theo thớ, nan in bóng qua giấy, tắt bóng sàn. SCR-05 "Soi đèn": cả trang và ảnh tối hẳn như phòng tắt đèn, ngọn đèn trắng ấm theo con trỏ (cỡ theo bề rộng ảnh) mở ra một vùng giữ đúng màu thật của quạt, sáng và trong hơn một chút, vân giấy chỉ hiện trong vùng đèn (TASK-SHOW-05, TASK-PROD-03, TASK-MAP-01). |
| 0.17 | 11/12/2026 | Trí | Rà điện thoại 360 px khu làm việc: thanh điều hướng khi đã đăng nhập gọn một hàng cạnh logo ("Đăng xuất" thành biểu tượng có nhãn), tiêu đề yêu cầu trong "Yêu cầu của tôi" không bị ép bởi huy hiệu, form SCR-13 không tràn mép thẻ. Thẻ (`Card`) có chất giấy: vân xơ dó nhạt, mép trên bắt sáng, bóng ấm hai lớp. Đoạn văn câu chuyện / lịch sử showroom giới hạn 36rem cho dễ đọc. Cuộn mượt trên máy yếu (CPU chậm 4×): tường quạt và trang chủ không còn khung > 80 ms (TASK-SHOW-05, TASK-PROD-03, TASK-RFQ-03). |
| 0.18 | 11/12/2026 | Trí | §4 khu làm việc nghệ nhân. SCR-24 "Sân phơi quạt": mỗi lô là một quạt cắm trên sân gạch, xòe theo số mốc trên 9 công đoạn mẫu, lô Hoàn thành xòe trọn và đóng dấu "Đã thu"; bóng quạt theo giờ Việt Nam, sau 18 giờ thành sân trăng; thẻ dưới quạt giữ đủ thông tin của thẻ lô cũ. SCR-25 "Thẻ tre khắc vạch" trên nhật ký (vạch đã khắc dẫn xuống mốc, vạch trống có nút Ghi; báo công đoạn bỏ trống giữa chừng vì trang QR hiện đúng nhật ký này) và "Tem treo cán quạt" (in tờ A4 tem QR 2 / 3 / 4 cm có đường cắt, QR chỉ chứa `publicUrl`). SCR-26: chọn sẵn công đoạn kế tiếp (hoặc `?congDoan=`), "Khung ngắm" gợi ý cách chụp theo công đoạn. SCR-23 "Lá quạt thử": ảnh bìa cắt hình quạt như trên Tường quạt, kèm nhóm màu khi xếp theo màu. `ImageUploader` thêm `onImagesChange` (TASK-BATCH-02, TASK-PROD-02, FR-BATCH-03, FR-QR-01). Đánh số 0.18 vì 0.14–0.17 đã dùng ở #161, #162. |
| 0.19 | 11/12/2026 | Trí | SCR-03 "Sắc màu của xưởng": màu nhấn của showroom đọc từ ảnh sản phẩm của chính hộ (dải dưới ảnh bìa, vạch trước tiêu đề mục, dải màu "Sắc màu của xưởng"); chỉ tô phần trang trí, không tô chữ (NFR-14). SCR-17 "Sợi chỉ yêu cầu": trang Thông báo gom thông báo theo yêu cầu báo giá (`target.quoteRequestId`), đầu mỗi nhóm có quạt 5 nếp (Gửi đi, Báo giá, Chọn hộ, Sản xuất, Bàn giao) mở tới chặng xa nhất suy từ loại NTF; yêu cầu hủy / hết hạn ghi rõ. Danh sách thả xuống ở chuông giữ dạng phẳng (TASK-SHOW-03, TASK-NTF-02, FR-SHOW-08, FR-NTF-02). |
| 0.20 | 11/12/2026 | Huy | Thanh điều hướng theo vai trò: menu tài khoản có liên kết phù hợp quyền, đóng khi rời bằng bàn phím; menu chính thu gọn trên điện thoại và giữ vùng chạm tối thiểu 44 px (NFR-14). |
| 0.21 | 11/12/2026 | Trí | Đợt UX 17, họa tiết quạt. SCR-34: "Quạt báo giá", mỗi báo giá là một nan (dài theo đơn giá), chạm nan để chọn (dán giấy son), viền vàng đầy theo số lượng đã chọn; bảng vẫn là cách chọn chính (TASK-RFQ-07, FR-RFQ-13). §3 thêm `stampSeal()` (dấu son đóng xuống khi Buyer chốt báo giá và Admin duyệt hồ sơ, FR-ADM-05) và `FanRange` (thanh trượt có quạt xòe theo giá trị, núm là khuy quạt; dùng ở "Bàn tính sỉ" SCR-05, ước lượng cỡ quạt và bản vẽ quạt SCR-13). Bảng làm việc xưởng: "Quạt tiến độ", mỗi nan một phần việc đang làm, giấy dán theo % tiến độ (FR-RFQ-16); trên trang này thay quạt nhỏ trong từng thẻ của #169 (quạt nhỏ vẫn dùng ở danh sách, chi tiết phần việc và trang Buyer). SCR-07: xưởng có ghim chồng nhau gom thành bó quạt gập kèm số, chạm để xòe theo cung quạt; chỉ gom khi thu nhỏ xa hơn mức mở đầu, nên mở trang vẫn thấy đủ ghim (FR-MAP-01) (TASK-MAP-01). |
| 0.22 | 11/12/2026 | Trí | Đợt UX 18: thêm §2.5, mỗi khu một chủ đề nghệ thuật Việt cho dải đầu trang (`ThemedHero`). Sơn mài cho SCR-02, tranh lụa cho SCR-04, hội làng cho SCR-10, tranh Đông Hồ cho SCR-08, hoa đăng cho SCR-07. Chân trang chung chuyển thành cảnh "Đêm làng". Thêm trang mẫu `/__chu-de`, chỉ có ở bản dev (TASK-MEDIA-05, FR-MEDIA-09). |
| 0.23 | 12/12/2026 | Trí | Đợt UX 19, mở rộng §2.5. Trang chi tiết có `ThemeStrip` và khung tranh: sơn mài cho SCR-03, tranh lụa treo cho SCR-05, khung in mộc cho SCR-09. SCR-06: tiêu đề nhật ký nằm trên cuộn tranh ngang, mỗi mốc có tranh mực theo công đoạn (TASK-QR-01). Mở khu từ menu chính thì trang mới xòe ra như quạt. Dải chủ đề đổi sắc theo giờ Việt Nam, thêm họa tiết Tết và Trung thu (demo bằng `?gio=`, `?dip=`). SCR-12: cổng làng mở cửa (TASK-AUTH-03). SCR-15: tranh đặt trong khung in mộc (TASK-SYS-03). Trang `/xuong/*` có dải "Bàn xưởng". |
| 0.24 | 13/12/2026 | Trí | §4.1 SCR-01, phần sau Chín công đoạn: bốn lưới thẻ giống thanh điều hướng thay bằng ba cảnh "Đêm hội làng" nối tiếp mặt trời son của hero, vẫn giữ đủ bốn khối dữ liệu của FR-SHOW-11. "Ngõ làng" lúc hoàng hôn: sản phẩm mới là quạt xòe có nếp gấp kẹp trên dây phơi giữa hai cột tre, xen đèn lồng, trên nền bóng mái làng, tre, cau; hộ tiêu biểu là dãy nhà mái đầu đao, cửa vòm sáng đèn hắt xuống đường, đèn lồng sáng khi hộ đón khách; rê chuột vào nhà thì quạt của nhà ấy đung đưa, quạt khác mờ đi. "Bảng tin đình làng" ban đêm: mái đình hai tầng treo đèn lồng, hoành phi chữ thư pháp vàng, hai cột son có câu đối (≥ 1024 px); tin mới là giấy dó đóng đinh đồng, yêu cầu đang nhận báo giá là cáo thị viền son có dấu "Đang nhận", thời hạn là nén nhang cháy dần, kèm số báo giá kín. "Gửi lời theo gió" dưới trăng (thay ba cửa điều hướng: trang đã có menu và quạt hero dẫn đường, nên cảnh cuối là một khoảnh khắc thay vì thêm lối đi): khách viết lời chúc (≤ 60 ký tự, 4 gợi ý chạm để điền), chữ thư pháp cỡ lớn hiện ngay trên lá quạt theo cung quạt, một hoặc hai dòng căn giữa, cỡ chữ tự co theo độ dài. Quạt vẽ dựng từng nếp (18 nếp, mỗi nếp mang nan và một dải tranh), nên gập và xòe như quạt thật: giấy dó rắc nhũ vàng, núi mực viền vàng, tre, cành đào, mặt trời son, diềm cánh sen, viền son vẽ mây cát tường, dấu "Chàng Sơn", cán sơn mài khảm xà cừ, tua lụa hạt ngọc. Quạt nằm gập và xòe ra khi cuộn tới (ánh nhũ lướt qua lá). Bấm "Phẩy quạt gửi gió": cổ tay phẩy ba nhịp (lá quạt ngả ra sau rồi hất tới trong không gian 3D), mỗi nhịp đẩy ra một làn gió xoắn và một đợt cánh đào; sau đó quạt cưỡi gió bay lên, khép mở như cánh chim, kéo theo vệt nhũ vàng, đậu cạnh trăng thành quạt nhỏ có vòng sáng tỏa ra; một chiếc quạt mới xòe ra ở chỗ cũ. Quạt của khách ở lại trên trời, chạm để đọc lại, có nút "Gỡ quạt của tôi". Lời chúc chỉ lưu trên máy (localStorage, tối đa 12), không gọi API. Vài quạt nhỏ trang trí trôi sau núi. Phẩy và bay chỉ dùng transform / opacity trên một lớp; độ mở quạt là một biến CSS đăng ký (`@property`), chỉ hoạt ảnh lúc xòe; tua quạt là lớp riêng để đung đưa không vẽ lại quạt. Vòng lặp dừng khi cảnh ra khỏi màn hình; giảm chuyển động thì quạt luôn mở và quạt nhỏ hiện thẳng trên trời. Đom đóm / tàn nhang vẽ trên canvas, chỉ chạy khi trong màn hình và tối đa 18 giây mỗi lần cuộn tới. Màn hình thuộc Thắng (TASK-SHOW-05), Trí làm phần giao diện. (TASK-SHOW-05, FR-SHOW-11). |
| 0.25 | 13/12/2026 | Trí | §4.1 SCR-01, "Chín công đoạn": quạt minh họa bên trái lớn hơn (cột 7/5, chú thích bước cỡ chữ lớn) và kể từng công đoạn bằng hoạt cảnh: ống tre mọc lên, dao chẻ có vụn tre bay; nan phơi dưới mặt trời, vài nan nhuộm son; nan gom thành khung quanh lỗ khoan tóe tia, đinh tán rơi xuống nảy nhẹ; giấy bồi phủ lên; cọ lướt vẽ từng nếp từ trái sang phải; nan cái và tua đỏ đung đưa rồi đứng yên; gập thử; cuối cùng đóng dấu "Hoàn thành" và lấp lánh quanh quạt, trên nền chiếu tre đan. Mọi hình vẽ tính từ tiến độ cuộn, không chạy vòng lặp riêng. Phần này làm từ 11/12 nhưng sót khi gộp nhánh nhạc nền. (TASK-SHOW-05, FR-SHOW-11). |
| 0.26 | 13/12/2026 | Trí | §4.1 SCR-06 Trang truy xuất: thêm nút "In phiếu nguồn gốc" dưới con dấu (chỉ khi lô có mốc). Bấm thì in một tờ A5 dựng từ nhật ký công khai: tên sản phẩm, xưởng, mã lô, số lượng, thời gian làm; một chiếc quạt có mỗi nan là một mốc (đánh số), danh sách công đoạn kèm ngày (đọc theo cột); mã QR về trang lô; dấu vân tay SHA-256 của nhật ký để đối chiếu ở lần quét sau; con dấu son; ghi rõ phiếu do vCraft tạo, không thay giấy chứng nhận của cơ quan nhà nước. `qrcode` chỉ nạp khi bấm (NFR-01.2). (TASK-QR-01, FR-QR-03). |
| 0.27 | 13/12/2026 | Trí | §4.1 SCR-03 Showroom công khai: cuối khối "Bộ sưu tập sản phẩm" có nút "Tải catalogue sỉ". Bấm thì mở hộp thoại in các trang A4 dựng từ dữ liệu công khai của showroom, để lưu PDF gửi đối tác hoặc in mang đi hội chợ. Trang bìa: ảnh bìa cắt theo hình lá quạt xòe có nan và đinh chốt, tên xưởng, danh mục, đoạn đầu câu chuyện, nghệ nhân, địa chỉ, điện thoại, email, số mẫu, mã QR về showroom, và dòng "giá tham khảo, không phải giá bán; giá chốt qua báo giá kín". Các trang sau: 9 mẫu mỗi trang (mẫu nổi bật trước, có nhãn "Nổi bật"), mỗi mẫu có ảnh, tên, danh mục, giá tham khảo theo chiếc; đầu trang có tên xưởng và số trang, trang cuối ghi số mẫu còn lại khi hộ có hơn 24 mẫu. Ảnh sản phẩm dùng cỡ `thumb` để tệp PDF nhẹ (khoảng 6 MB với 23 mẫu); ảnh được tải trước khi mở hộp thoại; `qrcode` chỉ nạp khi bấm. (TASK-SHOW-03, FR-SHOW-08). |
| 0.28 | 13/12/2026 | Trí | §4.1 SCR-29, SCR-35 "Bàn trà" (Huy đồng ý giao phần giao diện cho Trí): kênh bàn bạc đặt trên mặt bàn gỗ sơn mài, góc bàn có ấm chén men lam bốc hơi (hơi chỉ bay khi bàn trong màn hình). Báo giá hiệu lực là tờ giấy ghim trên bàn, mỗi phiên bản cũ thêm một mép giấy dưới; con dấu "Đang bàn" / "Đã chốt" / "Đã rút" / "Không chọn" / "Đã hủy". Mỗi tin nhắn là một tờ giấy dó (của mình bên phải, của bên kia bên trái, ghi vai "Xưởng" / "Người mua"), có vạch ngày "Hôm nay", "Hôm qua". Mỗi phiên bản báo giá là mảnh giấy son chen đúng thời điểm trong hội thoại, ghi thay đổi so với phiên bản trước (đơn giá, số lượng, thành tiền, ngày hoàn thành; ▼ giảm, ▲ tăng) và ghi chú của xưởng. Kênh chỉ đọc ghi lý do bằng lời (trước đây hiện mã như `BID_WITHDRAWN`). Từ 640 px dòng tin cuộn trong bàn và tự xuống tin mới khi người đọc đang ở cuối; điện thoại cuộn theo trang. Không đổi API. (TASK-BID-06, FR-BID-09, FR-BID-10). |
| 0.29 | 13/12/2026 | Trí | §4.1 Sổ mẫu (SCR-04 / SCR-05): trang mới `/treo-thu` "Treo thử quạt", mở từ nút "Treo thử vào không gian của bạn" trong sổ. Người mua treo các mẫu trong sổ lên ba nền vẽ sẵn (Tường vôi, Sân khấu nhung, Sảnh gỗ) hoặc ảnh không gian của chính họ; ảnh chỉ xử lý trên máy, không tải lên. Mẫu nào cũng được dựng thành một chiếc quạt trọn vẹn theo cùng khuôn: ảnh sản phẩm phủ lá quạt có nếp gấp, nan tre, hai nan cái bắt chéo thành đuôi, đinh tán, tua đỏ (không cắt từ ảnh, vì ảnh chụp chồng quạt hay cảnh xưởng cắt ra mất đuôi). Kéo để dời; chỉnh cỡ, góc, nhân đôi, đưa lên trước, bỏ; "Bày cả bộ" xếp lại 2–11 chiếc thành hàng hoặc xòe vòng cung, xen kẽ các mẫu đang treo; ánh sáng; dây treo chỉ hiện với quạt gần thẳng (nghiêng ≤ 15°). Bàn phím: mũi tên dời, + / − cỡ, [ ] xoay, Delete bỏ. "Tải ảnh phối cảnh" xuất JPEG kèm tên mẫu; Buyer / Guest có nút gửi yêu cầu báo giá như sổ mẫu (TASK-PROD-03, FR-RFQ-01). Đánh số 0.29 vì 0.25–0.28 đã dùng ở #184, #186–#188. |
| 0.30 | 13/12/2026 | Trí | §4 SCR-26 ghi mốc nhật ký: nút "Kể cho máy ghi" dưới ô Mô tả, dùng Web Speech API tiếng Việt (`vi-VN`) của trình duyệt. Chữ đang nghe hiện mờ bên dưới; câu xong được thêm vào ô Mô tả, viết hoa đầu câu, đổi "dấu chấm", "dấu phẩy", "dấu chấm hỏi", "xuống dòng"… thành dấu; không vượt 1000 ký tự. Trình duyệt không hỗ trợ (Firefox) thì ẩn nút; micro bị chặn, mất mạng, không nghe thấy gì đều báo rõ. Ghi chú: trình duyệt gửi giọng nói tới dịch vụ nhận dạng của nó, vCraft không lưu âm thanh (TASK-BATCH-02, FR-BATCH-03). Đánh số 0.30 vì 0.29 đã dùng ở #189. |
| 0.31 | 13/12/2026 | Trí | §4.1 SCR-06 trang truy xuất: nút "Thiệp khoe lô" cạnh "Chia sẻ lô này" / "Lưu mã QR". Vẽ trên canvas một thiệp 1080 × 1350 (khung 4:5 của mạng xã hội): nền giấy dó có vân xơ, ảnh sản phẩm (không có thì ảnh mốc gần nhất) trong khung lá quạt có nan và đinh tán, dấu "ĐÃ THU" khi lô Hoàn thành, tên sản phẩm, hộ và khoảng ngày, mỗi công đoạn một dấu son đánh số kèm ngày (tối đa 9, quá thì giữ công đoạn cuối và ghi "và N công đoạn khác"), mã QR về trang lô cùng mã lô. Xem trước trong hộp thoại; "Chia sẻ thiệp" (Web Share có tệp, chỉ hiện khi trình duyệt hỗ trợ) và "Tải thiệp (PNG)". `qrcode` chỉ nạp khi bấm (TASK-QR-01, FR-QR-03). Đánh số 0.31 vì 0.29, 0.30 đã dùng ở #189, #190. |
| 0.32 | 14/12/2026 | Trí | Đợt UX 31, đồng bộ khu làm việc. §2.5: mỗi khu làm việc có dải riêng, gắn ở `AppLayout` theo `workspaceTheme()`: `xuong` (bàn xưởng) cho `/xuong/*`, `muasi` (quầy buôn: khăn chàm, bàn tính, bó quạt buộc dây son, phiếu đặt hàng, cân đòn) cho `/mua-si/*`, `dinh` (xà đình: hồi văn thếp vàng, hoành phi, triện son) cho `/quan-tri/*`; `/tai-khoan` và `/thong-bao` lấy dải theo vai trò. Ba dải đều là hình tĩnh, không chạy hiệu ứng. "Thẻ dẫn đường" thu thành một dải mảnh có triện số bước và nút × để tiêu đề trang vẫn nổi nhất. §3: ô chọn có mũi tên riêng (`index.css`), bỏ mũi tên của hệ điều hành. SCR-23 (sản phẩm của xưởng): hai việc chính Sửa / Tạo lô ghim ở đáy thẻ, việc phụ là dòng chữ nhỏ. Điều phối đơn (Admin): trạng thái phần việc dùng `StatusBadge`, tiến độ có thanh. Khung trang quản trị dùng `max-w-page`, mô tả nằm ngay dưới tiêu đề (TASK-MEDIA-05, FR-MEDIA-09). |
| 0.33 | 14/12/2026 | Trí | Đợt UX 32, SCR-33 "Phiếu đặt làm": form chia 4 mục đánh số có triện (Món hàng · Số lượng và ngân sách · Yêu cầu chế tác · Thời hạn), khung rộng `max-w-page`. Cột phải (dính theo khi cuộn ở ≥ 1024 px, tự cuộn nếu màn hình thấp): tờ cáo thị xem trước dùng chính thẻ của SCR-10 (`Notice preview`), cập nhật theo từng chữ gõ; ghi chú ai thấy phần nào theo SRS §6.2; dòng "Còn n mục để đăng" kèm nút Đăng / Lưu nháp / Hủy, rồi danh sách 6 điều kiện đăng (`publishReadiness`, cùng luật với `validateRequestForm`, chạm để nhảy tới mục) và 3 gợi ý "Giúp báo giá sát hơn" không bắt buộc. Trên điện thoại cột này nằm sau form (TASK-RFQ-06, FR-RFQ-01). |
| 0.34 | 14/12/2026 | Trí | Đợt UX 33, SCR-32 "Yêu cầu của tôi": lọc trạng thái bằng một hàng chip (cuộn ngang trên điện thoại, chip đang chọn tự cuộn vào khung) thay cho ô chọn. Mỗi thẻ có dải "Việc tiếp theo" (`nextStep.ts`) kèm nút: Nháp → soạn tiếp và đăng; Đã đăng → chờ báo giá đến hạn nhận; Đang nhận báo giá → so sánh và chốt ngay (FR-RFQ-13 cho chốt trước hạn); quá hạn nhận → nhắc ngày cuối cùng được chốt (hạn nhận + 7 ngày, ADR-04), tô son; Đã chốt / Đang sản xuất → theo dõi tiến độ; Hết hạn → tạo yêu cầu mới. Sửa / Xóa nháp / Hủy yêu cầu thành dòng chữ nhỏ, không còn nút đỏ đặc (TASK-RFQ-06, FR-RFQ-12). |
| 0.35 | 14/12/2026 | Trí | Đợt UX 34: thêm §2.6, màu khu làm việc. `<main data-area>` mang màu khu: chàm cho mua sỉ, lục đồng cho quản trị, gỗ (brand) cho xưởng. Các lớp màu brand thường dùng đổi theo khu bằng CSS, nên nút chính, chip, liên kết, viền nhấn của mọi trang trong khu cùng một sắc. `PageHeader` trong khu có nhãn khu kèm triện và nét bút lông dưới tiêu đề. §3: `Card accent` (vạch trái và góc nhuộm theo màu trạng thái, `urgent` là son) dùng ở danh sách yêu cầu, báo giá, phần việc, sản phẩm, tài khoản, điều phối; `StatusBadge` không còn giãn hết chiều ngang trong cột; số trên "Sổ cái hôm nay" to hơn, mực màu khu. SCR-16 Hồ sơ cá nhân: "danh thiếp" ở đầu trang, gồm triện chữ cái đầu trên nền màu khu có nan quạt chìm, vai trò, tên, email và số điện thoại; form bên dưới không lặp lại email và vai trò. Sau review của Thắng, khu quản trị đổi từ son thẫm sang lục đồng để nút chính không lẫn với nút nguy hiểm màu đỏ (TASK-AUTH-04, TASK-MEDIA-05, FR-MEDIA-09). |
| 0.36 | 22/12/2026 | Trí | Đợt QA 22/12 (1): đồng bộ trang chi tiết trong khu làm việc. Tiêu đề trang (H1) là tên việc đang xem, không còn tiêu đề chung: SCR-34 và SCR-44 lấy tiêu đề yêu cầu, SCR-31 lấy tiêu đề yêu cầu của phần việc; danh mục, người mua hoặc xưởng nằm ở dòng mô tả dưới tiêu đề; thẻ đầu trang đổi tên thành "Tình trạng yêu cầu" / "Tình trạng phần việc" / "Thông tin yêu cầu". SCR-34: trạng thái báo giá dùng `StatusBadge` (cùng nhãn với lịch sử, trước đây bảng ghi "Đang gửi" còn lịch sử ghi "Đang hiệu lực"); khi còn chọn, báo giá rẻ nhất và báo giá xong sớm nhất có nhãn "Giá thấp nhất" / "Xong sớm nhất" (`bidHighlights`, chỉ khi có ≥ 2 báo giá đang hiệu lực; nhãn mà mọi báo giá cùng có thì bỏ, ví dụ khi tất cả cùng ngày hoàn thành). Sau khi chốt, khối này thành "Các báo giá đã nhận" chỉ đọc: không còn cột chọn, ô sắp xếp, dòng mở niêm phong; tóm tắt hiện "Hạn giao hàng" thay cho hạn nhận báo giá. Lịch sử trạng thái dài thì chỉ hiện 6 mốc mới nhất (SCR-44: 8) kèm nút "Xem n mốc trước đó". SCR-31: khung `max-w-page`, từ 1024 px chia hai cột (tình trạng và cập nhật tiến độ bên trái; lô, lịch sử tiến độ, báo bàn giao bên phải); ô phần trăm có thêm `FanRange` bước 5 %, gợi ý số hiện tại; giờ trong lịch sử tiến độ dùng định dạng chung `dd/mm/yyyy hh:mm`. SCR-44: "Hủy yêu cầu vi phạm" gập lại ở cuối trang, nút màu nguy hiểm (TASK-RFQ-07, TASK-RFQ-08, TASK-RFQ-10, FR-RFQ-13, FR-RFQ-16, FR-RFQ-22). |
| 0.37 | 22/12/2026 | Trí | Đợt QA 22/12 (2). SCR-39 Quản lý tài khoản: bỏ lưới thẻ 2 cột, đổi thành một sổ trong một thẻ. Từ 768 px mỗi tài khoản là một dòng có cột Tài khoản (triện chữ cái đầu, tên, email) · Vai trò · Trạng thái (trạng thái tài khoản, kèm trạng thái hồ sơ nếu là nghệ nhân) · Ngày tạo · nút Khóa / Mở khóa cỡ nhỏ, có dòng tiêu đề cột. Trên điện thoại, vai trò, trạng thái, ngày và nút chảy trên 1–2 hàng dưới tên. Tài khoản bị khóa có dòng "Lý do khóa" màu nguy hiểm dưới dòng chính; lỗi xung đột ERR-ADM-09 cũng nằm ngay dưới dòng đó. Mô tả dưới tiêu đề nhắc rằng khóa cần ghi lý do và được ghi nhật ký (TASK-ADM-05, FR-ADM-08, FR-ADM-09, FR-ADM-10). SCR-25 Chi tiết lô: `MilestoneTimeline compact`, ảnh mốc là ảnh nhỏ (bản 300 px) xếp 2 cột cạnh mô tả, trên điện thoại 3 cột dưới mô tả; trang lô 9 mốc ở 1280 px ngắn từ khoảng 6.900 px còn 4.500 px. Trang truy xuất công khai SCR-06 vẫn giữ ảnh lớn (TASK-BATCH-02, FR-BATCH-03). |
| 0.38 | 22/12/2026 | Trí | Đợt UX 35, SCR-30 / SCR-31 "Bến sông phần việc" (TASK-RFQ-08): bốn trạng thái phần việc là bốn bến dọc dòng sông chàm, thuyền chở bó quạt đậu ở bến hiện tại. SCR-30: khối bến có số phần việc mỗi bến (chỉ đọc `meta.total`) thay ô chọn trạng thái, chạm để lọc, chạm lại để bỏ lọc; thẻ có sông thu nhỏ đứng yên. SCR-31: thuyền xuôi từ bến trước vào bến hiện tại, chip chọn nhanh tiến độ 25/50/75/100 %, đóng dấu "Đã bàn giao" (`stampSeal`), lịch sử tiến độ theo giờ Việt Nam. |
| 0.39 | 22/12/2026 | Trí | Đợt UX 36, SCR-20 "Tờ lịch xé" (TASK-RFQ-06): thẻ đầu bảng làm việc xưởng. Lịch bloc treo tường, tờ trên là hôm nay kèm ngày âm và năm can chi (`shared/lib/lunar.ts`, UTC+7); mỗi tờ sau là một hạn chót (hạn nhận báo giá của yêu cầu hợp xưởng chưa báo giá, hạn hoàn thành phần việc chưa bàn giao); "Xé tờ này" / "Về hôm nay". "Việc hôm nay" tối đa 5 dòng, việc gấp trước. |
| 0.40 | 22/12/2026 | Trí | Đợt UX 37, SCR-21 "Quạt hoàn thiện showroom" (TASK-SHOW-02): quạt 12 nan, 5 nan bắt buộc lấy từ `missingForPublish` (BRULE-09), 7 nan nên có chỉ gợi ý, không chặn Công khai; mỗi mục dẫn tới thẻ tương ứng qua hộp xác nhận thay đổi chưa lưu. "Khách sẽ thấy": thẻ xem trước theo bản đã lưu. Danh sách mục thiếu dưới nút Công khai chỉ hiện khi máy chủ từ chối (ERR-SHOW-02). |
| 0.41 | 22/12/2026 | Trí | Đợt UX 38, "Thanh lối tắt xưởng" (TASK-BATCH-02): dưới `md`, Artisan đã duyệt trong `/xuong` có thanh đáy Bảng · Lô · Ghi mốc · Phần việc · Báo giá (`data-dock-bar`, toast nổi lên trên). "Ghi mốc" ở trang một lô mở thẳng SCR-26, chỗ khác mở bảng chọn lô đang sản xuất. §3 `ImageUploader` thêm prop `camera`: nút "Chụp ảnh" (`capture="environment"`) chỉ trên thiết bị cảm ứng; SCR-26 bật. |
| 0.42 | 22/12/2026 | Trí | Đợt UX 39, "Sân đình" (TASK-ADM-03, TASK-ADM-07): SCR-36 ba ô việc (hồ sơ chờ duyệt kèm hồ sơ chờ lâu nhất, yêu cầu đang mở SENT + BIDDING, lối tắt quản trị) và "Sổ bộ gần đây" 6 dòng nhật ký có triện Ấn / Bác / Ghi; không phải thống kê. SCR-37: chip trạng thái có số lượng, nhãn "Chờ N ngày" (son từ 3 ngày), "Nộp lại", phím tắt J / K / Enter và /. |
| 0.43 | 22/12/2026 | Trí | Đợt UX 40, SCR-28 "Thư báo giá" (TASK-BID-02): bản xem trước báo giá dạng thư trên phong bì chàm, dính theo khi cuộn từ `lg`; thước đặt đơn giá so với ngân sách / chiếc của người mua (thấp hơn / sát ±2 % / vượt); dấu sáp "Kín" và ghi chú báo giá kín (BRULE-20 … 22). Gửi thành công đóng dấu "Niêm phong" (sửa: "Phiên bản mới"). |
| 0.44 | 22/12/2026 | Trí | Đợt UX 41, SCR-19 "Lá đơn vào phường nghề" (TASK-ADM-02): ba bước Nộp đơn → Làng xét đơn → Đóng triện (bị từ chối: "Trả đơn để bổ sung"), nút "Xem lại kết quả" khi đang chờ, gợi ý chuẩn bị showroom. Trang của nghệ nhân ghi "Hồ sơ nghệ nhân" trên tiêu đề thay nhãn khu quản trị. |
| 0.45 | 22/12/2026 | Trí | Đợt UX 42, SCR-24 "Sân phơi quạt" (TASK-BATCH-02): mặt quạt dán ảnh thật của sản phẩm (thumbnail công khai từ danh sách sản phẩm của xưởng, cắt theo các nếp đã mở, nếp xen kẽ phủ bóng); thẻ lô có ảnh nhỏ cạnh tên sản phẩm. Không có ảnh thì giữ quạt giấy màu. |
| 0.46 | 23/12/2026 | Trí | SCR-27 "Báo giá của tôi" (TASK-BID-02): thẻ 2 cột như SCR-32, một dòng giá (đơn giá · số lượng · thành tiền), dải "Việc tiếp theo" theo trạng thái báo giá (Sửa hoặc rút / Sửa và gửi lại (FR-BID-04) / Mở phần việc), lọc bằng chip dùng nhãn trạng thái chung. Lịch sử phiên bản (FR-BID-05, TASK-BID-03): các phiên bản nối bằng sợi chỉ, dấu số phiên bản; mỗi phiên bản ghi thay đổi so với phiên bản trước (▼ giảm, ▲ tăng), cùng cách viết với "Bàn trà". SCR-17 (TASK-NTF-02): PageHeader, chip Tất cả / Chưa đọc, danh sách trong thẻ giấy; danh sách ở chuông giữ nguyên. Không đổi API. |
| 0.47 | 23/12/2026 | Trí | SCR-11 chi tiết yêu cầu (TASK-RFQ-06, FR-RFQ-07): ngân sách, người mua, sản phẩm mẫu, số hộ được chia vào cùng lưới với số lượng và các hạn (2 cột từ điện thoại, 4 cột từ lg), "Buyer" thành "Người mua"; công đoạn hiện dạng chip; hàng hành động ở cuối thẻ, việc chính đứng đầu hàng (Gửi / Sửa báo giá, Quản lý yêu cầu, thêm "Mở báo giá và bàn bạc" cho xưởng đã báo giá), Hủy / Xóa nháp là chữ đỏ nhẹ cuối hàng. Không đổi API. |
| 0.48 | 24/12/2026 | Trí | SCR-41 quản lý tin tức (TASK-NEWS-01): trang có khung max-w-page như các trang quản trị khác (trước đó tràn sát mép); một sổ tin: ảnh nhỏ, tiêu đề, trạng thái, nhãn "Tin ghim", loại tin, giờ đăng / sửa; nút chữ nhỏ Xem · Ghim · Sửa · Xóa (đỏ nhẹ) thay cho nút Xóa đỏ đặc mỗi dòng; chip lọc Tất cả / Nháp / Đã đăng. SCR-42: lề trên và breadcrumb "Quản lý tin tức". Không đổi API. |
| 0.49 | 24/12/2026 | Trí | Rà phần thân theo giao diện hiện tại (#244). §1: thêm route lịch sử phiên bản báo giá `/xuong/bao-gia/:bidId/lich-su`, `/mua-si/yeu-cau/:requestId/bao-gia/:bidId/lich-su` (SCR-29 / SCR-35 phụ, TASK-BID-03). §4: SCR-11, SCR-27, SCR-41, SCR-42 sửa theo #234, #232, #237; thêm dòng bố cục cho SCR-07, SCR-09, SCR-12 / 13, SCR-14, SCR-15 (gồm "Mất kết nối" của #229), SCR-16, SCR-17, SCR-19 và màn lịch sử phiên bản. Không đổi API. |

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
| SCR-04 (phụ) | `/treo-thu` | Treo thử quạt (mẫu trong sổ mẫu) | Mọi người | `prod` | Trí | TASK-PROD-03 |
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
| Chàm (nhấn phụ) | `cham` · `cham-dark` · `cham-soft` | `#24477A` · `#1A3358` · `#E4EAF3` | Nhấn phụ, dùng tiết chế: số giờ công trong xưởng quạt, mực chàm của cọ vẽ. Không thay `accent` |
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
| `cham` / `paper` | 8,3 | `cham` / `paper-light` | 8,8 |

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

- **Logo.** SVG nội tuyến gồm vành quạt cong, các nan tre hội tụ tại chốt và chữ **vCraft** bằng `font-display` đậm. Cả hai biến thể có tên truy cập “vCraft”. `size` là chiều rộng tính bằng px. Dùng `full` từ 96 px để chữ dễ đọc (160 px ở khối giới thiệu), `mark` từ 24 px ở nơi hẹp. Thanh điều hướng dùng `mark` dưới 640 px và `full` từ 640 px. Dấu quạt trong `EmptyState` chỉ để trang trí và được ẩn với trình đọc màn hình.
- **Màu logo.** Logo kế thừa `currentColor`. Dùng `text-brand-dark` trên nền giấy dó, `text-paper-light` trên nền tre đậm. Có thể dùng `text-accent` trên `bg-accent-50` khi cần nhấn màu sơn son. Giữ nguyên tỉ lệ, chừa khoảng trống quanh logo, tránh đổ bóng hoặc đặt lên vùng ảnh nhiều chi tiết.
- **Họa tiết.** SVG lặp các nan tre và cung cong trong ô vuông 96 / 72 / 48 px (`sparse` / `regular` / `dense`). Dùng màu kế thừa và độ mờ mặc định 10%. Đặt trong khối `relative isolate`, thêm `-z-10` để nằm sau nội dung và `overflow-hidden` trên khối nếu cần cắt theo góc bo. Lớp họa tiết phủ vùng có sẵn, giữ kích thước bố cục và cho thao tác trỏ đi qua. Dùng sau ảnh bìa hoặc nền của vùng trống, tránh phủ lên chữ hoặc dùng làm tín hiệu trạng thái.

### 2.5. Chủ đề nghệ thuật theo khu

Mỗi khu công khai mở đầu bằng một dải `ThemedHero` (`shared/ui/themes`). Bố cục dải giống trang chủ: nhãn giãn chữ, tên viết bút lông (Water Brush, tải khi cần), dấu son, câu dẫn in nghiêng, đoạn mô tả, rồi chip hoặc nút. Chỉ phông nền thay đổi theo khu:

| Chủ đề | Khu | Nền |
|---|---|---|
| `sonmai` | Hộ làm nghề (SCR-02) | Sơn then đen đỏ, trăng khảm vỏ trứng, núi dát vàng, cành mai son |
| `lua` | Sản phẩm (SCR-04) | Lụa ngà, núi thủy mặc, mặt trời son, trúc mực, cánh đào rơi |
| `hoilang` | Sàn yêu cầu (SCR-10) | Đỏ cờ hội, mặt trống đồng xoay chậm, cờ đuôi nheo, giấy hội |
| `dongho` | Tin tức (SCR-08) | Giấy điệp, cá chép vượt sóng nét khắc gỗ, khung viền in mộc |
| `hoadang` | Bản đồ (SCR-07) | Đêm xanh chàm, trăng rằm, hoa đăng trôi |

- **Bản gọn.** Trang làm việc dùng `compact`: dải thấp hơn, cao theo nội dung trên điện thoại, nên danh sách hoặc bản đồ hiện sớm.
- **Dễ đọc.** Lớp phủ (`--th-scrim`) luôn nằm sau chữ. Dưới 640 px lớp phủ chuyển thành dải dọc đậm hơn.
- **Truy cập.** Dấu son chỉ để trang trí và được ẩn với trình đọc màn hình, nên `<h1>` chỉ đọc tên trang. Mỗi trang vẫn có đúng một `<h1>`.
- **Chuyển động.** Chỉ dùng transform và opacity. Khi bật giảm chuyển động, mọi chuyển động dừng và lớp bụi, cánh hoa, giấy hội được ẩn.
- **Chân trang chung.** Dùng `VillageNightScene`: mái ngói cong viền vàng, đèn lồng, cửa sổ sáng đèn. Chữ trong chân trang đặt trên nền mờ để luôn đọc được.
- **Trang chi tiết.** Đầu trang có `ThemeStrip` (dải mỏng cùng chủ đề với khu) và một khung trong `themes/frames.tsx`:
  - `LacquerFrame` quanh ảnh bìa showroom;
  - `SilkScroll` quanh ảnh sản phẩm. Khung này không dùng transform, để lớp "Soi đèn" vẫn nằm trên lớp tối;
  - `WoodblockFrame` quanh tiêu đề bài tin và tranh của trang lỗi. `CarpMark` đánh dấu cuối bài.
- **Khu làm việc.** `AppLayout` gắn một dải tĩnh theo `workspaceTheme(pathname, role)` (`shared/layout/workspaceTheme.ts`):
  - `xuong` cho `/xuong/*`: bàn gỗ, nan tre, dao chuốt, cuộn chỉ, con dấu;
  - `muasi` cho `/mua-si/*`: khăn chàm, bàn tính, bó quạt buộc dây son, phiếu đặt hàng có dấu, cân đòn;
  - `dinh` cho `/quan-tri/*`: xà đình sơn son, dải hồi văn thếp vàng, hoành phi "Làng quạt Chàng Sơn", hai triện son;
  - `/tai-khoan`, `/thong-bao` lấy dải theo vai trò (Artisan → `xuong`, Buyer → `muasi`, Admin → `dinh`).
- **Chuyển khu.** Bấm một mục trên menu chính thì trang mới xòe ra như quạt từ chốt ở đáy màn hình (`fanSweep.ts`, `index.css`). Các điều hướng khác giữ hiệu ứng cũ. Khi bật giảm chuyển động thì tắt.
- **Giờ và mùa** (`villageSeason.ts`, `SeasonLayer.tsx`):
  - Theo giờ Việt Nam: sáng sớm (5–8 giờ) có sương hồng, ban ngày giữ nguyên, chiều tà (17–19 giờ) ửng cam, đêm phủ chàm.
  - Tết, từ 7 ngày trước mùng 1 đến mùng 7: cành đào và hoa rơi.
  - Trung thu, từ 7 ngày trước Rằm tháng Tám đến 2 ngày sau: đèn ông sao.
  - Muốn demo thì thêm `?gio=sang|ngay|chieu|dem` và `?dip=tet|trungthu|khong` vào đường dẫn. Lựa chọn được nhớ trong phiên.
- **Thành phần đi kèm.** `OrnamentDivider` (mây, sóng, hồi văn) và `SealHeading` dùng cho tiêu đề mục. Xem mẫu đủ 5 chủ đề ở `/__chu-de` (chỉ có ở bản dev).

### 2.6. Màu khu làm việc

`AppLayout` đặt `data-area` lên `<main>` theo `workspaceTheme()` và cung cấp `WorkspaceAreaContext` (`shared/ui/workspaceArea.ts`). Bộ biến màu ở `workspaceArea.css`.

| Khu | Màu chính | Dùng cho |
|---|---|---|
| `xuong` | Gỗ (brand `#8B5A2B`), triện son | `/xuong/*`; hồ sơ và thông báo của Artisan |
| `muasi` | Chàm `#24477A` | `/mua-si/*`; hồ sơ và thông báo của Buyer |
| `dinh` | Lục đồng `#2F5D50`, điểm vàng thếp (không dùng tông đỏ để nút chính không lẫn với nút nguy hiểm) | `/quan-tri/*`; hồ sơ và thông báo của Admin |

- **Đổi màu brand.** Trong `muasi` và `dinh`, các lớp `bg-brand`, `text-brand(-dark)`, `border-brand`, `bg-brand-50/100`, các biến thể có độ trong (`hover:bg-brand-50/60`, `bg-brand-dark/95`, `ring-brand-700/30`) và trạng thái hover / active tương ứng lấy màu khu. Trang không cần sửa gì. Màu nguy hiểm (`accent`, `danger`) giữ nguyên để không lẫn với nút chính.
- **Đầu trang.** `PageHeader` trong khu tự thêm nhãn khu nếu trang chưa đặt nhãn, có triện vuông màu khu, và nét bút lông màu khu dưới `<h1>`.
- **Thẻ theo trạng thái.** `Card accent={statusInfo(kind, status).tone}`: vạch 4 px bên trái và góc giấy nhuộm 9 %. `urgent` (son) dành cho việc đang chờ chính người xem, ví dụ yêu cầu đã quá hạn nhận mà chưa chốt.
- **Nền khu.** Ngay dưới dải tranh có một quầng màu khu rất nhạt, tan dần vào giấy sau khoảng 32 rem.
- **Không chuyển động.** Tầng màu này chỉ là màu, không thêm hiệu ứng.

## 3. Thành phần dùng chung (`apps/web/src/shared/ui`)

Nhập thành phần từ `shared/ui`, ví dụ `import { Button, Card, FormField, Input } from '../../shared/ui';`. Thành phần ảnh dùng chung tự tải ảnh kín hoặc tải tệp lên khi người dùng chọn tệp.

| Thành phần | Đợt | Thuộc tính chính | Ghi chú |
|---|:-:|---|---|
| `Button`, `ButtonLink` | 1 | `variant`: `primary` · `secondary` · `ghost` · `danger`; `size`: `sm` · `md` (mặc định, 44 px) · `lg`; `loading`, `fullWidth`, `icon` | `ButtonLink` là `Link` của React Router có hình nút, nên điều hướng không tải lại trang. `loading` khóa nút và hiện vòng quay mà nút không đổi kích thước. `size="sm"` (36 px) chỉ dùng trong bảng và thanh công cụ trên máy tính. Muốn style nút cho phần tử khác thì dùng `buttonClasses()` |
| `Card`, `CardMedia`, `CardBody` | 1 | `Card`: `interactive` (nổi lên khi rê chuột), `padded`, `as`. `CardMedia`: `ratio` là `1/1` · `4/3` (mặc định) · `3/2` · `16/9` | Thẻ trong lưới đặt ảnh trong `CardMedia`, chữ trong `CardBody`, để ảnh chiếm ≥ 60% diện tích thẻ (FR-MEDIA-09). Mọi thẻ trong một lưới dùng cùng `ratio` |
| `FormField`, `Input`, `Textarea`, `Select` | 1 | `FormField`: `label`, `error`, `hint`, `required`, `id` | `FormField` tự sinh `id` và gắn `aria-invalid`, `aria-describedby`, `aria-required` cho ô nhập bên trong. **Không** dùng thuộc tính `required` gốc, và mọi `<form>` đặt `noValidate`, để trình duyệt không tự hiện bong bóng lỗi (không phải tiếng Việt) chặn trước thông điệp của mình. Khi có `error`, viền ô chuyển đỏ và thông điệp hiện ngay dưới ô (`role="alert"`). Kiểm tra khi rời trường (`onBlur`) và khi gửi (NFR-20.1). Ô nhập cao 44 px, chữ 16 px |
| `ErrorBanner`, `errorMessage()` | 1 | `error` (lỗi bắt được), `title`, `onRetry` | Lỗi của cả khối hoặc cả trang. Truyền thẳng lỗi bắt được từ `apiFetch`: với `ApiError`, banner hiện thông điệp tiếng Việt của máy chủ, kèm mã lỗi nhỏ bên dưới; với lỗi mạng, banner hiện câu "Không kết nối được máy chủ…". Có `onRetry` thì hiện thêm nút "Thử lại" |
| `Skeleton`, `SkeletonText`, `SkeletonCard`, `SkeletonGrid` | 2 | `className` (kích thước); `lines`; `count` | Khung xương giữ đúng kích thước của nội dung thật. `SkeletonCard` khớp với `Card` + `CardMedia 4/3` + `CardBody` |
| `FanLoader` | 3 | `size` (px, mặc định 24), `label` | Quạt nhỏ xòe ra rồi gập lại, dùng khi chờ một thao tác (nút `loading`) hoặc chuyển trang (`NavigationProgress` ở `shared/layout`, hiện sau 150 ms). Bật giảm chuyển động thì đứng yên ở trạng thái mở. Khung xương vẫn dùng cho vùng dữ liệu. |
| `EmptyState` | 2 | `title`, `description`, `action`, `icon` | Dùng khi danh sách trống: nói rõ vì sao trống và gợi ý bước tiếp theo (vd. nút "Tạo sản phẩm") |
| `useConfirm()`, `ConfirmProvider` | 2 | `message`, `title`, `confirmLabel`, `cancelLabel`, `tone` (`danger` cho xóa / rút / bỏ thay đổi) | Hộp xác nhận cho mọi thao tác khó hoàn tác; **không dùng `window.confirm`**. `const askConfirm = useConfirm(); if (!(await askConfirm({ message, confirmLabel: 'Xóa', tone: 'danger' }))) return;`. Dựng bằng `<dialog>` + `showModal()`: khóa tiêu điểm, Esc hoặc bấm nền là Hủy, nút Hủy nhận tiêu điểm đầu. `ConfirmProvider` đã gắn ở `main.tsx` |
| `useToast()`, `ToastProvider` | 2 | `toast.success(message)`, `toast.error(message)` | Lời nhắc ngắn sau một thao tác (con dấu son đóng xuống), tự ẩn sau 3,5 giây, tối đa 3 cái, có nút đóng; thành công đọc qua vùng `aria-live="polite"`, lỗi dùng `role="alert"`. **Chỉ là lời nhắc thêm**: thông báo thành công / lỗi chính vẫn hiện trong trang. Dùng sau khi lưu showroom, sản phẩm, thông tin tài khoản. `ToastProvider` đã gắn ở `main.tsx` |
| `StatusBadge` | 2 | `kind`, `status` | Mỗi trạng thái nghiệp vụ có một nhãn màu thống nhất trên toàn hệ thống (FR-MEDIA-09). Bảng nhãn nằm ở `status.ts`, có test đối chiếu với enum của `openapi.yaml`. Ví dụ: `<StatusBadge kind="batch" status={batch.status} />` |
| `Pagination` | 2 | `meta` (`PageMeta` của API), `param` (mặc định `page`) | Trang hiện tại nằm trên URL `?page=`, các tham số lọc khác được giữ nguyên. Ở 360 px chỉ hiện "Trang x / y" cùng 2 nút trước / sau. Đọc số trang từ URL bằng `parsePageParam(params.get('page'))` |
| `PageHeader` | 2 | `title`, `description`, `breadcrumbs`, `actions` | Mỗi trang có đúng một `<h1>`, đặt trong `PageHeader`. Trên màn hình hẹp, các nút hành động xuống dòng dưới tiêu đề |
| `Logo` | 4 | `variant`: `full` (mặc định) · `mark`; `size` (chiều rộng theo px, mặc định 160 / 48); `className` | SVG nội tuyến, tên truy cập “vCraft”, màu kế thừa từ phần tử cha |
| `FanPattern` | 4 | `density`: `sparse` · `regular` (mặc định) · `dense`; `opacity` (0–1, mặc định 0,1); `className` | Nền SVG trang trí phủ khối cha có định vị, ẩn với trình đọc màn hình |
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

Khung `AppLayout` đặt thanh điều hướng trước nội dung và chân trang ở cuối. Thanh điều hướng dính ở đầu trang từ 640 px. Nội dung nằm trong `max-w-page`, có lề trong 16 px. Mỗi trang dùng `PageHeader` cho tiêu đề và hành động chính. Trên di động, các khối xếp theo thứ tự đọc dưới đây.

Trong các bảng, cột “Thành phần và trạng thái” cho biết vùng đặt khung xương khi đang tải, `EmptyState` khi tải thành công mà danh sách trống và `ErrorBanner` khi tải lỗi. Giữ tiêu đề, bộ lọc và các khối đã tải khi một khối độc lập gặp lỗi. `SkeletonGrid` khớp lưới thẻ, `Skeleton` khớp khung ảnh hoặc hàng bảng, `SkeletonText` khớp khối chữ. Form hiển thị lỗi ngay tại `FormField` và đặt `ErrorBanner` ở đầu form khi lỗi tải hoặc lỗi gửi của cả form.

Các lưới ảnh dùng `Card`, `CardMedia` và `ImageFrame`. Dùng thumbnail tải lười cho ảnh danh sách ngoài màn hình, medium cho ảnh chi tiết và ảnh nhật ký, large cho ảnh bìa. Giữ tỉ lệ khung khi tải và khi ảnh lỗi. Các lưới thuộc FR-MEDIA-09 dành ít nhất 60% diện tích thẻ cho ảnh và dùng cùng tỉ lệ trong từng lưới.

### 4.1. Khu vực công khai

| Màn hình                    | Di động (360 px)                                                                                                                                                              | Máy tính (≥ 1024 px)                                                                                                                      | Thành phần và trạng thái                                                                                                                                             |
| --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SCR-01 · Trang chủ          | Quạt gập trên nền mực → người xem kéo sang hai bên (hoặc bấm, hoặc dùng phím mũi tên) để mở; mở hết thì 7 nhóm nếp quạt là 7 chương (câu chuyện, công đoạn, danh bạ hộ, sản phẩm, bản đồ, tin tức, sàn yêu cầu) → danh sách 7 chương dạng nút (thay 5 lối vào) → Câu chuyện làng → Chín công đoạn (ảnh trên, chữ dưới) → "Ngõ làng" lúc hoàng hôn (dây phơi quạt sản phẩm mới, dãy nhà hộ tiêu biểu) → "Bảng tin đình làng" ban đêm (tin mới, cáo thị yêu cầu đang nhận báo giá) → "Cổng làng" dưới trăng (3 vòm tam quan theo vai trò). Trên di động lá quạt chỉ ghi số chương. | Giữ thứ tự; quạt rộng tối đa 768 px, tên chương ghi trên lá quạt; câu chuyện chia 2 : 3 cột; công đoạn có cột trái là quạt dính (sticky) tự dựng theo vị trí cuộn (ống tre → nan → khung → giấy → tranh → nan cái → gập thử → dấu Hoàn thành), cột phải là 9 bước; dây phơi 8 quạt võng theo dây, nhà hộ 1 hàng (dưới 1024 px cuộn ngang có snap); bảng tin 2 cột giữa hai cột đình (tin | cáo thị), dưới 1024 px xếp dọc, ẩn cột đình; 3 vòm cổng 1 hàng từ 768 px, nhỏ hơn thì xếp dọc và tự mở khi cuộn tới. | `FanHero` (`features/home/fan/`): vai trò `slider` 0–100, có nút Mở / Gập quạt và liên kết "Bỏ qua, xem nội dung". Bật giảm chuyển động thì quạt mở sẵn; đã mở trong phiên thì giữ trạng thái mở (`sessionStorage`). `FanPattern` sau quạt, `VillageLane`, `DinhBoard`, `VillageDoors`, nét vẽ chung ở `villageArt.tsx` (`features/home/village/`); chuyển động chỉ dùng transform / opacity, chạy một lần, tắt khi giảm chuyển động. Trạng thái nằm trong từng khối dữ liệu. |
| SCR-02 · Danh bạ hộ         | Tiêu đề → "Phiên chợ": dây cờ, biển chợ (số gian, số gian đang mở) → hai biển gỗ lọc "Loại quạt", "Công đoạn" xếp dọc → gian hàng một cột, mỗi gian có đường gạch dưới chân → phân trang. | Hai biển lọc cùng hàng; gian hàng 2 cột (≥ 640 px), 3 cột (≥ 1024 px); chỗ trống cuối dãy là khóm tre. | `MarketStreet`, `MarketFilters` (`features/show/directory/`): mỗi gian là một link tới showroom, quạt treo là ảnh sản phẩm công khai của hộ (`listProducts`), đèn lồng sáng khi đang mở cửa. `EmptyState`, `ErrorBanner`, `Skeleton` nằm trong khung chợ, dưới bộ lọc. |
| SCR-03 · Showroom           | Ảnh bìa → tên hộ và nhãn mở cửa → lần lượt các khối giới thiệu, chuyên môn, chứng nhận, ảnh, sản phẩm, lô gần đây, vị trí, giờ mở cửa và liên hệ. Lưới ảnh và sản phẩm 2 cột. | Bìa và phần nhận diện toàn hàng. Nội dung chính và cột bản đồ, giờ mở cửa, liên hệ chia 2:1; lưới ảnh và sản phẩm 4 cột trong vùng chính. | `ImageFrame`, `Card`, `ButtonLink`. Khung xương giữ chỗ bìa và nội dung; lỗi showroom dưới tiêu đề; các danh sách sản phẩm, ảnh và lô có trạng thái trong từng khối. |
| SCR-04 · Danh sách sản phẩm | Tiêu đề → tìm kiếm, lọc hộ và phân loại, sắp xếp xếp dọc → lưới 2 cột → phân trang.                                                                                           | Tìm kiếm và các bộ lọc cùng thanh; lưới 4 cột, phân trang dưới lưới.                                                                      | `Input`, `Select`, `Card`, `Pagination`. Trạng thái thay lưới dưới thanh tìm lọc.                                                                                    |
| SCR-05 · Chi tiết sản phẩm  | Ảnh chính và dải ảnh nhỏ → tên, thông tin, giá tham khảo → liên kết showroom và yêu cầu báo giá theo mẫu → lô gần đây (1 cột).                                                | Thư viện ảnh và thông tin chia 3:2; lô gần đây bên dưới, 3 cột.                                                                           | `ImageFrame`, `Card`, `ButtonLink`, `StatusBadge`. Khung xương giữ chỗ ảnh và thông tin; lỗi chi tiết dưới tiêu đề; trạng thái lô trong khối lô.                     |
| SCR-06 · Trang QR của lô    | Một cột: bìa và tóm tắt hộ → thẻ sản phẩm và lô, nhãn đặc biệt → dòng thời gian dọc có ảnh minh chứng → nút lớn đến showroom và bản đồ.                                       | Giữ một cột căn giữa và thứ tự như trên; ảnh và dòng thời gian theo chiều rộng cột.                                                       | `ImageFrame`, `Card`, `StatusBadge`, `ButtonLink`. Khung xương theo bìa, thẻ và dòng thời gian; lỗi tra cứu tại vùng nội dung; trạng thái mốc trong dòng thời gian. Đầu dòng thời gian có thanh dính (sticky) với quạt nhỏ: mỗi mốc là một nếp, cuộn tới mốc nào nếp đó mở và thẻ mốc được làm nổi; lô đang sản xuất còn các nếp chờ nét đứt, lô hoàn thành xòe trọn kèm dấu "Hoàn thành". |
| SCR-08 · Danh sách tin tức  | Tiêu đề → lọc loại → tin ghim → lưới tin 2 cột → phân trang.                                                                                                                  | Thanh lọc ngang, tin ghim ở hàng riêng, lưới tin 4 cột.                                                                                   | `Select`, `Card`, `Pagination`. Trạng thái nằm ở khối tin ghim và kết quả dưới bộ lọc.                                                                               |
| SCR-10 · Sàn yêu cầu        | Tiêu đề, nút đăng → lọc trạng thái và danh mục → thẻ tóm tắt 1 cột → phân trang.                                                                                              | Nút đăng cạnh tiêu đề, lọc cùng hàng, thẻ 2 cột.                                                                                          | `ButtonLink`, `Select`, `Card`, `StatusBadge`, `Pagination`. Hiện nhãn phù hợp và đã báo giá theo quyền; trạng thái thay kết quả dưới bộ lọc.                        |
| SCR-11 · Chi tiết yêu cầu   | Một cột: tóm tắt → số báo giá và số hộ được chia → chi tiết, tệp và ngân sách theo quyền → hành động theo quyền.                                                              | Tóm tắt toàn hàng; chi tiết bên trái, số liệu và hành động bên phải (2:1).                                                                | `Card`, `StatusBadge`, `Button` / `ButtonLink`. Khung xương và lỗi dưới tiêu đề; phần tệp trống hiển thị trong vùng tệp nếu người xem có quyền.                      |

#### SCR-04 · Tường quạt và sổ mẫu (v0.10)

- **Tường quạt** (mặc định, lưu lựa chọn trong `localStorage` `vcraft:prod-view`; nút "Lưới" trả về lưới thẻ cũ). Mỗi hàng là một sào tre, sản phẩm treo bằng dây; ảnh cắt theo hình quạt (`clip-path` đa giác, cùng số điểm với khung chữ nhật). Rê chuột hoặc focus bằng bàn phím thì quạt mở ra thành ảnh đầy đủ; trên màn cảm ứng, quạt nằm ở dải giữa màn hình tự mở. Thẻ giá giấy dưới quạt luôn hiện tên, giá tham khảo, tên hộ. Quạt đung đưa nhẹ, chuột lướt nhanh hoặc cuộn trang tạo "gió" (con lắc tắt dần, một vòng `requestAnimationFrame`, ngủ khi đứng yên). `prefers-reduced-motion` tắt đung đưa, gió và hiệu ứng mở.
- **Mới treo lên sạp:** trang 1, không lọc, sắp "Mới nhất": sản phẩm mới nhất treo lớn ở đầu kèm nút "Xem chi tiết", "Thêm vào sổ mẫu". Ảnh này là LCP (`priority`, bản medium).
- **Xếp theo màu:** đọc màu chủ đạo của ảnh thumb ngay trên trình duyệt (canvas 32 × 32, histogram sắc độ), xếp các sản phẩm **của trang đang xem** từ đỏ → vàng → xanh → lam, ảnh trung tính để cuối; dải màu hiện trên tường, thẻ giá có chấm màu. Quạt trượt về chỗ mới bằng View Transitions. Không cần API hay hợp đồng mới.
- **Sổ mẫu** (thay giỏ hàng, BRULE-10): nút "+" trên thẻ giá, nút ở SCR-05, hoặc kéo quạt thả vào cuốn sổ ở góc phải dưới (quạt bay vào sổ). Tối đa 6 mẫu, lưu `localStorage` `vcraft:so-mau` trên máy. Bảng "So sánh": giá (đánh dấu thấp nhất), hộ, phân loại, chất liệu, kích thước, số lô có QR. Buyer / Guest có nút "Gửi yêu cầu báo giá cho cả sổ": mở SCR-13 với `referenceProductId` = mẫu đầu, `?mau=so-mau` điền sẵn mô tả liệt kê mọi mẫu (tên, hộ, giá, link).

#### SCR-05 · Gian trưng bày một chiếc quạt (v0.11)

- **Quạt xòe:** ảnh chính hiện như quạt gập, nan tre xòe ra rồi giấy mở thành ảnh đầy đủ (Web Animations, `clip-path` cùng số điểm với tường quạt; khoảng 2 giây, đổi ảnh trong thư viện thì xòe nhanh 0,65 giây). Đi từ tường quạt sang, View Transitions đặt ảnh đúng chỗ quạt gập. Kính lúp vẫn dùng như cũ. Giảm chuyển động: không chạy.
- **Dấu son của hộ:** tên hộ khắc trong ấn đỏ ở góc thẻ thông tin (1–2 từ một dòng, tối đa 3 dòng, bỏ bớt từ chung "Xưởng", "Cơ sở"… khi tên dài), đóng xuống khi cuộn tới.
- **Bàn tính sỉ:** thanh kéo 100 – 10.000 chiếc (thang log), nút nhanh 500 / 1.000 / 2.000 / 5.000, ô nhập tới 1.000.000. Hiện số lượng, tổng theo giá tham khảo và ghi rõ chỉ là ước lượng; bên phải là đống bó quạt (mỗi hình 100 chiếc). Buyer / Guest có nút "Yêu cầu báo giá cho N chiếc": mở SCR-13 với `referenceProductId` và `?soLuong=N`, form điền sẵn số lượng.
- **Lô gần đây:** mỗi lô là một thẻ giấy treo trên sào, có mã QR thật (`publicUrl`, cùng mã in trên lô), mã lô, tên sản phẩm, trạng thái. Quét màn hình bằng điện thoại mở SCR-06; bấm thẻ mở SCR-06 trong trang.
- **Cùng treo ở {hộ}:** tối đa 5 sản phẩm khác của hộ trên một sào (tường quạt, tiêu đề thẻ `h3`), liên kết "Xem cả sạp của hộ" tới SCR-04 lọc theo hộ.

#### SCR-10 · Bảng cáo thị, loa làng, bến hạn (v0.12)

- **Loa làng** (trên bộ lọc): loa phường chạy chữ các tin của sàn: cáo thị mới dán, cáo thị sắp hết hạn, số báo giá kín. Chỉ dùng trường của `QuoteRequestSummary` (không giá, không tên hộ, không tên Buyer). Tự gọi `listQuoteRequests?state=OPEN` mỗi 30 giây khi tab đang mở (AJAX, không tải lại trang); thay đổi mới (cáo thị mới, thêm báo giá) in đậm, loa phát sóng, trình đọc màn hình đọc qua `role="status"`. Rê chuột / focus dừng chạy chữ; nút "Tắt loa" (lưu `localStorage` `vcraft:loa-lang`) chỉ hiện tin mới nhất. Giảm chuyển động: không chạy chữ.
- **Kiểu xem** (lưu `localStorage` `vcraft:rfq-view`):
  - **Bảng cáo thị** (mặc định): bảng gỗ ở đình có mái ngói và biển "Cáo thị · Đặt làm sỉ"; mỗi yêu cầu là tờ giấy dó ghim chốt tre, hơi xiên. Giấy ngả vàng và quăn góc theo thời gian đã trôi của hạn nhận báo giá; dấu "Mới dán" (< 24 giờ), "Sắp hết hạn" (< 2 ngày), "Đã ngừng nhận" (rách góc). Đơn từ 2.000 chiếc chiếm tờ rộng gấp đôi (≥ 900 px). Giữ quạt trạng thái, nén hương, phong bì niêm phong của đợt 6; nhãn "Phù hợp" thành ấn đỏ "Hợp nghề xưởng bạn".
  - **Bến hạn:** các yêu cầu đang nhận báo giá là thuyền trên sông; bến bên phải là hạn chót, vị trí ngang theo số ngày còn lại (thang tuyến tính co theo hạn xa nhất), cỡ thuyền theo số lượng, màu buồm theo danh mục. Thuyền cùng hạn quây thành đội quanh mốc của mình, không đè nhau. Mỗi thuyền là liên kết tới SCR-11 có nhãn đọc đủ tên, số lượng, thời gian còn lại, số báo giá. Màn hẹp cuộn ngang trong khung sông.
  - **Danh sách:** lưới thẻ như cũ.

### 4.2. Khu vực Artisan

| Màn hình                             | Di động (360 px)                                                                                                                                    | Máy tính (≥ 1024 px)                                                                               | Thành phần và trạng thái                                                                                                                                                             |
| ------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| SCR-20 · Bảng làm việc               | Một cột: showroom và lối tắt → yêu cầu phù hợp → báo giá đang chờ → phần việc đang làm.                                                             | Lưới 2 cột theo thứ tự đọc.                                                                        | `Card`, `StatusBadge`, `ButtonLink`. Trạng thái trong từng khối dữ liệu.                                                                                                             |
| SCR-21 · Quản lý showroom            | Một cột: trạng thái → hồ sơ xưởng → chứng nhận → thư viện ảnh → chuyên môn → vị trí và giờ mở cửa → tùy biến → mục còn thiếu, xem trước, công khai. | Cột chính gồm các thẻ biên tập; cột bên gồm trạng thái, mục còn thiếu, xem trước, công khai (2:1). | `Card`, `FormField`, `ImageUploader`, `StatusBadge`, `Button`. Khung xương theo thẻ; lỗi tải dưới tiêu đề, lỗi lưu tại thẻ; trạng thái trống ngay trong chứng nhận và thư viện ảnh.  |
| SCR-22 · Sản phẩm của tôi            | Tiêu đề và nút tạo → lọc trạng thái → lưới sản phẩm 2 cột có lối tắt tạo lô → phân trang.                                                           | Lọc ngang, lưới 4 cột, phân trang dưới lưới.                                                       | `Card`, `StatusBadge`, `ButtonLink`, `Select`, `Pagination`. Trạng thái thay lưới dưới bộ lọc; danh sách trống gợi ý tạo sản phẩm.                                                   |
| SCR-23 · Form sản phẩm               | Một cột: nội dung → "Lá quạt thử" (ảnh bìa cắt hình quạt, tên, giá, nhóm màu) → ảnh → trạng thái → lưu.                                                                                                         | Nội dung và ảnh chia 2:1; trạng thái và lưu ở cuối.                                                | `FormField`, `Input`, `Textarea`, `Select`, `ImageUploader`, `Button`. Khung xương khi tải bản sửa; ảnh trống hiện trong bộ tải; lỗi theo quy tắc form.                              |
| SCR-24 · Lô của tôi                  | Tiêu đề và nút tạo lô → lọc sản phẩm và trạng thái → "Sân phơi quạt": thẻ lô 1 cột, trên mỗi thẻ là quạt xòe theo số mốc, bóng theo giờ → phân trang.                                                                     | Bộ lọc cùng hàng, bảng lô toàn chiều rộng, phân trang dưới bảng.                                   | `Select`, `Card`, `StatusBadge`, `Button`, `Pagination`. Trạng thái thay vùng kết quả; danh sách trống gợi ý tạo lô.                                                                 |
| SCR-25 · Chi tiết lô                 | Một cột: thông tin lô và phần việc đã gắn → QR và nút tải → "Tem treo cán quạt" → "Thẻ tre khắc vạch" (cuộn ngang) → dòng thời gian có ảnh → thêm mốc, hoàn thành.                                           | Thông tin và dòng thời gian bên trái, QR, phần việc và thao tác bên phải (2:1).                    | `Card`, `StatusBadge`, `ImageFrame`, `Button` / `ButtonLink`. Khung xương và lỗi ở vùng chi tiết; dòng thời gian trống gợi ý thêm mốc; lỗi tải riêng của mốc nằm tại dòng thời gian. |
| SCR-26 · Form mốc nhật ký            | Một cột: công đoạn (chọn sẵn công đoạn kế tiếp) hoặc tự đặt → ngày → mô tả → "Khung ngắm" theo công đoạn → ảnh minh chứng → lưu.                                                                         | Form căn giữa; công đoạn và ngày cùng hàng 2 cột, mô tả và ảnh toàn hàng.                          | `FormField`, `Select`, `Input`, `Textarea`, `ImageUploader`, `Button`. Khung xương khi tải bản sửa; ảnh trống hiện trong bộ tải; lỗi theo quy tắc form.                              |
| SCR-27 · Báo giá của tôi             | Tiêu đề → lọc trạng thái → thẻ báo giá 1 cột → phân trang.                                                                                          | Bộ lọc ngang, bảng báo giá toàn chiều rộng, phân trang dưới bảng.                                  | `Select`, `Card`, `StatusBadge`, `Pagination`. Trạng thái thay vùng kết quả dưới bộ lọc.                                                                                             |
| SCR-28 · Form báo giá                | Một cột: tóm tắt yêu cầu → đơn giá, số lượng, ngày và cảnh báo trễ → ghi chú, ảnh mẫu → thành tiền → gửi / lưu.                                     | Form bên trái, tóm tắt yêu cầu và thành tiền bên phải (2:1); thao tác ở cuối form.                 | `Card`, `FormField`, `ImageUploader`, `Button`. Khung xương khi tải yêu cầu hoặc báo giá; ảnh mẫu trống hiện trong bộ tải; lỗi theo quy tắc form.                                    |
| SCR-29 · Chi tiết báo giá và bàn bạc | Một cột: báo giá hiệu lực và hành động → lịch sử phiên bản → tin nhắn và trạng thái kênh.                                                           | Báo giá và lịch sử bên trái, kênh bàn bạc bên phải (2:1).                                          | `Card`, `StatusBadge`, `Button`, `Textarea`. Trạng thái tách theo chi tiết, lịch sử và kênh; tin nhắn trống hiện trong vùng hội thoại.                                               |
| SCR-30 · Phần việc của tôi           | Tiêu đề → lọc trạng thái → thẻ phần việc 1 cột có nhãn trễ hạn → phân trang.                                                                        | Bộ lọc ngang, bảng phần việc toàn chiều rộng.                                                      | `Select`, `Card`, `StatusBadge`, `Pagination`. Trạng thái thay vùng kết quả dưới bộ lọc.                                                                                             |
| SCR-31 · Chi tiết phần việc          | Một cột: số lượng, đơn giá, hạn, liên hệ Buyer → tiến độ → lô → thao tác sản xuất và bàn giao → bàn bạc.                                            | Tiến độ, lô và thao tác bên trái; tóm tắt, liên hệ và bàn bạc bên phải (2:1).                      | `Card`, `StatusBadge`, `FormField`, `Button`. Khung xương và lỗi ở vùng chi tiết; trạng thái lô và tin nhắn trong từng khối.                                                         |

### 4.3. Khu vực Buyer

| Màn hình                             | Di động (360 px)                                                                                                                                 | Máy tính (≥ 1024 px)                                                                                                           | Thành phần và trạng thái                                                                                                                                |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SCR-32 · Yêu cầu của tôi             | Tiêu đề và nút tạo → lọc trạng thái → thẻ có số báo giá (1 cột) → phân trang.                                                                    | Bộ lọc ngang, bảng yêu cầu toàn chiều rộng, phân trang dưới bảng.                                                              | `Select`, `Card`, `StatusBadge`, `ButtonLink`, `Pagination`. Trạng thái thay kết quả dưới bộ lọc.                                                       |
| SCR-33 · Form yêu cầu                | Một cột: nội dung yêu cầu → số lượng, hạn và ngân sách → tệp đính kèm → lưu nháp, đăng.                                                          | Form 2 cột cho các trường ngắn; mô tả, tệp và hành động toàn hàng.                                                             | `FormField`, `Input`, `Textarea`, `Select`, `ImageUploader`, `Button`. Khung xương khi tải bản sửa; tệp trống hiện trong bộ tải; lỗi theo quy tắc form. |
| SCR-34 · Quản lý yêu cầu             | Một cột: tóm tắt, nút sửa / hủy → bảng so sánh cuộn trong khung và ô chọn → tổng đã chọn / còn thiếu và nút chốt → phần việc sau chốt → lịch sử. | Tóm tắt và hành động cùng hàng; bảng so sánh toàn chiều rộng, thanh tổng và chốt ngay dưới; phần việc 2 cột, lịch sử bên dưới. | `Card`, `StatusBadge`, `Button` và hộp xác nhận. Trạng thái riêng cho bảng báo giá, phần việc và lịch sử; lỗi chốt cạnh thanh tổng.                     |
| SCR-35 · Chi tiết báo giá và bàn bạc | Một cột: nội dung báo giá và liên kết showroom → lịch sử phiên bản → tin nhắn và trạng thái kênh.                                                | Nội dung và lịch sử bên trái, kênh bàn bạc bên phải (2:1).                                                                     | `Card`, `StatusBadge`, `ButtonLink`, `Textarea`, `Button`. Trạng thái tách theo chi tiết, lịch sử và kênh; tin nhắn trống hiện trong vùng hội thoại.    |

### 4.4. Khu vực Admin

| Màn hình                       | Di động (360 px)                                                                                                                              | Máy tính (≥ 1024 px)                                                                             | Thành phần và trạng thái                                                                                                                                |
| ------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------------------------------------------------------- |
| SCR-36 · Bảng làm việc         | Một cột: số hồ sơ chờ duyệt → lối tắt.                                                                                                        | Hai cột: số hồ sơ và lối tắt.                                                                    | `Card`, `ButtonLink`. Khung xương và lỗi ở thẻ số liệu; khi không có hồ sơ, hiển thị số 0.                                                              |
| SCR-37 · Hàng chờ duyệt        | Tiêu đề → lọc trạng thái → thẻ hồ sơ 1 cột, CCCD che → phân trang.                                                                            | Thanh lọc ngang, bảng hồ sơ toàn chiều rộng, CCCD che, phân trang dưới bảng.                     | `Select`, `Card`, `StatusBadge`, `Pagination`. Trạng thái thay kết quả dưới bộ lọc.                                                                     |
| SCR-38 · Chi tiết hồ sơ        | Một cột: hồ sơ và ảnh → lịch sử nộp → duyệt hoặc từ chối có lý do.                                                                            | Hồ sơ và ảnh bên trái, lịch sử và hành động bên phải (2:1).                                      | `Card`, `ProtectedImage`, `StatusBadge`, `Button`, `FormField`. Khung xương và lỗi ở chi tiết; trạng thái lịch sử trong vùng lịch sử.                   |
| SCR-39 · Quản lý tài khoản     | Tiêu đề → tìm kiếm và lọc → thẻ 1 cột có thao tác khóa / mở khóa → phân trang.                                                                | Tìm kiếm và lọc cùng hàng, bảng toàn chiều rộng, thao tác ở cột cuối.                            | `Input`, `Select`, `Card`, `StatusBadge`, `Button`, `Pagination`. Trạng thái thay kết quả; lỗi thao tác cạnh hộp xác nhận hoặc hàng tương ứng.          |
| SCR-40 · Tạo tài khoản Artisan | Một cột, lần lượt thông tin tài khoản → hồ sơ → ảnh → tạo; sau thành công hiện mật khẩu ban đầu một lần.                                      | Một khung form căn giữa; các trường ngắn 2 cột trong từng bước, vùng mật khẩu ban đầu toàn hàng. | `Card`, `FormField`, `ImageUploader`, `Button`. Khung xương trong nhóm dữ liệu tham chiếu khi tải; ảnh trống trong bộ tải; lỗi theo quy tắc form.       |
| SCR-41 · Quản lý tin tức       | Tiêu đề và nút tạo → thẻ tin 1 cột có nhãn nháp / đã đăng và thao tác sửa, xóa, ghim → phân trang.                                            | Nút tạo cạnh tiêu đề, bảng tin toàn chiều rộng với cột thao tác ở cuối.                          | `Card`, `StatusBadge`, `Button` / `ButtonLink`, `Pagination`. Trạng thái thay danh sách; khi trống gợi ý tạo tin.                                       |
| SCR-42 · Form tin tức          | Một cột: tiêu đề và loại → nội dung → ảnh → lưu nháp, đăng.                                                                                   | Nội dung chính và vùng ảnh chia 2:1, hành động dưới form.                                        | `FormField`, `Input`, `Select`, `Textarea`, `ImageUploader`, `Button`. Khung xương khi tải bản sửa; ảnh trống hiện trong bộ tải; lỗi theo quy tắc form. |
| SCR-43 · Bảng điều phối đơn    | Tiêu đề → thẻ yêu cầu 1 cột, mở rộng để xem phân bổ theo hộ → phân trang.                                                                     | Bảng toàn chiều rộng; phân bổ chỉ đọc ở hàng mở rộng ngay dưới yêu cầu.                          | `Card`, `StatusBadge`, `ButtonLink`, `Pagination`. Trạng thái tại vùng kết quả và phần phân bổ mở rộng nếu phần này tải riêng.                          |
| SCR-44 · Chi tiết yêu cầu      | Một cột: nội dung và ghi chú audit → số báo giá và hủy vi phạm khi còn mở; khi đã đóng, lần lượt báo giá, kênh, phần việc và lịch sử chỉ đọc. | Nội dung và các khối chỉ đọc bên trái, trạng thái và hành động được phép bên phải (2:1).         | `Card`, `StatusBadge`, `Button`. Trạng thái trong từng khối dữ liệu; lỗi thao tác cạnh hộp hủy vi phạm.                                                 |
| SCR-45 · Nhật ký quản trị      | Tiêu đề → lọc thời gian, loại, người thực hiện → mục nhật ký chỉ đọc 1 cột → phân trang.                                                      | Bộ lọc cùng hàng, bảng nhật ký toàn chiều rộng.                                                  | `FormField`, `Input`, `Select`, `Card`, `Pagination`. Trạng thái thay kết quả dưới bộ lọc.                                                              |

### 4.5. Bổ sung các đợt UX 24 … 34 (v0.25 … 0.35)

Chi tiết từng mục xem dòng changelog cùng số phiên bản ở đầu tài liệu.

- **SCR-01, "Chín công đoạn" (0.25):** quạt minh họa kể từng công đoạn bằng hoạt cảnh tính từ tiến độ cuộn, không có vòng lặp riêng.
- **SCR-03, catalogue sỉ (0.27):** nút "Tải catalogue sỉ" cuối khối sản phẩm. Bản in gồm bìa và các trang 9 mẫu, mẫu nổi bật đứng đầu, ghi "giá tham khảo, không phải giá bán" (BRULE-10). Số "còn N mẫu khác" tính theo số mẫu đã in.
- **SCR-04 / SCR-05 → `/treo-thu`, "Treo thử quạt" (0.29):** đặt các mẫu trong sổ mẫu lên ảnh không gian của người xem. Ảnh chỉ xử lý trên máy, không tải lên. Nút "Gửi yêu cầu báo giá với các mẫu này" mở SCR-33 với `?mau=so-mau`; form ghi mỗi mẫu thành một dòng mô tả. Đây là phần cộng thêm cho FR-RFQ-01, không phải FR riêng.
- **SCR-06, phiếu nguồn gốc A5 (0.26):** nút "In phiếu nguồn gốc" (chỉ khi lô có mốc). Ngày in theo giờ Việt Nam. Danh sách công đoạn tối đa 12 mốc, phần còn lại ghi "và N mốc khác", để mã QR và dấu vân tay luôn nằm trong tờ.
- **SCR-06, "Thiệp khoe lô" (0.31):** ảnh thiệp vẽ trên canvas để chia sẻ. Khối công đoạn tự co hoặc rút gọn để không đè lên chân trang có mã QR.
- **SCR-26, "Kể cho máy ghi" (0.30):** đọc để ghi mô tả mốc bằng Web Speech API tiếng Việt. Nút chỉ hiện khi trình duyệt hỗ trợ. Các cụm "dấu chấm", "xuống dòng"… đổi thành dấu câu, chữ đầu câu được viết hoa.
- **SCR-29 / SCR-35, "Bàn trà" (0.28):** kênh bàn bạc đặt trên mặt bàn trà, tin nhắn và phiên bản báo giá xếp theo dòng thời gian giờ Việt Nam. Tự cuộn xuống tin mới khi người xem đang ở cuối danh sách hoặc vừa tự gửi tin. Chỉ thông báo tin mới cho trình đọc màn hình một lần.
- **Khu làm việc, SCR-32 / SCR-33 (0.32 … 0.35):** dải khu và màu khu ở §2.5, §2.6. SCR-33 "Phiếu đặt làm" có 4 mục đánh số, xem trước tờ cáo thị ngay khi nhập. SCR-32 có hàng chip lọc trạng thái và dải "Việc tiếp theo" trên từng yêu cầu.

### 4.6. Bổ sung các đợt UX 35 … 42 (v0.38 … 0.45)

Chi tiết từng mục xem dòng changelog cùng số phiên bản ở đầu tài liệu. Các đợt này không đổi API hay hợp đồng.

- **SCR-30 / SCR-31, "Bến sông phần việc" (0.38):** bến = trạng thái phần việc; số mỗi bến lấy từ `meta.total` (một request `page=1` mỗi bến). Nước và thuyền chỉ chuyển động khi đang thấy (`useDecorLive`), sông trên thẻ danh sách đứng yên.
- **SCR-20, "Tờ lịch xé" (0.39):** ngày âm tính trên máy (thuật toán Hồ Ngọc Đức, UTC+7), kiểm tra bằng các ngày Tết / Trung thu đã dùng ở `villageSeason`. Xé tờ chỉ là cách xem, không thay đổi dữ liệu.
- **SCR-21, "Quạt hoàn thiện" (0.40):** web không tự quyết điều kiện công khai; nan bắt buộc đọc đúng `missingForPublish`.
- **Thanh lối tắt xưởng (0.41):** chỉ dưới `md`, ẩn ở `/xuong/ho-so` và form mốc. Bảng chọn lô dùng `<dialog>` gốc (Esc, bấm nền để đóng).
- **SCR-36 / SCR-37, "Sân đình" (0.42):** phím tắt bỏ qua khi đang gõ trong ô nhập hoặc có Ctrl / Alt / ⌘.
- **SCR-28, "Thư báo giá" (0.43):** thước ngân sách chỉ hiện khi yêu cầu có ngân sách; so theo đơn giá / chiếc, không theo tổng.
- **SCR-24, ảnh trên sân phơi (0.45):** danh sách lô không có ảnh, nên đọc danh sách sản phẩm của xưởng một lần (tối đa 5 trang) để tra ảnh theo id sản phẩm; ảnh riêng tư bỏ qua.
- **SCR-19, "Lá đơn" (0.44):** khi hồ sơ đã duyệt, luồng có sẵn làm mới phiên và chuyển sang `/xuong`.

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

### Danh mục rà soát ảnh và trạng thái

- Dùng `ImageFrame` cho ảnh từ máy chủ, kể cả ảnh kín. Chọn `thumb` cho thẻ, ảnh đại diện và ảnh xem trước, `medium` cho chi tiết và nhật ký, `large` cho bìa hoặc ảnh phóng to. Khai báo `sizes` cho khung ảnh large.
- Chỉ đặt `priority` cho ảnh chính ở đầu trang. Kiểm tra ảnh ngoài màn hình tải khi cuộn tới gần, ảnh thiếu hoặc lỗi vẫn giữ nguyên khung.
- Dùng cùng tỉ lệ trong từng lưới. Đo vùng ảnh của thẻ SCR-02 và SCR-04 ở độ rộng 360 px và trên máy tính để kiểm tra mức tối thiểu 60%.
- Đặt khung xương theo cột, tỉ lệ khung ảnh và hàng nội dung thật. Khi tải thành công mà danh sách trống, dùng `EmptyState` cùng hành động theo §4. Ẩn các khối showroom công khai không có dữ liệu (FR-SHOW-08).
- Đặt `ErrorBanner` có nút “Thử lại” tại vùng lỗi. Với các khối cùng lấy dữ liệu từ một phản hồi, nút thử lại tải lại phản hồi đó.
