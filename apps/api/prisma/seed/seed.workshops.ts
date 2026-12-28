// Xưởng cho seed demo: mỗi thư mục assets/workshops/<slug>/ có workshop.json (thông tin, sản phẩm,
// lô) và ảnh của chính xưởng đó, nên tên sản phẩm luôn đi cùng đúng ảnh. Nguồn: assets/CREDITS.md.
// Bốn xưởng thật đã xin phép (assets/XIN-PHEP.md); các hộ còn lại là hư cấu, `source` ghi rõ "hư cấu".
// K7_WORKSHOP cũng là xưởng hư cấu, ảnh CC BY-SA từ Wikimedia Commons, để kịch bản
// khóa hộ (K7) không phải khóa tài khoản mang tên người thật trước người xem.
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { BatchStatus, ProductStatus } from '@prisma/client';

export const ASSET_DIR = path.join(__dirname, 'assets');
const WORKSHOP_DIR = path.join(ASSET_DIR, 'workshops');

/** Xưởng hư cấu và lô đủ 9 mốc dùng cho kịch bản K7 (docs/07-demo-script.md): khóa hộ rồi nhật ký vẫn xem được. */
export const K7_WORKSHOP = { slug: 'xuong-quat-hoa-an', batch: 'ngu-sac-hoi-lang' } as const;

/** Lô truy xuất của kịch bản K2: seed luôn xếp lô này đầu tiên và in URL của nó. */
export const K2_WORKSHOP = { slug: 'quat-chang-son', batch: 'k2-thu-phap' } as const;

/** Xưởng đã bỏ khỏi assets/ (slug -> key sản phẩm): seed đưa showroom về Nháp, sản phẩm về Ẩn trên DB cũ. */
export const RETIRED_WORKSHOPS: Record<string, string[]> = {
  'xuong-hoa-an-minh-hoa': ['giay-mau'],
};

type Hours = { weekday: number; openTime: string; closeTime: string };

export type WorkshopProduct = {
  key: string;
  name: string;
  category: string;
  material: string;
  dimensions: string;
  description: string;
  referencePrice: number;
  status?: ProductStatus;
  featured?: boolean;
  /** Đường dẫn ảnh, tương đối với thư mục assets/. */
  images: string[];
};

export type WorkshopBatch = {
  key: string;
  product: string;
  status: BatchStatus;
  quantity: number;
  note: string;
  milestones: Array<{ stage: string; description: string; images: string[] }>;
};

export type Workshop = {
  slug: string;
  source: string;
  name: string;
  ownerName: string;
  address: string;
  /** Tọa độ thật; `note` ghi nguồn hoặc "ước lượng" khi chưa có vị trí chính xác. */
  location: { lat: number; lng: number; note: string };
  acceptsVisitors: boolean;
  story: string;
  familyHistory: string | null;
  hours: Hours[];
  /** `portrait`: ảnh chân dung, tương đối với thư mục assets/. */
  artisans: Array<{ name: string; bio: string; portrait?: string }>;
  /** `image`: ảnh giấy chứng nhận, tương đối với thư mục assets/. */
  certificates: Array<{ name: string; issuer: string; issuedYear: number; image?: string }>;
  gallery: string[];
  products: WorkshopProduct[];
  batches: WorkshopBatch[];
};

/** Ảnh minh họa giấy chứng nhận cho các hộ sinh tự động, theo thứ tự chứng nhận demo trong seed.data.ts. */
export const DEMO_CERTIFICATE_IMAGES = [
  'certificates/demo-1.jpg',
  'certificates/demo-2.jpg',
  'certificates/demo-3.jpg',
];

let cache: Workshop[] | undefined;

/** Các xưởng trong assets/workshops, sắp theo slug để thứ tự ổn định. */
export function loadWorkshops(): Workshop[] {
  cache ??= readdirSync(WORKSHOP_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => name)
    .sort()
    .map(
      (slug) =>
        JSON.parse(
          readFileSync(path.join(WORKSHOP_DIR, slug, 'workshop.json'), 'utf8'),
        ) as Workshop,
    );
  return cache;
}

/** Mọi ảnh mà các xưởng dùng (gallery, sản phẩm, mốc), không trùng, theo thứ tự xuất hiện. */
export function workshopImages(workshops = loadWorkshops()) {
  const seen = new Map<string, { file: string; context: 'SHOWROOM' | 'PRODUCT' | 'MILESTONE' }>();
  const add = (file: string, context: 'SHOWROOM' | 'PRODUCT' | 'MILESTONE') => {
    if (!seen.has(file)) seen.set(file, { file, context });
  };
  for (const workshop of workshops) {
    workshop.gallery.forEach((file) => add(file, 'SHOWROOM'));
    workshop.artisans.forEach(({ portrait }) => portrait && add(portrait, 'SHOWROOM'));
    workshop.certificates.forEach(({ image }) => image && add(image, 'SHOWROOM'));
    workshop.products.forEach(({ images }) => images.forEach((file) => add(file, 'PRODUCT')));
    workshop.batches.forEach(({ milestones }) =>
      milestones.forEach(({ images }) => images.forEach((file) => add(file, 'MILESTONE'))),
    );
  }
  DEMO_CERTIFICATE_IMAGES.forEach((file) => add(file, 'SHOWROOM'));
  return [...seen.values()];
}
