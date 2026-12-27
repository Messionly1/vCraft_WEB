// Tiêu đề tab và mô tả trang theo route (TASK-SYS-03). Route tĩnh lấy từ bảng dưới; trang chi tiết
// gọi usePageTitle với tên đã tải (tên hộ, sản phẩm, lô, tin, yêu cầu) để ghi đè.
import { useEffect } from 'react';
import { matchPath, useLocation } from 'react-router-dom';

export const SITE_TITLE = 'vCraft – Làng quạt Chàng Sơn';
export const SITE_DESCRIPTION =
  'Triển lãm số làng quạt Chàng Sơn: showroom từng hộ, truy xuất nguồn gốc từng lô bằng QR, sàn yêu cầu báo giá cho mua sỉ.';

export function formatTitle(title?: string) {
  const trimmed = title?.trim();
  return trimmed ? `${trimmed} · vCraft Chàng Sơn` : SITE_TITLE;
}

type RouteMeta = { title?: string; description?: string };

// Thứ tự quan trọng: mẫu cụ thể đứng trước mẫu có tham số trùng tiền tố (`/moi` trước `/:id`).
const ROUTE_META: [pattern: string, meta: RouteMeta][] = [
  ['/', { description: SITE_DESCRIPTION }],
  [
    '/showroom',
    {
      title: 'Hộ làm nghề',
      description:
        'Danh bạ các hộ làm quạt ở làng Chàng Sơn: câu chuyện, sản phẩm, giờ mở cửa đón khách.',
    },
  ],
  ['/showroom/:slug', { title: 'Showroom' }],
  [
    '/san-pham',
    {
      title: 'Sản phẩm',
      description:
        'Quạt giấy, quạt lụa, quạt nan của các hộ Chàng Sơn, kèm giá tham khảo cho đơn sỉ.',
    },
  ],
  ['/san-pham/:productId', { title: 'Sản phẩm' }],
  [
    '/lo/:code',
    {
      title: 'Truy xuất lô',
      description: 'Nhật ký sản xuất của một lô quạt Chàng Sơn, từ chọn tre đến đóng gói.',
    },
  ],
  ['/treo-thu', { title: 'Treo thử quạt' }],
  [
    '/ban-do',
    {
      title: 'Bản đồ làng',
      description: 'Bản đồ các xưởng quạt ở Chàng Sơn và giờ mở cửa đón khách.',
    },
  ],
  [
    '/tin-tuc',
    { title: 'Tin tức', description: 'Tin tức, sự kiện và thông báo của làng quạt Chàng Sơn.' },
  ],
  ['/tin-tuc/:newsId', { title: 'Tin tức' }],
  [
    '/san-yeu-cau',
    {
      title: 'Sàn yêu cầu',
      description: 'Yêu cầu đặt quạt sỉ đang nhận báo giá kín từ các hộ Chàng Sơn.',
    },
  ],
  ['/san-yeu-cau/:requestId/bao-gia', { title: 'Gửi báo giá' }],
  ['/san-yeu-cau/:requestId', { title: 'Yêu cầu báo giá' }],
  ['/dang-nhap', { title: 'Đăng nhập' }],
  ['/dang-ky', { title: 'Đăng ký mua sỉ' }],
  ['/dang-ky/nghe-nhan', { title: 'Đăng ký nghệ nhân' }],
  ['/tai-khoan', { title: 'Tài khoản' }],
  ['/thong-bao', { title: 'Thông báo' }],
  ['/xuong', { title: 'Bàn làm việc của xưởng' }],
  ['/xuong/ho-so', { title: 'Hồ sơ nghệ nhân' }],
  ['/xuong/showroom', { title: 'Sửa showroom' }],
  ['/xuong/san-pham', { title: 'Sản phẩm của xưởng' }],
  ['/xuong/san-pham/moi', { title: 'Thêm sản phẩm' }],
  ['/xuong/san-pham/:productId', { title: 'Sửa sản phẩm' }],
  ['/xuong/lo', { title: 'Lô sản xuất' }],
  ['/xuong/lo/:batchId/moc/moi', { title: 'Thêm mốc sản xuất' }],
  ['/xuong/lo/:batchId/moc/:milestoneId', { title: 'Sửa mốc sản xuất' }],
  ['/xuong/lo/:batchId', { title: 'Lô sản xuất' }],
  ['/xuong/bao-gia', { title: 'Báo giá của xưởng' }],
  ['/xuong/bao-gia/:bidId/lich-su', { title: 'Lịch sử báo giá' }],
  ['/xuong/bao-gia/:bidId/sua', { title: 'Sửa báo giá' }],
  ['/xuong/bao-gia/:bidId', { title: 'Báo giá' }],
  ['/xuong/phan-viec', { title: 'Phần việc' }],
  ['/xuong/phan-viec/:allotmentId', { title: 'Phần việc' }],
  ['/mua-si/yeu-cau', { title: 'Yêu cầu của tôi' }],
  ['/mua-si/yeu-cau/moi', { title: 'Tạo yêu cầu báo giá' }],
  ['/mua-si/yeu-cau/:requestId/sua', { title: 'Sửa yêu cầu báo giá' }],
  ['/mua-si/yeu-cau/:requestId/bao-gia/:bidId/lich-su', { title: 'Lịch sử báo giá' }],
  ['/mua-si/yeu-cau/:requestId/bao-gia/:bidId', { title: 'Báo giá' }],
  ['/mua-si/yeu-cau/:requestId', { title: 'Yêu cầu báo giá' }],
  ['/quan-tri', { title: 'Quản trị' }],
  ['/quan-tri/ho-so', { title: 'Duyệt hồ sơ nghệ nhân' }],
  ['/quan-tri/ho-so/:profileId', { title: 'Hồ sơ nghệ nhân' }],
  ['/quan-tri/tai-khoan', { title: 'Tài khoản người dùng' }],
  ['/quan-tri/tai-khoan/tao-nghe-nhan', { title: 'Tạo tài khoản nghệ nhân' }],
  ['/quan-tri/nhat-ky', { title: 'Nhật ký hệ thống' }],
  ['/quan-tri/tin-tuc', { title: 'Quản lý tin tức' }],
  ['/quan-tri/tin-tuc/moi', { title: 'Viết tin' }],
  ['/quan-tri/tin-tuc/:newsId', { title: 'Sửa tin' }],
  ['/quan-tri/dieu-phoi', { title: 'Điều phối yêu cầu' }],
  ['/quan-tri/dieu-phoi/:requestId', { title: 'Điều phối yêu cầu' }],
];

