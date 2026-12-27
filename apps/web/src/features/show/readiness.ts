// "Quạt hoàn thiện showroom" (đợt UX 37, SCR-21): mỗi nan quạt là một mục của showroom. Năm nan
// bắt buộc để công khai lấy đúng từ `missingForPublish` do máy chủ tính (BRULE-09), web không tự quyết;
// bảy nan "nên có" chỉ là gợi ý để khách tin hơn, không chặn nút Công khai.
import type { Schemas } from '../../shared/api/client';

type Showroom = Schemas['MyShowroom'];
export type TabId =
  'profile' | 'certificates' | 'gallery' | 'specialties' | 'location' | 'customize';

export type Rib = {
  id: string;
  label: string;
  tab: TabId;
  required: boolean;
  done: boolean;
};

const REQUIRED: Array<{ id: Showroom['missingForPublish'][number]; label: string; tab: TabId }> = [
  { id: 'name', label: 'Tên hộ', tab: 'profile' },
  { id: 'coverImage', label: 'Ảnh bìa', tab: 'profile' },
  { id: 'story', label: 'Câu chuyện làm nghề', tab: 'profile' },
  { id: 'address', label: 'Địa chỉ xưởng', tab: 'profile' },
  { id: 'location', label: 'Tọa độ trên bản đồ', tab: 'location' },
];

export const GALLERY_GOAL = 3;

const RECOMMENDED: Array<{
  id: string;
  label: string;
  tab: TabId;
  done: (s: Showroom) => boolean;
}> = [
  {
    id: 'familyHistory',
    label: 'Truyền thống gia đình',
    tab: 'profile',
    done: (s) => !!s.familyHistory?.trim(),
  },
  {
    id: 'artisans',
    label: 'Nghệ nhân của xưởng',
    tab: 'profile',
    done: (s) => s.artisans.length > 0,
  },
  {
    id: 'certificates',
    label: 'Chứng nhận, giải thưởng',
    tab: 'certificates',
    done: (s) => s.certificates.length > 0,
  },
  {
    id: 'gallery',
    label: `Thư viện ảnh (từ ${GALLERY_GOAL} ảnh)`,
    tab: 'gallery',
    done: (s) => s.gallery.length >= GALLERY_GOAL,
  },
  {
    id: 'specialties',
    label: 'Danh mục và công đoạn',
    tab: 'specialties',
    done: (s) => s.categories.length > 0 && s.stages.length > 0,
  },
  { id: 'hours', label: 'Giờ mở cửa', tab: 'location', done: (s) => s.openingHours.length > 0 },
  {
    id: 'featured',
    label: 'Mẫu nổi bật',
    tab: 'customize',
    done: (s) => s.featuredProductIds.length > 0,
  },
];

/** Ribs in fan order: required ones first (left), then recommended. */
export function readinessRibs(showroom: Showroom): Rib[] {
  const missing = new Set<string>(showroom.missingForPublish);
  return [
    ...REQUIRED.map((item) => ({ ...item, required: true, done: !missing.has(item.id) })),
    ...RECOMMENDED.map(({ done, ...item }) => ({ ...item, required: false, done: done(showroom) })),
  ];
}

/** Short verdict under the fan. */
export function readinessVerdict(ribs: Rib[]): string {
  const requiredLeft = ribs.filter((rib) => rib.required && !rib.done).length;
  const left = ribs.filter((rib) => !rib.done).length;
  if (requiredLeft > 0) return `Còn ${requiredLeft} mục bắt buộc trước khi công khai`;
  if (left > 0) return `Đủ để công khai. Thêm ${left} mục nữa để khách tin hơn`;
  return 'Quạt đã dán giấy kín: showroom đầy đủ';
}
