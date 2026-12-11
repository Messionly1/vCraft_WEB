import type { CurrentUser } from '../api/client';

export type GuideStep = { title: string; detail: string; to: string; action: string };
export type GuideAccount = Pick<
  CurrentUser,
  'role' | 'mustChangePassword' | 'artisanProfileStatus'
> | null;

export function guideKey(user: GuideAccount) {
  if (!user) return 'guest';
  if (user.mustChangePassword) return 'change-password';
  if (user.role === 'ARTISAN' && user.artisanProfileStatus !== 'APPROVED') return 'artisan-pending';
  return user.role.toLowerCase();
}

export function guideSteps(user: GuideAccount): GuideStep[] {
  if (!user)
    return [
      {
        title: 'Ghé thăm các hộ',
        detail: 'Mỗi gian trưng bày kể câu chuyện của một xưởng quạt.',
        to: '/showroom',
        action: 'Xem hộ làm nghề',
      },
      {
        title: 'Chọn mẫu quạt',
        detail: 'Lưu mẫu vào Sổ mẫu để so sánh trước khi hỏi giá sỉ.',
        to: '/san-pham',
        action: 'Xem mẫu quạt',
      },
      {
        title: 'Khám phá làng quạt',
        detail: 'Xem vị trí các hộ làm nghề và lên hành trình ghé thăm.',
        to: '/ban-do',
        action: 'Khám phá làng',
      },
    ];
  if (user.mustChangePassword)
    return [
      {
        title: 'Bảo vệ tài khoản',
        detail: 'Đổi mật khẩu trước khi vào khu làm việc.',
        to: '/tai-khoan',
        action: 'Đổi mật khẩu',
      },
    ];
  if (user.role === 'ARTISAN' && user.artisanProfileStatus !== 'APPROVED')
    return [
      {
        title: 'Hoàn thiện hồ sơ hộ',
        detail: 'Hồ sơ được duyệt trước khi xưởng nhận báo giá.',
        to: '/xuong/ho-so',
        action: 'Xem hồ sơ',
      },
    ];
  if (user.role === 'BUYER')
    return [
      {
        title: 'Chọn mẫu',
        detail: 'Sổ mẫu giúp so sánh quạt của nhiều hộ.',
        to: '/san-pham',
        action: 'Xem mẫu quạt',
      },
      {
        title: 'Gửi yêu cầu sỉ',
        detail: 'Ghi số lượng và hạn cần hàng để nhận báo giá kín.',
        to: '/mua-si/yeu-cau/moi',
        action: 'Tạo yêu cầu',
      },
      {
        title: 'Theo dõi phần việc',
        detail: 'Sau khi chốt báo giá, xem tiến độ và QR từng lô.',
        to: '/mua-si/yeu-cau',
        action: 'Yêu cầu của tôi',
      },
    ];
  if (user.role === 'ARTISAN')
    return [
      {
        title: 'Giới thiệu xưởng',
        detail: 'Cập nhật gian trưng bày và mẫu quạt.',
        to: '/xuong/showroom',
        action: 'Quản lý showroom',
      },
      {
        title: 'Báo giá kín',
        detail: 'Chọn yêu cầu phù hợp với xưởng và gửi báo giá.',
        to: '/san-yeu-cau',
        action: 'Xem sàn yêu cầu',
      },
      {
        title: 'Ghi nhật ký lô',
        detail: 'Cập nhật ảnh và mốc làm quạt để người mua quét QR.',
        to: '/xuong/lo',
        action: 'Xem lô sản xuất',
      },
    ];
  return [
    {
      title: 'Duyệt hồ sơ hộ',
      detail: 'Xem hồ sơ chờ và quyết định theo thông tin đã nộp.',
      to: '/quan-tri/ho-so',
      action: 'Mở hàng chờ',
    },
    {
      title: 'Giám sát yêu cầu',
      detail: 'Theo dõi tiến độ giao dịch, không phân bổ phần việc.',
      to: '/quan-tri/dieu-phoi',
      action: 'Xem yêu cầu',
    },
    {
      title: 'Xem nhật ký',
      detail: 'Tra lại các thao tác quản trị đã ghi nhận.',
      to: '/quan-tri/nhat-ky',
      action: 'Mở nhật ký',
    },
  ];
}
