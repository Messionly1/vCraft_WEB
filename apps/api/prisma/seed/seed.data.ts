import { createHash } from 'node:crypto';
import type { AccountStatus, BatchStatus, ProductStatus, ShowroomStatus } from '@prisma/client';
import { normalizeProductName } from '../../src/modules/prod/prod.normalize';
import { distanceKm } from '../../src/modules/show/show.geo';
import { slugify } from '../../src/modules/show/show.slug';
import { CATEGORIES, STAGES } from './prod.seed';

export const DEMO_SEED = 3306;
const DAY_MS = 86_400_000;
const ACCOUNT_AGE_DAYS = 210;
const atDay = (asOf: Date, offset: number) =>
  new Date(Math.floor(asOf.getTime() / DAY_MS) * DAY_MS + offset * DAY_MS);

export function demoReferenceDate(firstAccountCreatedAt: Date) {
  return atDay(firstAccountCreatedAt, ACCOUNT_AGE_DAYS);
}

export function fixtureId(key: string): string {
  const namespace = Buffer.from('7455b116be7f4bc6bd8f46ea16e94246', 'hex');
  const bytes = createHash('sha1').update(namespace).update(key).digest();
  bytes[6] = (bytes[6]! & 0x0f) | 0x50;
  bytes[8] = (bytes[8]! & 0x3f) | 0x80;
  const hex = bytes.subarray(0, 16).toString('hex');
  return `${hex.slice(0, 8)}-${hex.slice(8, 12)}-${hex.slice(12, 16)}-${hex.slice(16, 20)}-${hex.slice(20)}`;
}

export function createRandom(seed: number) {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let value = Math.imul(state ^ (state >>> 15), state | 1);
    value ^= value + Math.imul(value ^ (value >>> 7), value | 61);
    return ((value ^ (value >>> 14)) >>> 0) / 0x1_0000_0000;
  };
}

// Khớp số ảnh thật trong prisma/seed/assets/<context>/.
export const IMAGE_POOLS = { SHOWROOM: 24, PRODUCT: 16, MILESTONE: 15 } as const;
export type ImageContext = keyof typeof IMAGE_POOLS;
// "v2": ảnh thật thay ảnh SVG. Đổi ID để URL đổi, vì /media trả `immutable` nên trình duyệt giữ ảnh cũ.
export const imageId = (context: ImageContext, index: number) =>
  fixtureId(`image:v2:${context}:${index}`);

const families = ['Nguyễn', 'Trần', 'Đỗ', 'Phạm', 'Lê', 'Vũ', 'Hoàng', 'Bùi', 'Đặng', 'Đinh'];
const households = [
  'Minh Tâm',
  'Thu Hương',
  'Văn Thịnh',
  'Ngọc Lan',
  'Đức Hòa',
  'Mai Phương',
  'Quang Vinh',
  'Hồng Nhung',
  'Xuân Lộc',
  'Thanh Hà',
  'Hữu Bình',
  'Bảo An',
  'Kim Chi',
  'Khánh Duy',
  'Thị Sen',
  'Anh Tú',
  'Đức Thành',
  'Bích Ngọc',
  'Văn Cường',
  'Thiên Hương',
  'Trọng Nghĩa',
  'Tố Uyên',
  'Hải Nam',
  'Hạnh Dung',
  'Nhật Minh',
  'Ánh Tuyết',
  'Mạnh Hùng',
  'Quỳnh Hoa',
  'Gia Khánh',
  'Thuận Phát',
  'Hoài Thu',
  'Duy Tân',
  'Thanh Trúc',
  'Hồng Phúc',
  'Thúy Hằng',
  'Bình An',
  'Đình Toàn',
  'Cẩm Vân',
  'Vĩnh Phúc',
  'Bích Thủy',
  'Minh Quân',
  'Mai Anh',
  'Xuân Bách',
  'Thảo Nguyên',
  'Hữu Khang',
  'Thanh Mai',
  'Văn Lâm',
  'Ngọc Hạnh',
  'Đức Sơn',
  'Diệu Linh',
  'Hồng Sơn',
  'Lan Hương',
];
const certificates = [
  'Chứng nhận sản phẩm thủ công tiêu biểu (demo)',
  'Chứng nhận tham gia hội chợ làng nghề (demo)',
  'Chứng nhận tập huấn an toàn xưởng (demo)',
];

export const DEMO_OWNER_ID = fixtureId('artisan:1');

type Village = { lat: number; lng: number; radiusKm: number };

