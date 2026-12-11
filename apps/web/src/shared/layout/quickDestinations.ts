import type { CurrentUser } from '../api/client';

export type QuickAccount = Pick<
  CurrentUser,
  'role' | 'mustChangePassword' | 'artisanProfileStatus'
> | null;
export type QuickDestination = { to: string; label: string; group: string };

const PUBLIC: QuickDestination[] = [
  { to: '/', label: 'Trang chủ', group: 'Khám phá làng' },
  { to: '/showroom', label: 'Hộ làm nghề', group: 'Khám phá làng' },
  { to: '/san-pham', label: 'Mẫu quạt', group: 'Khám phá làng' },
  { to: '/ban-do', label: 'Bản đồ làng', group: 'Khám phá làng' },
  { to: '/san-yeu-cau', label: 'Sàn yêu cầu sỉ', group: 'Khám phá làng' },
  { to: '/tin-tuc', label: 'Tin tức', group: 'Khám phá làng' },
];

export function quickDestinations(user: QuickAccount): QuickDestination[] {
  if (!user) return [...PUBLIC, { to: '/dang-nhap', label: 'Đăng nhập', group: 'Tài khoản' }];
  if (user.mustChangePassword)
    return [{ to: '/tai-khoan', label: 'Đổi mật khẩu', group: 'Tài khoản' }];
  if (user.role === 'ARTISAN' && user.artisanProfileStatus !== 'APPROVED') {
    return [
      ...PUBLIC,
      { to: '/xuong/ho-so', label: 'Hồ sơ hộ làm nghề', group: 'Xưởng' },
      { to: '/tai-khoan', label: 'Tài khoản', group: 'Tài khoản' },
    ];
  }
  const privateDestinations: QuickDestination[] =
    user.role === 'BUYER'
      ? [
          { to: '/mua-si/yeu-cau', label: 'Yêu cầu của tôi', group: 'Mua sỉ' },
          { to: '/mua-si/yeu-cau/moi', label: 'Tạo yêu cầu báo giá', group: 'Mua sỉ' },
        ]
      : user.role === 'ARTISAN'
        ? [
            { to: '/xuong', label: 'Bảng làm việc xưởng', group: 'Xưởng' },
            { to: '/xuong/showroom', label: 'Quản lý showroom', group: 'Xưởng' },
            { to: '/xuong/san-pham', label: 'Sản phẩm của xưởng', group: 'Xưởng' },
            { to: '/xuong/bao-gia', label: 'Báo giá của tôi', group: 'Xưởng' },
            { to: '/xuong/phan-viec', label: 'Phần việc của tôi', group: 'Xưởng' },
            { to: '/xuong/lo', label: 'Lô sản xuất', group: 'Xưởng' },
          ]
        : [
            { to: '/quan-tri', label: 'Bảng quản trị', group: 'Quản trị' },
            { to: '/quan-tri/ho-so', label: 'Hồ sơ chờ duyệt', group: 'Quản trị' },
            { to: '/quan-tri/dieu-phoi', label: 'Giám sát yêu cầu', group: 'Quản trị' },
            { to: '/quan-tri/nhat-ky', label: 'Nhật ký quản trị', group: 'Quản trị' },
            { to: '/quan-tri/tin-tuc', label: 'Quản lý tin tức', group: 'Quản trị' },
            {
              to: '/quan-tri/tai-khoan/tao-nghe-nhan',
              label: 'Tạo tài khoản hộ',
              group: 'Quản trị',
            },
          ];
  return [
    ...PUBLIC,
    ...privateDestinations,
    { to: '/tai-khoan', label: 'Tài khoản', group: 'Tài khoản' },
  ];
}

function normalized(value: string) {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[đĐ]/g, 'd')
    .toLocaleLowerCase('vi-VN');
}

export function findDestinations(destinations: readonly QuickDestination[], query: string) {
  const needle = normalized(query.trim());
  return needle
    ? destinations.filter(({ label, group }) => normalized(`${label} ${group}`).includes(needle))
    : [...destinations];
}
