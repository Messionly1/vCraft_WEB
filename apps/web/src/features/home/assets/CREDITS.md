# Nguồn ảnh trang chủ

Mọi ảnh trong thư mục này được thu nhỏ từ ảnh gốc trong `apps/api/prisma/seed/assets/`. Các xưởng đã đồng ý cho nhóm 7 dùng ảnh cho đồ án vCraft (INT3306), xem `apps/api/prisma/seed/assets/CREDITS.md` và `XIN-PHEP.md`.

| Tệp                          | Ảnh gốc (`seed/assets/`)                                         | Nguồn                                     | Dùng ở                              |
| ---------------------------- | ---------------------------------------------------------------- | ----------------------------------------- | ----------------------------------- |
| `village-800/1200/1600.webp` | `workshops/quat-ba-thuan/gallery/02-xuong.jpg` (1600×1065)       | Xưởng bà Thuận, ảnh NVCC qua báo Dân Việt | Chương 01 · Câu chuyện làng         |
| `steps/01-*.webp`            | `milestone/01-qcs-4.jpg`                                         | Quạt Chàng Sơn                            | Công đoạn 01 · Chọn tre, nứa        |
| `steps/02-*.webp`            | `milestone/02-qcs-8.jpg`                                         | Quạt Chàng Sơn                            | Công đoạn 02 · Chẻ và vót nan       |
| `steps/03-*.webp`            | `milestone/08-qcs-12.jpg`                                        | Quạt Chàng Sơn                            | Công đoạn 03 · Phơi, nhuộm nan      |
| `steps/04-*.webp`            | `milestone/03-qcs-7.jpg`                                         | Quạt Chàng Sơn                            | Công đoạn 04 · Ghép khung           |
| `steps/05-*.webp`            | `milestone/04-qcs-3.jpg`                                         | Quạt Chàng Sơn                            | Công đoạn 05 · Bồi giấy, vải        |
| `steps/06-*.webp`            | `milestone/07-qcs-6.jpg`                                         | Quạt Chàng Sơn                            | Công đoạn 06 · Vẽ, viết, in hoa văn |
| `steps/07-*.webp`            | `milestone/06-qcs-11.jpg`                                        | Quạt Chàng Sơn                            | Công đoạn 07 · Hoàn thiện           |
| `steps/08-*.webp`            | `workshops/quat-ba-thuan/gallery/03-lam-quat.jpg` (1600×969)     | Xưởng bà Thuận, ảnh NVCC qua báo Dân Việt | Công đoạn 08 · Kiểm phẩm            |
| `steps/09-*.webp`            | `workshops/quat-tu-tam/milestones/09-thanh-pham.jpg` (1600×1067) | Quạt Từ Tâm                               | Công đoạn 09 · Thành phẩm           |

Cách xuất (10/12/2026): cắt khung lớn nhất đúng tỉ lệ (16:9 cho ảnh làng, 4:3 cho ảnh công đoạn) ở giữa ảnh gốc, rồi thu về các bề rộng 480 / tối đa 1.200 px (công đoạn) và 800 / 1.200 / 1.600 px (ảnh làng), WebP chất lượng 82. **Không phóng to ảnh nào quá cỡ gốc**, nên ảnh `steps/NN-lg.webp` có bề rộng bằng khung 4:3 lớn nhất của ảnh gốc (840–1.200 px). Bề rộng thật được khai trong `srcSet` của `HomeStory.tsx`.

Không dùng ảnh nguồn dưới 800 px bề rộng: ảnh làng cũ (`milestone/10-qcs-46.jpg`, 779×779) và công đoạn 08, 09 cũ (`11-qcs-5.jpg` 600×336, `13-qcs-1.jpg` 600×450) bị phóng to nên mờ, đã thay.

Chỉ dùng cho đồ án, không dùng vào mục đích thương mại.
