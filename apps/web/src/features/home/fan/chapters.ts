// The chapters painted on the home-page fan, left to right. `to` is a route, or `#id` of a section
// on the home page. They also replace the five plain entrances of SCR-01.
export interface FanChapter {
  id: string;
  name: string;
  /** Short label painted on the leaf (fits one fold group). */
  short: string;
  text: string;
  to: string;
}

export const CHAPTERS: readonly FanChapter[] = [
  {
    id: 'cau-chuyen',
    name: 'Câu chuyện làng',
    short: 'Câu chuyện',
    text: 'Nhiều đời nay, người Chàng Sơn sống cùng nan tre, tờ giấy và mùi hồ dán. Nghề được giữ trong từng gia đình.',
    to: '#cau-chuyen',
  },
  {
    id: 'cong-doan',
    name: 'Chín công đoạn',
    short: 'Công đoạn',
    text: 'Từ cây tre già đến chiếc quạt xòe tròn: chín bước, qua tay nhiều người thợ.',
    to: '#cong-doan',
  },
  {
    id: 'showroom',
    name: 'Các hộ làm quạt',
    short: 'Các hộ',
    text: 'Mỗi xưởng có một showroom số: câu chuyện gia đình, nghệ nhân và những mẫu quạt của mình.',
    to: '/showroom',
  },
  {
    id: 'san-pham',
    name: 'Mẫu quạt',
    short: 'Mẫu quạt',
    text: 'Quạt giấy, quạt vải, quạt nan, quạt thư pháp… kèm giá tham khảo cho đơn hàng số lượng lớn.',
    to: '/san-pham',
  },
  {
    id: 'ban-do',
    name: 'Bản đồ làng',
    short: 'Bản đồ',
    text: 'Tìm đường đến các xưởng trong làng, xem xưởng nào mở cửa đón khách tham quan.',
    to: '/ban-do',
  },
  {
    id: 'tin-tuc',
    name: 'Tin tức',
    short: 'Tin tức',
    text: 'Chuyện nghề, sự kiện và những đổi thay của làng quạt.',
    to: '/tin-tuc',
  },
  {
    id: 'san-yeu-cau',
    name: 'Đặt hàng sỉ',
    short: 'Đặt sỉ',
    text: 'Gửi một yêu cầu báo giá, các hộ gửi báo giá kín, bạn chọn nơi phù hợp. Không bán lẻ.',
    to: '/san-yeu-cau',
  },
];
