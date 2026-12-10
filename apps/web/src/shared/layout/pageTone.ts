// Tông màu của từng khu: cùng một nền giấy dó, mỗi khu loang một màu lấy từ chiếc quạt Chàng Sơn.
// CSS ở index.css (`.vc-paper[data-tone=…]`).

export type PageTone =
  | 'home' // sơn mài: hero tự vẽ nền, phần dưới loang son nhẹ
  | 'bamboo' // Hộ làm nghề: vàng tre, nâu gỗ nhà xưởng
  | 'son' // Sản phẩm: đỏ son của mặt quạt
  | 'jade' // Bản đồ: xanh ngọc của núi, ruộng
  | 'indigo' // Sàn yêu cầu, mua sỉ: chàm, giao dịch điềm tĩnh
  | 'sepia' // Tin tức: mực, giấy báo cũ
  | 'leaf' // Trang QR truy xuất: xanh nan tre, nguồn gốc
  | 'quiet'; // Khu làm việc, quản trị, tài khoản: giấy trơn, ít trang trí

const RULES: Array<[RegExp, PageTone]> = [
  [/^\/$/, 'home'],
  [/^\/showroom(\/|$)/, 'bamboo'],
  [/^\/san-pham(\/|$)/, 'son'],
  [/^\/ban-do(\/|$)/, 'jade'],
  [/^\/(san-yeu-cau|mua-si)(\/|$)/, 'indigo'],
  [/^\/tin-tuc(\/|$)/, 'sepia'],
  [/^\/lo(\/|$)/, 'leaf'],
];

export function pageTone(pathname: string): PageTone {
  return RULES.find(([pattern]) => pattern.test(pathname))?.[1] ?? 'quiet';
}
