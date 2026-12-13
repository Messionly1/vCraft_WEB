import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import type { AccountStatus, BatchStatus, ProductStatus, ShowroomStatus } from '@prisma/client';
import { normalizeProductName } from '../../src/modules/prod/prod.normalize';
import { distanceKm } from '../../src/modules/show/show.geo';
import { slugify } from '../../src/modules/show/show.slug';
import { CATEGORIES, STAGES } from './prod.seed';
import {
  ASSET_DIR,
  DEMO_CERTIFICATE_IMAGES,
  K2_WORKSHOP,
  loadWorkshops,
  RETIRED_WORKSHOPS,
} from './seed.workshops';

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
const PHOTO_EXT = /\.(jpe?g|png|webp)$/i;
const poolLists = new Map<ImageContext, string[]>();
/** Ảnh thật của một nhóm trong prisma/seed/assets/<context>/, theo thứ tự tên tệp. Rỗng thì dùng ảnh vẽ. */
export function poolPhotos(context: ImageContext): string[] {
  let list = poolLists.get(context);
  if (!list) {
    const directory = path.join(ASSET_DIR, context.toLowerCase());
    try {
      list = readdirSync(directory)
        .filter((file) => PHOTO_EXT.test(file))
        .sort()
        .map((file) => path.join(directory, file));
    } catch {
      list = [];
    }
    poolLists.set(context, list);
  }
  return list;
}

const poolHashes = new Map<string, string>();
function poolPhotoHash(context: ImageContext, index: number) {
  const photos = poolPhotos(context);
  if (photos.length === 0) return 'drawn';
  const file = photos[index % photos.length]!;
  let hash = poolHashes.get(file);
  if (!hash) {
    hash = createHash('sha1').update(readFileSync(file)).digest('hex').slice(0, 12);
    poolHashes.set(file, hash);
  }
  return hash;
}