function openingHours(index: number) {
  const schedule = index % 5;
  if (schedule === 0) return [];
  return Array.from({ length: 7 }, (_, day) => {
    const weekday = day + 1;
    const isClosed = (schedule === 1 && weekday === 7) || (schedule === 2 && weekday === 3);
    const [openTime, closeTime] =
      schedule === 3
        ? ['00:00', '23:59']
        : schedule === 2 && weekday > 4
          ? ['13:30', '19:00']
          : schedule === 4
            ? ['07:00', '12:00']
            : ['08:00', '17:30'];
    return {
      weekday,
      isClosed,
      openTime: isClosed ? null : openTime!,
      closeTime: isClosed ? null : closeTime!,
    };
  });
}

function selectFrom<T>(values: readonly T[], start: number, count: number) {
  return Array.from({ length: count }, (_, index) => values[(start + index) % values.length]!);
}

function images(context: ImageContext, start: number, count: number) {
  return Array.from({ length: count }, (_, index) =>
    imageId(context, (start + index) % IMAGE_POOLS[context]),
  );
}

export function buildShowrooms(seed: number, asOf: Date, village: Village) {
  const random = createRandom(seed);
  return households.map((household, index) => {
    const number = index + 1;
    const name = `Xưởng quạt ${household}`;
    const ownerName = `${families[index % families.length]} ${household}`;
    const email = `artisan${String(number).padStart(2, '0')}@demo.vcraft.vn`;
    const phone = `090000${String(number).padStart(4, '0')}`;
    const address = `Số ${number * 2 + 3}, ngõ ${(index % 9) + 1}, khu Chàng Sơn, Hà Nội`;
    const publishedAt = index === 51 ? null : atDay(asOf, -180 + index);
    const status: AccountStatus = index === 50 ? 'LOCKED' : 'ACTIVE';
    const showroomStatus: ShowroomStatus = publishedAt ? 'PUBLISHED' : 'DRAFT';
    const ownerId = fixtureId(`artisan:${number}`);
    const showroomId = fixtureId(`showroom:${number}`);
    let point: { lat: number; lng: number };
    do {
      const span = (Math.min(village.radiusKm, 5) * 0.94) / 111;
      point = {
        lat: Number((village.lat + span * (2 * random() - 1)).toFixed(6)),
        lng: Number(
          (
            village.lng +
            (span * (2 * random() - 1)) / Math.cos((village.lat * Math.PI) / 180)
          ).toFixed(6),
        ),
      };
    } while (distanceKm(village, point) > Math.min(village.radiusKm, 5));

    const nationalId = `000000${String(number).padStart(6, '0')}`;
    const user = {
      id: ownerId,
      email,
      phone,
      displayName: ownerName,
      status,
      createdAt: atDay(asOf, -ACCOUNT_AGE_DAYS),
      lockedAt: status === 'LOCKED' ? atDay(asOf, -2) : null,
      lockReason: status === 'LOCKED' ? 'Tài khoản bị khóa trong kịch bản demo.' : null,
    };
    const profile = {
      ownerName,
      nationalId,
      activeNationalId: nationalId,
      phone,
      workshopAddress: address,
      submittedAt: atDay(asOf, -205),
      reviewedAt: atDay(asOf, -200),
    };
    const gallery = images('SHOWROOM', index, 3 + (index % 10));
    const showroom = {
      id: showroomId,
      ownerId,
      status: showroomStatus,
      slug: publishedAt ? slugify(name) : null,
      name,
      coverImageId: gallery[0]!,
      address,
      contactPhone: phone,
      contactEmail: email,
      story: `${name} làm quạt thủ công tại Chàng Sơn. Nan tre được vót và hong khô tại xưởng trước khi bồi mặt quạt. Gia đình nhận làm theo lô cho các đoàn nghệ thuật, sự kiện và đơn vị đặt quà tặng.`,
      familyHistory:
        index % 3 === 0
          ? 'Gia đình học nghề từ ông bà. Hai thế hệ hiện cùng làm việc tại xưởng, phụ trách từ khâu chọn tre đến hoàn thiện mặt quạt.'
          : null,
      latitude: point.lat,
      longitude: point.lng,
      acceptsVisitors: index % 3 !== 0,
      publishedAt,
    };

    return {
      user,
      profile,
      showroom,
      gallery,
      categories: selectFrom(CATEGORIES, index, 1 + (index % 3)),
      stages: selectFrom(STAGES, index, 1 + (index % 4)),
      hours: openingHours(index),
      artisans: Array.from({ length: index % 4 }, (_, position) => ({
        name:
          position === 0
            ? ownerName
            : `${families[index % families.length]} ${households[(index + position) % households.length]}`,
        bio: [
          'Phụ trách chọn tre và vót nan.',
          'Phụ trách bồi mặt quạt.',
          'Phụ trách vẽ và hoàn thiện.',
        ][position],
        sortOrder: position,
      })),
      certificates: certificates.slice(0, (index + 2) % 4).map((certificate, position) => ({
        name: certificate,
        issuer: 'Ban tổ chức hội nghề thủ công (demo)',
        issuedYear: asOf.getUTCFullYear() - position - 1,
      })),
    };
  });
}

