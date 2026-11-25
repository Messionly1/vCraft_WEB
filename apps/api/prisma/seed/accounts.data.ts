import { fixtureId } from './seed.data';

const buyerNames = [
  'Cửa hàng quà tặng Sen Việt',
  'Công ty sự kiện Trăng Rằm',
  'Nhà phân phối thủ công Mây Tre',
  'Công ty du lịch Sông Hồng',
  'Cửa hàng mỹ nghệ An Nhiên',
  'Công ty quà tặng Trúc Xanh',
];

export const buyers = buyerNames.map((displayName, index) => {
  const number = index + 1;
  return {
    id: fixtureId(`buyer:${number}`),
    displayName,
    email: `buyer${number}@demo.vcraft.vn`,
    phone: `098680000${number}`,
    status: number === 6 ? ('LOCKED' as const) : ('ACTIVE' as const),
  };
});
export const DEMO_BUYER_IDS = buyers.map(({ id }) => id);

type Submission = {
  daysAgo: number;
  decision: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewer?: 'admin1' | 'admin2';
  reason?: string;
};

function artisan(
  number: number,
  login: string,
  ownerName: string,
  hamlet: string,
  ...history: Submission[]
) {
  const key = `artisan-other:${number}`;
  return {
    id: fixtureId(key),
    profileId: fixtureId(`${key}:profile`),
    email: `artisan-${login}@demo.vcraft.vn`,
    ownerName,
    nationalId: `0000008${String(number).padStart(5, '0')}`,
    phone: `097680000${number}`,
    workshopAddress: `thôn ${hamlet}, xã Chàng Sơn, huyện Thạch Thất, Hà Nội`,
    history: history.map((submission, index) => ({
      ...submission,
      id: fixtureId(`${key}:submission:${index + 1}`),
      submissionNo: index + 1,
    })),
  };
}

export const artisans = [
  artisan(1, 'cho1', 'Nguyễn Thu Hà', 'Một', { daysAgo: 0, decision: 'PENDING' }),
  artisan(2, 'cho2', 'Đỗ Văn Kiên', 'Hai', { daysAgo: 3, decision: 'PENDING' }),
  artisan(3, 'cho3', 'Trần Thị Lan', 'Ba', { daysAgo: 6, decision: 'PENDING' }),
  artisan(4, 'tuchoi1', 'Phạm Minh Tâm', 'Bốn', {
    daysAgo: 8,
    decision: 'REJECTED',
    reviewer: 'admin2',
    reason: 'Ảnh gửi kèm chưa thể hiện khu vực làm nan của hộ.',
  }),
  artisan(
    5,
    'noplai1',
    'Lê Ngọc Anh',
    'Năm',
    {
      daysAgo: 18,
      decision: 'REJECTED',
      reviewer: 'admin1',
      reason: 'Địa chỉ xưởng còn thiếu tên thôn.',
    },
    {
      daysAgo: 10,
      decision: 'REJECTED',
      reviewer: 'admin2',
      reason: 'Ảnh khu vực bồi giấy quá tối, vui lòng chụp lại.',
    },
    { daysAgo: 1, decision: 'PENDING' },
  ),
  artisan(6, 'admin1', 'Hoàng Đức Thành', 'Sáu', {
    daysAgo: 4,
    decision: 'APPROVED',
    reviewer: 'admin1',
  }),
];