export function routeMeta(pathname: string): RouteMeta | undefined {
  return ROUTE_META.find(([pattern]) => matchPath(pattern, pathname))?.[1];
}

function setMeta(selector: string, attribute: 'name' | 'property', key: string, content: string) {
  let element = document.head.querySelector<HTMLMetaElement>(selector);
  if (!element) {
    element = document.createElement('meta');
    element.setAttribute(attribute, key);
    document.head.appendChild(element);
  }
  element.content = content;
}

function applyMeta(title: string, description: string) {
  document.title = title;
  setMeta('meta[name="description"]', 'name', 'description', description);
  setMeta('meta[property="og:title"]', 'property', 'og:title', title);
  setMeta('meta[property="og:description"]', 'property', 'og:description', description);
}

// Trang đang tự đặt tiêu đề (đã tải xong dữ liệu) cho đường dẫn nào. Effect của trang chạy trước effect
// của layout trong cùng một lần commit, nên layout phải biết để không ghi đè tiêu đề tĩnh lên.
let claimed: { pathname: string; owner: object } | undefined;

/** Ở AppLayout: đặt tiêu đề / mô tả tĩnh theo route, trừ khi trang đã tự đặt cho đường dẫn này. */
export function useRouteMeta() {
  const { pathname } = useLocation();
  useEffect(() => {
    if (claimed?.pathname === pathname) return;
    const meta = routeMeta(pathname);
    applyMeta(formatTitle(meta?.title), meta?.description ?? SITE_DESCRIPTION);
  }, [pathname]);
}

/**
 * Ở trang chi tiết: đặt tiêu đề theo dữ liệu đã tải. `undefined` (đang tải / lỗi) thì giữ tiêu đề tĩnh.
 * Mô tả mặc định lấy từ bảng route.
 */
export function usePageTitle(title: string | undefined, description?: string) {
  const { pathname } = useLocation();
  useEffect(() => {
    if (!title) return;
    const owner = {};
    claimed = { pathname, owner };
    const meta = routeMeta(pathname);
    applyMeta(formatTitle(title), description?.trim() || meta?.description || SITE_DESCRIPTION);
    return () => {
      if (claimed?.owner !== owner) return;
      claimed = undefined;
      // Rời trang chi tiết sang trang khác: effect của layout chạy lại theo pathname mới. Cùng đường dẫn
      // (tiêu đề đổi / trang gỡ) thì trả về tiêu đề tĩnh ngay.
      if (window.location.pathname === pathname) {
        const fallback = routeMeta(pathname);
        applyMeta(formatTitle(fallback?.title), fallback?.description ?? SITE_DESCRIPTION);
      }
    };
  }, [title, description, pathname]);
}

/** Đoạn đầu của văn bản dài làm mô tả trang (~155 ký tự, cắt ở ranh giới từ). */
export function excerpt(text: string | null | undefined, max = 155) {
  const plain = (text ?? '').replace(/\s+/g, ' ').trim();
  if (plain.length <= max) return plain || undefined;
  const cut = plain.slice(0, max);
  return `${cut.slice(0, cut.lastIndexOf(' ') > max * 0.6 ? cut.lastIndexOf(' ') : max)}…`;
}