const fanStyles = [
  { name: 'Quạt giấy dó', material: 'Giấy dó, nan tre' },
  { name: 'Quạt lụa', material: 'Lụa nhuộm, nan tre' },
  { name: 'Quạt nan tre đan', material: 'Nan tre chuốt mỏng' },
  { name: 'Quạt treo tường', material: 'Giấy bồi, nan tre bản lớn' },
  { name: 'Quạt múa cánh lụa', material: 'Lụa nhẹ, nan tre' },
  { name: 'Quạt quà tặng in logo', material: 'Giấy mỹ thuật, nan tre' },
];
const motifs = [
  'hoa sen',
  'mây núi',
  'lá tre',
  'chim én',
  'hoa đào',
  'sóng nước',
  'hoa cúc',
  'trăng non',
  'làng quê',
];
const colors = ['chàm', 'nâu đất', 'đỏ gạch', 'vàng rơm', 'xanh ngọc', 'kem', 'tím than'];

export function buildCatalog(
  seed: number,
  asOf: Date,
  showrooms: ReturnType<typeof buildShowrooms>,
) {
  const random = createRandom(seed + 1);
  const publicCounts = showrooms.map((_, index) =>
    index < 3 ? [36, 32, 28][index]! : index < 50 ? 4 : index === 50 ? 1 : 0,
  );
  for (
    let remaining = 450 - publicCounts.reduce((sum, count) => sum + count, 0);
    remaining > 0;
    remaining--
  ) {
    const index = 3 + Math.floor(random() * 47);
    publicCounts[index] = publicCounts[index]! + 1;
  }

  const productsByShowroom = showrooms.map(({ showroom, categories }, ownerIndex) => {
    const publicCount = publicCounts[ownerIndex]!;
    const statuses: ProductStatus[] = [
      ...Array<ProductStatus>(publicCount).fill('PUBLIC'),
      ...Array<ProductStatus>(ownerIndex < 30 ? 1 : 0).fill('HIDDEN'),
      ...Array<ProductStatus>(ownerIndex === 51 ? 4 : ownerIndex < 16 ? 1 : 0).fill('DRAFT'),
    ];
    return statuses.map((status, index) => {
      const category = categories[index % categories.length]!;
      const style = fanStyles[CATEGORIES.indexOf(category)]!;
      const motif = motifs[index % motifs.length]!;
      const color = colors[(ownerIndex + Math.floor(index / motifs.length)) % colors.length]!;
      const name = `${style.name} ${motif} màu ${color}`;
      const size = category === CATEGORIES[3] ? 80 + (index % 4) * 10 : 22 + (index % 5) * 2;
      const age = 7 + Math.floor(random() * 115);
      return {
        id: fixtureId(`product:${showroom.id}:${index}`),
        showroomId: showroom.id,
        category,
        status,
        name,
        nameNormalized: normalizeProductName(name),
        material: style.material,
        dimensions: `Dài ${size} cm khi gấp`,
        description: `Mẫu ${motif} màu ${color}, ghép nan và hoàn thiện tại xưởng. Có thể điều chỉnh màu theo lô đặt làm.`,
        referencePrice: status === 'DRAFT' ? null : 18_000 + Math.floor(random() * 110) * 1_000,
        publishedAt: status === 'DRAFT' ? null : atDay(asOf, -age),
        collectionOrder: ownerIndex < 5 && status === 'PUBLIC' ? publicCount - index : index + 1,
        featuredOrder: ownerIndex < 5 && index < 3 ? index + 1 : null,
        imageIds: images(
          'PRODUCT',
          Math.floor(random() * IMAGE_POOLS.PRODUCT),
          1 + Math.floor(random() * 5),
        ),
      };
    });
  });

  const products = productsByShowroom.flat();
  const hidden = productsByShowroom[0]!.find((product) => product.status === 'HIDDEN')!;
  const sources = [
    productsByShowroom[0]![0]!,
    productsByShowroom[1]![0]!,
    productsByShowroom[2]![0]!,
    productsByShowroom[3]![0]!,
    hidden,
    productsByShowroom[50]![0]!,
  ];
  for (let index = 0; index < 54; index++) {
    const available = productsByShowroom[index % 50]!;
    sources.push(available[1 + Math.floor(random() * (publicCounts[index % 50]! - 1))]!);
  }

  const batches = sources.map(({ id: productId, showroomId, publishedAt }, index) => {
    const id = fixtureId(`batch:${index}`);
    const status: BatchStatus = index === 2 || index === 3 ? 'COMPLETED' : 'IN_PRODUCTION';
    const startDate = atDay(publishedAt!, -3 - Math.floor(random() * 21));
    const milestoneCount =
      index === 0 ? 9 : index === 1 ? 0 : status === 'COMPLETED' ? 8 : 1 + Math.floor(random() * 6);
    const milestones = STAGES.slice(0, milestoneCount - Number(status === 'COMPLETED'));
    if (status === 'COMPLETED') milestones.push(STAGES[STAGES.length - 1]!);
    return {
      id,
      productId,
      showroomId,
      status,
      startDate,
      completedDate: status === 'COMPLETED' ? atDay(startDate, milestoneCount) : null,
      quantity: 100 + Math.floor(random() * 40) * 25,
      note: 'Lô mẫu đặt theo số lượng cho sự kiện và trưng bày.',
      milestones: milestones.map((stageName, position) => ({
        id: fixtureId(`milestone:${id}:${position}`),
        stageName,
        performedDate: atDay(startDate, position),
        description: `${stageName} cho lô quạt. Xưởng ghi lại tiến độ và lưu mẫu đối chiếu trước khi chuyển bước.`,
        imageIds: images(
          'MILESTONE',
          index + position * 2,
          index === 0 ? 2 : 1 + Math.floor(random() * 2),
        ),
      })),
    };
  });
  return { products, batches };
}