// "v2": ảnh thật thay ảnh SVG. Mã băm nội dung trong ID: thay một ảnh trong assets/ thì URL đổi theo,
// vì /media trả `immutable` nên trình duyệt giữ ảnh cũ (giống workshopImageId bên dưới).
export const imageId = (context: ImageContext, index: number) =>
  fixtureId(`image:v2:${context}:${index}:${poolPhotoHash(context, index)}`);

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
        portraitImageId: null as string | null,
        sortOrder: position,
      })),
      certificates: certificates.slice(0, (index + 2) % 4).map((certificate, position) => ({
        name: certificate,
        issuer: 'Ban tổ chức hội nghề thủ công (demo)',
        issuedYear: asOf.getUTCFullYear() - position - 1,
        imageId: workshopImageId(DEMO_CERTIFICATE_IMAGES[position]!) as string | null,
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
 * `perf` (`npm run seed -- --perf`): 50 hộ, 500 sản phẩm, 60 lô + xưởng thật cho NFR-01.1 (design §12.1).
 */
export type SeedProfile = 'demo' | 'perf';

export function seedProfile(
  argv: readonly string[] = process.argv,
  value = process.env.SEED_PROFILE,
): SeedProfile {
  return argv.includes('--perf') || value === 'perf' ? 'perf' : 'demo';
}

// Hộ sinh tự động còn giữ ở bộ demo, không hiện công khai: hộ 0 (chủ ảnh seed, để ở Nháp) và hộ 50
// (bị khóa, có lô) cho kịch bản K7.
const DEMO_GENERATED = new Set([0, 50]);
const DEMO_PUBLIC_PER_SHOWROOM = 4;

const contentHashes = new Map<string, string>();
// ID gồm mã băm nội dung: thay ảnh trong assets/ thì URL đổi theo (/media trả `immutable`).
export const workshopImageId = (file: string) => {
  let hash = contentHashes.get(file);
  if (!hash) {
    hash = createHash('sha1')
      .update(readFileSync(path.join(ASSET_DIR, file)))
      .digest('hex')
      .slice(0, 12);
    contentHashes.set(file, hash);
  }
  return fixtureId(`image:v2:file:${file}:${hash}`);
};

type Showroom = ReturnType<typeof buildShowrooms>[number];
type Catalog = ReturnType<typeof buildCatalog>;

/** Showroom, sản phẩm, lô của các xưởng thật (assets/workshops). */
export function buildWorkshops(asOf: Date, village: Village, workshops = loadWorkshops()) {
  const showrooms: Showroom[] = [];
  const products: Catalog['products'] = [];
  const batches: Catalog['batches'] = [];
  const batchSpecs: Array<{
    workshop: (typeof workshops)[number];
    showroomId: string;
    productIds: Map<string, string>;
    batch: (typeof workshops)[number]['batches'][number];
  }> = [];
  for (const [index, workshop] of workshops.entries()) {
    // Số giả cố định theo slug, không theo thứ tự, để thêm xưởng mới không làm trùng dữ liệu cũ.
    const number = parseInt(fixtureId(`workshop:${workshop.slug}`).slice(0, 8), 16) % 100_000;
    const ownerId = fixtureId(`artisan:workshop:${workshop.slug}`);
    const showroomId = fixtureId(`showroom:workshop:${workshop.slug}`);
    // Liên hệ và CCCD là số giả (NFR-08.3); tài khoản đăng nhập dùng email demo.
    const email = `${workshop.slug}@demo.vcraft.vn`;
    const phone = `09009${String(number).padStart(5, '0')}`;
    const nationalId = `0000009${String(number).padStart(5, '0')}`;
    const gallery = workshop.gallery.map(workshopImageId);
    showrooms.push({
      user: {
        id: ownerId,
        email,
        phone,
        displayName: workshop.ownerName,
        status: 'ACTIVE',
        createdAt: atDay(asOf, -ACCOUNT_AGE_DAYS),
        lockedAt: null,
        lockReason: null,
      },
      profile: {
        ownerName: workshop.ownerName,
        nationalId,
        activeNationalId: nationalId,
        phone,
        workshopAddress: workshop.address,
        submittedAt: atDay(asOf, -205),
        reviewedAt: atDay(asOf, -200),
      },
      showroom: {
        id: showroomId,
        ownerId,
        status: 'PUBLISHED',
        slug: slugify(workshop.name),
        name: workshop.name,
        coverImageId: gallery[0]!,
        address: workshop.address,
        contactPhone: phone,
        contactEmail: email,
        story: workshop.story,
        familyHistory: workshop.familyHistory,
        latitude: workshop.location.lat,
        longitude: workshop.location.lng,
        acceptsVisitors: workshop.acceptsVisitors,
        publishedAt: atDay(asOf, -190 + index),
      },
      gallery,
      categories: [...new Set(workshop.products.map(({ category }) => category))],
      stages: [...STAGES],
      hours: workshop.hours.map((hour) => ({ ...hour, isClosed: false })),
      artisans: workshop.artisans.map(({ name, bio, portrait }, sortOrder) => ({
        name,
        bio,
        portraitImageId: portrait ? workshopImageId(portrait) : null,
        sortOrder,
      })),
      certificates: workshop.certificates.map(({ image, ...certificate }) => ({
        ...certificate,
        imageId: image ? workshopImageId(image) : null,
      })),
    });

    const productIds = new Map<string, string>();
    let featured = 0;
    for (const [position, product] of workshop.products.entries()) {
      const id = fixtureId(`product:workshop:${workshop.slug}:${product.key}`);
      productIds.set(product.key, id);
      products.push({
        id,
        showroomId,
        category: product.category,
        status: product.status ?? 'PUBLIC',
        name: product.name,
        nameNormalized: normalizeProductName(product.name),
        material: product.material,
        dimensions: product.dimensions,
        description: product.description,
        referencePrice: product.referencePrice,
        publishedAt: atDay(asOf, -20 - position),
        collectionOrder: position + 1,
        featuredOrder: product.featured ? ++featured : null,
        imageIds: product.images.map(workshopImageId),
      });
    }

    for (const batch of workshop.batches)
      batchSpecs.push({ workshop, showroomId, productIds, batch });
  }

  // K2 luôn là lô đầu tiên (URL truy xuất in ra khi seed, QR đã in cho demo), dù xưởng xếp theo slug.
  const isK2 = ({ workshop, batch }: (typeof batchSpecs)[number]) =>
    workshop.slug === K2_WORKSHOP.slug && batch.key === K2_WORKSHOP.batch;
  batchSpecs.sort((a, b) => Number(isK2(b)) - Number(isK2(a)));
  // Cách nhau 6 ngày, lô cuối bắt đầu trước asOf đủ lâu để mọi mốc (tối đa 9) đã diễn ra.
  const firstStart = -Math.max(60, batchSpecs.length * 6 + 10);
  for (const { workshop, showroomId, productIds, batch } of batchSpecs) {
    const id = fixtureId(`batch:workshop:${workshop.slug}:${batch.key}`);
    const startDate = atDay(asOf, firstStart + batches.length * 6);
    batches.push({
      id,
      productId: productIds.get(batch.product)!,
      showroomId,
      status: batch.status,
      startDate,
      completedDate:
        batch.status === 'COMPLETED' ? atDay(startDate, batch.milestones.length) : null,
      quantity: batch.quantity,
      note: batch.note,
      milestones: batch.milestones.map((milestone, position) => ({
        id: fixtureId(`milestone:${id}:${position}`),
        stageName: milestone.stage,
        performedDate: atDay(startDate, position),
        description: milestone.description,
        imageIds: milestone.images.map(workshopImageId),
      })),
    });
  }
  return { showrooms, products, batches };
}

/**
 * Bộ dữ liệu theo profile. Perf: xưởng thật + hộ sinh tự động (design §12.1). Demo: các xưởng thật cộng 2 hộ sinh
 * tự động không công khai cho kịch bản K7; các hộ sinh tự động khác (nếu DB còn từ lần seed perf) về Nháp.
 */
export function buildFixtures(seed: number, asOf: Date, village: Village, profile: SeedProfile) {
  const all = buildShowrooms(seed, asOf, village);
  const catalog = buildCatalog(seed, asOf, all);
  const workshops = buildWorkshops(asOf, village);
  if (profile === 'perf') {
    return {
      showrooms: [...workshops.showrooms, ...all],
      products: [...workshops.products, ...catalog.products],
      batches: [...workshops.batches, ...catalog.batches],
      hiddenShowroomIds: [],
      hiddenProductIds: [],
    };
  }

  const generated: Showroom[] = all
    .filter((_, index) => DEMO_GENERATED.has(index))
    .map((fixture) =>
      fixture.showroom.id === all[0]!.showroom.id
        ? {
            ...fixture,
            showroom: { ...fixture.showroom, status: 'DRAFT', slug: null, publishedAt: null },
          }
        : fixture,
    );
  const locked = generated.find(({ user }) => user.status === 'LOCKED')!;
  const kept = new Set(generated.map(({ showroom }) => showroom.id));
  const generatedBatches = catalog.batches.filter(
    ({ showroomId }) => showroomId === locked.showroom.id,
  );
  const batchProducts = new Set(generatedBatches.map(({ productId }) => productId));
  const publicShown = new Map<string, number>();
  const generatedProducts = catalog.products
    .filter(({ id, showroomId, status }) => {
      if (!kept.has(showroomId)) return false;
      if (status !== 'PUBLIC' || batchProducts.has(id)) return true;
      const shown = publicShown.get(showroomId) ?? 0;
      publicShown.set(showroomId, shown + 1);
      return shown < DEMO_PUBLIC_PER_SHOWROOM;
    })
    .map((product) => ({ ...product }));
  // Đánh lại thứ tự bộ sưu tập liền mạch 1..n sau khi lọc.
  for (const showroomId of kept) {
    generatedProducts
      .filter((product) => product.showroomId === showroomId)
      .sort((a, b) => a.collectionOrder - b.collectionOrder)
      .forEach((product, index) => {
        product.collectionOrder = index + 1;
      });
  }
  const keptProducts = new Set(generatedProducts.map(({ id }) => id));
  return {
    // Xưởng thật trước: lô đầu tiên (QR in ra ở log seed) là lô 9 mốc của xưởng thật.
    showrooms: [...workshops.showrooms, ...generated],
    products: [...workshops.products, ...generatedProducts],
    batches: [...workshops.batches, ...generatedBatches],
    hiddenShowroomIds: [
      ...all.filter(({ showroom }) => !kept.has(showroom.id)).map(({ showroom }) => showroom.id),
      ...Object.keys(RETIRED_WORKSHOPS).map((slug) => fixtureId(`showroom:workshop:${slug}`)),
    ],
    hiddenProductIds: [
      ...catalog.products
        .filter(({ id, showroomId }) => kept.has(showroomId) && !keptProducts.has(id))
        .map(({ id }) => id),
      ...Object.entries(RETIRED_WORKSHOPS).flatMap(([slug, keys]) =>
        keys.map((key) => fixtureId(`product:workshop:${slug}:${key}`)),
      ),
    ],
  };
}
