# Ảnh demo cho seed

## Xưởng thật (`workshops/<slug>/`, chế độ demo)

Mỗi xưởng có một thư mục `workshops/<slug>/` chứa `workshop.json` (thông tin xưởng, sản phẩm, lô, mốc) và ảnh của xưởng. Đường dẫn ảnh trong `workshop.json` tính từ thư mục `assets/`. Ảnh đầu tiên của `gallery` là ảnh bìa. `npm run seed` chỉ hiện các xưởng này. Muốn thêm xưởng: tạo thư mục mới theo mẫu `quat-tu-tam/`, rồi ghi nguồn vào `CREDITS.md`. Test `seed.data.test.ts` kiểm tra danh mục, độ dài tên và việc tệp ảnh có tồn tại.

## Bộ ảnh chung (`showroom/`, `product/`, `milestone/`)

Bộ ảnh này dùng cho các hộ sinh tự động (chế độ `--perf` và 2 hộ ẩn của kịch bản K7).

Seed (`seed.images.ts`) đọc ảnh trong ba thư mục sau, sắp theo tên tệp, rồi gán lần lượt (vòng lại nếu thiếu):

| Thư mục | Số ảnh tối đa được dùng | Nên chụp |
|---|---|---|
| `showroom/` | 24 | Ảnh bìa hộ: mặt tiền xưởng, nghệ nhân, góc trưng bày (12 ảnh đầu làm ảnh bìa) |
| `product/` | 16 | Quạt thành phẩm, chụp rõ, nền gọn |
| `milestone/` | 15 | Công đoạn: chẻ nan, vót nan, dán giấy, vẽ, phơi quạt, đóng gói |

Số ảnh dùng tối đa là `IMAGE_POOLS` trong `seed.data.ts`. Thêm ảnh thì tăng con số đó.

- Định dạng `.jpg`, `.png`, `.webp`. Seed tự xoay theo EXIF, xóa metadata (gồm GPS), thu về cạnh dài 2000px.
- Đặt tên có thứ tự, ví dụ `01-mat-tien.jpg`, `02-nghe-nhan.jpg`.
- Thư mục rỗng thì seed dùng ảnh vẽ SVG như cũ.
- Sau khi thêm hoặc đổi ảnh: xóa thư mục `UPLOAD_DIR` (mặc định `apps/api/uploads`) rồi chạy lại seed.

## Bản quyền (bắt buộc)

Repo hiện để private nhưng có thể công khai khi nộp bài, nên ngay từ bây giờ chỉ đưa vào đây:
1. Ảnh nhóm tự chụp.
2. Ảnh có giấy phép CC0 / CC-BY / CC-BY-SA, Unsplash, Pexels. Ghi nguồn vào `CREDITS.md`.
3. Ảnh được chủ sở hữu cho phép bằng văn bản (tin nhắn Zalo hoặc email). Ghi vào `CREDITS.md`.

Ảnh hiện có của 4 xưởng đã được chủ xưởng cho phép (xem `XIN-PHEP.md`, nguồn ảnh ở `CREDITS.md`). **Không** tải ảnh từ trang khác (vinpearl.com, báo chí…) nếu chưa được phép.