/**
 * `demo` (mặc định): ít hộ, mỗi hộ có ảnh bìa thật riêng, dùng khi trình bày.
 * `perf` (`npm run seed -- --perf`): 50 hộ, 500 sản phẩm, 60 lô cho NFR-01.1 (design §12.1).
 */
export type SeedProfile = 'demo' | 'perf';

export function seedProfile(
  argv: readonly string[] = process.argv,
  value = process.env.SEED_PROFILE,
): SeedProfile {
  return argv.includes('--perf') || value === 'perf' ? 'perf' : 'demo';
}

// 10 hộ đầu có ảnh bìa riêng; giữ hộ bị khóa (50) và hộ Nháp (51) cho kịch bản K7.
const DEMO_HOUSEHOLDS = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 50, 51]);
const DEMO_PUBLIC_PER_SHOWROOM = 4;

/** Bộ dữ liệu theo profile. Bộ demo là tập con của bộ perf nên ID giữ nguyên giữa hai chế độ. */
export function buildFixtures(seed: number, asOf: Date, village: Village, profile: SeedProfile) {
  const all = buildShowrooms(seed, asOf, village);
  const catalog = buildCatalog(seed, asOf, all);
  if (profile === 'perf') {
    return { showrooms: all, ...catalog, hiddenShowroomIds: [], hiddenProductIds: [] };
  }

  const showrooms = all.filter((_, index) => DEMO_HOUSEHOLDS.has(index));
  const kept = new Set(showrooms.map(({ showroom }) => showroom.id));
  const batches = catalog.batches.filter(({ showroomId }) => kept.has(showroomId));
  const batchProducts = new Set(batches.map(({ productId }) => productId));
  const publicShown = new Map<string, number>();
  const products = catalog.products.filter(({ id, showroomId, status }) => {
    if (!kept.has(showroomId)) return false;
    if (status !== 'PUBLIC' || batchProducts.has(id)) return true;
    const shown = publicShown.get(showroomId) ?? 0;
    publicShown.set(showroomId, shown + 1);
    return shown < DEMO_PUBLIC_PER_SHOWROOM;
  });
  // Đánh lại thứ tự bộ sưu tập liền mạch 1..n sau khi lọc.
  for (const showroomId of kept) {
    products
      .filter((product) => product.showroomId === showroomId)
      .sort((a, b) => a.collectionOrder - b.collectionOrder)
      .forEach((product, index) => {
        product.collectionOrder = index + 1;
      });
  }
  const hiddenShowroomIds = all
    .filter(({ showroom }) => !kept.has(showroom.id))
    .map(({ showroom }) => showroom.id);
  // Sản phẩm seed của hộ còn giữ nhưng không thuộc bộ demo (có thể còn từ lần seed perf trước).
  const keptProducts = new Set(products.map(({ id }) => id));
  const hiddenProductIds = catalog.products
    .filter(({ id, showroomId }) => kept.has(showroomId) && !keptProducts.has(id))
    .map(({ id }) => id);
  return { showrooms, products, batches, hiddenShowroomIds, hiddenProductIds };
}
