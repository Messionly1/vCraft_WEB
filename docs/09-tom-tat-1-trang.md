# vCraft: Triển lãm số làng quạt Chàng Sơn

Nhóm 7, INT3306 · Thắng, Trí, Huy · Vấn đáp 14/01/2027

**Mục tiêu.** Giúp các hộ làng quạt Chàng Sơn bán sỉ trực tuyến: mỗi hộ có một showroom, mỗi lô hàng có mã QR để người mua kiểm tra nguồn gốc, và người mua sỉ đặt hàng qua sàn yêu cầu báo giá kín. Hệ thống **không bán lẻ**.

## Bốn vai trò

| Vai trò | Làm được gì |
|---|---|
| Khách | Xem showroom, sản phẩm, bản đồ làng, tin tức; quét QR xem nguồn gốc lô |
| Người mua sỉ (Buyer) | Đăng yêu cầu báo giá, so sánh báo giá, chốt và chia đơn cho nhiều hộ, xác nhận nhận hàng |
| Hộ làm nghề (Artisan) | Đăng ký hồ sơ, dựng showroom, quản lý sản phẩm và lô, ghi nhật ký sản xuất, gửi báo giá, làm phần việc |
| Ban quản lý (Admin) | Duyệt hồ sơ hộ, khóa tài khoản, giám sát sàn, đăng tin. **Không** nhận hay phân bổ đơn (điều chỉnh GV-01) |

## Ba luồng chính

1. **Showroom.** Hộ đăng ký → Admin duyệt → hệ thống tạo showroom Nháp → hộ điền đủ 5 mục bắt buộc (tên, ảnh bìa, câu chuyện, địa chỉ, tọa độ) → công khai, hộ hiện ngay trong danh bạ và trên bản đồ.
2. **QR truy xuất.** Hộ tạo lô, ghi nhật ký từng công đoạn kèm ảnh, in tem QR. Khách quét mã là mở trang của lô: hộ, sản phẩm, các mốc sản xuất. Không cần đăng nhập.
3. **Sàn báo giá kín.** Buyer đăng yêu cầu, hộ trùng danh mục hoặc công đoạn nhận thông báo. Mỗi hộ chỉ thấy báo giá của mình: máy chủ không trả dữ liệu ngoài quyền. Buyer chọn một hoặc nhiều hộ, tổng số lượng phải đủ, mỗi hộ nhận một phần việc rồi báo bàn giao. Quá hạn thì yêu cầu tự hết hạn.

## Kiến trúc

```
Trình duyệt (React 18 + Vite + TypeScript)
        │ HTTPS, JSON, JWT
nginx (web tĩnh, CSP) ──► API Express + Zod + Prisma (Node.js 20)
                              │                 │
                        PostgreSQL 16        Redis
               (transaction, FOR UPDATE,  (cache 30 s,
                cột version, audit         phiên, giới hạn
                chỉ ghi thêm)              đăng nhập)
Ảnh: Multer + Sharp → WebP 3 cỡ · Bản đồ: Leaflet + OpenStreetMap · Chạy bằng Docker Compose
```

## Con số

| | |
|---|---|
| Yêu cầu chức năng | 112 FR (89 Must, 23 Should) |
| Hợp đồng API | 102 operation (OpenAPI), 26 model dữ liệu |
| Test tự động | 189 file: 1.173 test API (chạy trên DB thật), 711 test web, đạt hết (28/12/2026) |
| Đồng thời | 11 cặp thao tác xung đột × 20 lượt = 220 lượt PASS, ví dụ "Chốt" đúng lúc "Sửa giá" |
| Trang QR | Tải 1,55–1,65 giây (bản build, mạng 4G giả lập RTT 150 ms / 1,6 Mbps, đo 10/12/2026) |
| Diễn tập demo | 8 kịch bản, 77 bước chạy tự động trên trình duyệt thật, 77/77 PASS (28/12/2026) |

## Xem thử

- Mã nguồn: https://github.com/Messionly1/vCraft_WEB
- Link demo và tem QR lô mẫu: dán vào ô dưới vào hôm vấn đáp (link tunnel đổi mỗi lần bật).

> Ô dán tem QR · link demo: ______________________________
