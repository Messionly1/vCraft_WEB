// Trang giới thiệu design system (chỉ có khi chạy dev, route /__ui). Xem nhanh token và thành phần shared/ui
// trước khi dùng; không có trong bản build production. Nội dung: docs/05-ui-spec.md §2, §3.
import { useEffect, useRef, useState } from 'react';
import theme from '../../../tailwind.config';
import { ApiError, type Schemas } from '../api/client';
import {
  Button,
  ButtonLink,
  Card,
  CardBody,
  CardMedia,
  EmptyState,
  ErrorBanner,
  FanPattern,
  FormField,
  ImageFrame,
  ImageUploader,
  Input,
  Logo,
  PageHeader,
  Pagination,
  Select,
  SkeletonCard,
  SkeletonText,
  STATUS,
  StatusBadge,
  Textarea,
  type StatusKind,
  type UploadFn,
} from '../ui';

const SWATCHES: { group: string; items: [string, string][] }[] = [
  {
    group: 'Tre (brand)',
    items: [
      ['bg-brand-50', 'brand-50'],
      ['bg-brand-100', 'brand-100'],
      ['bg-brand-300', 'brand-light'],
      ['bg-brand', 'brand'],
      ['bg-brand-dark', 'brand-dark'],
      ['bg-brand-900', 'brand-900'],
    ],
  },
  {
    group: 'Sơn son (accent)',
    items: [
      ['bg-accent-50', 'accent-50'],
      ['bg-accent-light', 'accent-light'],
      ['bg-accent', 'accent'],
      ['bg-accent-dark', 'accent-dark'],
    ],
  },
  {
    group: 'Giấy dó (paper) · Mực (ink)',
    items: [
      ['bg-paper-light', 'paper-light'],
      ['bg-paper', 'paper'],
      ['bg-paper-dark', 'paper-dark'],
      ['bg-paper-edge', 'paper-edge'],
      ['bg-ink-muted', 'ink-muted'],
      ['bg-ink', 'ink'],
    ],
  },
  {
    group: 'Trạng thái',
    items: [
      ['bg-success', 'success'],
      ['bg-warning', 'warning'],
      ['bg-danger', 'danger'],
      ['bg-info', 'info'],
    ],
  },
];

const PRODUCTS = [
  { name: 'Quạt lụa vẽ sen', price: '85.000 đ', shop: 'Xưởng quạt Bà Lan', hue: 'bg-brand-200' },
  {
    name: 'Quạt giấy dó in logo',
    price: '35.000 đ',
    shop: 'Hộ Nguyễn Văn Tâm',
    hue: 'bg-accent-100',
  },
  { name: 'Quạt nan tre đan', price: '50.000 đ', shop: 'Xưởng Phùng Gia', hue: 'bg-paper-edge' },
];

const { brand, paper } = theme.theme.extend.colors;
const fanSvg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 240 180">
  <rect width="240" height="180" fill="${paper.light}"/>
  <path d="M120 144 31 69a116 116 0 0 1 178 0Z" fill="${brand.DEFAULT}"/>
  <path d="m120 144-64-92m64 92-31-108m31 108V31m0 113 31-108m-31 108 64-92"
    stroke="${paper.light}" stroke-width="2" fill="none"/>
</svg>`;
const fanUrl = `data:image/svg+xml,${encodeURIComponent(fanSvg)}`;
const fan: Schemas['ImageRef'] = {
  id: 'demo-fan',
  isPrivate: false,
  width: 240,
  height: 180,
  urls: { thumb: fanUrl, medium: fanUrl, large: fanUrl },
};
const unavailableUrl = '/__missing-ui-demo-image.webp';
const unavailableImage = {
  ...fan,
  id: 'demo-unavailable',
  urls: { thumb: unavailableUrl, medium: unavailableUrl, large: unavailableUrl },
};

function ImageShowcase() {
  const [media, setMedia] = useState<Schemas['MediaInput'][]>([]);
  const objectUrls = useRef(new Map<string, string>());
  const nextId = useRef(0);
  useEffect(() => {
    const urls = objectUrls.current;
    return () => {
      for (const url of urls.values()) URL.revokeObjectURL(url);
      urls.clear();
    };
  }, []);

  const fakeUpload: UploadFn = (files, _context, onProgress, signal) =>
    new Promise((resolve, reject) => {
      signal.throwIfAborted();
      const duration = 1500;
      const startedAt = performance.now();
      const total = files.reduce((sum, file) => sum + file.size, 0);
      const abort = () => {
        clearInterval(timer);
        reject(signal.reason);
      };
      const timer = setInterval(() => {
        const elapsed = performance.now() - startedAt;
        onProgress(Math.min(total, Math.floor((elapsed / 1200) * total)), total);
        if (elapsed < duration) return;
        clearInterval(timer);
        signal.removeEventListener('abort', abort);
        resolve(
          files.map((file) => {
            if (file.name.toLowerCase().includes('loi')) {
              return {
                fileName: file.name,
                ok: false,
                error: {
                  code: 'ERR-MEDIA-05',
                  message: `Tệp ${file.name} bị hỏng hoặc quá lớn để xử lý.`,
                },
              };
            }
            const id = `demo-${++nextId.current}`;
            const url = URL.createObjectURL(file);
            objectUrls.current.set(id, url);
            return {
              fileName: file.name,
              ok: true,
              media: {
                id,
                kind: 'IMAGE',
                originalName: file.name,
                sizeBytes: file.size,
                mimeType: file.type,
                image: { id, isPrivate: false, urls: { thumb: url, medium: url, large: url } },
              },
            };
          }),
        );
      }, 100);
      signal.addEventListener('abort', abort, { once: true });
    });

  function changeMedia(value: Schemas['MediaInput'][]) {
    const retained = new Set(value.map(({ mediaId }) => mediaId));
    for (const [id, url] of objectUrls.current) {
      if (retained.has(id)) continue;
      URL.revokeObjectURL(url);
      objectUrls.current.delete(id);
    }
    setMedia(value);
  }

  return (
    <Section title="Ảnh (ImageFrame, ImageUploader)">
      <div className="grid grid-cols-3 gap-2 sm:gap-4">
        <ImageFrame image={fan} alt="Quạt nan Chàng Sơn" className="rounded-control" />
        <ImageFrame image={unavailableImage} alt="Ảnh lỗi" className="rounded-control" />
        <ImageFrame image={null} alt="Chưa có ảnh" className="rounded-control" />
      </div>
      <ImageUploader
        context="PRODUCT"
        value={media}
        onChange={changeMedia}
        max={5}
        label="Ảnh sản phẩm"
        hint="Tải thử JPG, PNG hoặc WebP. Tệp có tên chứa “loi” dùng để xem trạng thái lỗi."
        upload={fakeUpload}
      />
    </Section>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="flex flex-col gap-4 border-t border-paper-edge py-8">
      <h2 className="text-xl font-semibold">{title}</h2>
      {children}
    </section>
  );
}

export default function UiShowcasePage() {
  const [name, setName] = useState('Q');
  const [loading, setLoading] = useState(false);
  const nameError = name.trim().length < 3 ? 'Tên sản phẩm cần 3–120 ký tự.' : null;

  return (
    <div className="mx-auto max-w-page px-4 py-8">
      <PageHeader
        title="Design system vCraft"
        description="Trang xem thử token và thành phần dùng chung (chỉ có khi chạy dev). Chi tiết ở docs/05-ui-spec.md §2, §3."
        breadcrumbs={[{ label: 'Trang chủ', to: '/' }, { label: 'Design system' }]}
        actions={
          <>
            <ButtonLink to="/" variant="secondary">
              Về trang chủ
            </ButtonLink>
            <Button>Hành động chính</Button>
          </>
        }
      />

      <Section title="Logo và họa tiết nan quạt">
        <div className="grid gap-4 md:grid-cols-3">
          <div className="relative isolate flex flex-wrap items-center gap-4 overflow-hidden rounded-card bg-paper-light p-4 text-brand-dark">
            <FanPattern density="sparse" className="-z-10" />
            <Logo variant="full" size={160} />
            <Logo variant="mark" size={24} />
          </div>
          <div className="relative isolate flex items-center overflow-hidden rounded-card bg-brand-900 p-4 text-paper-light">
            <FanPattern density="regular" className="-z-10" />
            <Logo variant="full" size={160} />
          </div>
          <div className="relative isolate flex items-center overflow-hidden rounded-card bg-accent-50 p-4 text-accent">
            <FanPattern density="dense" opacity={0.15} className="-z-10" />
            <Logo variant="mark" size={48} />
          </div>
        </div>
      </Section>

      <Section title="Màu">
        {SWATCHES.map((g) => (
          <div key={g.group}>
            <p className="mb-2 text-sm font-medium text-ink-muted">{g.group}</p>
            <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
              {g.items.map(([cls, label]) => (
                <div key={label} className="flex flex-col gap-1">
                  <div className={`h-14 rounded-control border border-paper-edge ${cls}`} />
                  <span className="text-xs text-ink-muted">{label}</span>
                </div>
              ))}
            </div>
          </div>
        ))}
      </Section>

      <Section title="Kiểu chữ">
        <p className="font-display text-3xl font-semibold">Lora – Làng quạt Chàng Sơn</p>
        <p className="font-display text-xl">Tinh hoa làng nghề, muôn phương lan tỏa</p>
        <p>
          Be Vietnam Pro – Mỗi chiếc quạt đi qua chín công đoạn: chọn tre, chẻ và vót nan, phơi sấy,
          ghép khung, bồi giấy, vẽ hoa văn, hoàn thiện, kiểm phẩm.
        </p>
        <p className="text-sm text-ink-muted">Chữ phụ (ink-muted) · Ngày bắt đầu 01/12/2026</p>
      </Section>

      <Section title="Nút">
        <div className="flex flex-wrap items-center gap-3">
          <Button>Primary</Button>
          <Button variant="secondary">Secondary</Button>
          <Button variant="ghost">Ghost</Button>
          <Button variant="danger">Xóa sản phẩm</Button>
          <Button disabled>Disabled</Button>
          <Button
            loading={loading}
            onClick={() => {
              setLoading(true);
              setTimeout(() => setLoading(false), 1500);
            }}
          >
            {loading ? 'Đang lưu…' : 'Bấm để thử loading'}
          </Button>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Button size="sm">Size sm</Button>
          <Button size="md">Size md (44 px)</Button>
          <Button size="lg">Size lg</Button>
        </div>
      </Section>

      <Section title="Thẻ trong lưới (Card + CardMedia + CardBody)">
        <ul className="grid grid-cols-2 gap-4 md:grid-cols-3 lg:grid-cols-4">
          {PRODUCTS.map((p) => (
            <Card as="li" key={p.name} interactive>
              <CardMedia>
                <div className={`flex h-full w-full items-center justify-center ${p.hue}`}>
                  <span className="text-xs text-ink-muted">ảnh sản phẩm</span>
                </div>
              </CardMedia>
              <CardBody>
                <p className="font-semibold leading-snug">{p.name}</p>
                <p className="text-sm text-ink-muted">{p.shop}</p>
                <p className="text-sm">
                  <span className="text-ink-muted">Giá tham khảo </span>
                  <span className="font-semibold text-brand">{p.price}</span>
                </p>
              </CardBody>
            </Card>
          ))}
          <li>
            <SkeletonCard />
          </li>
        </ul>
      </Section>

      <ImageShowcase />

      <Section title="Form (FormField, Input, Select, Textarea)">
        <Card padded className="grid max-w-2xl gap-4">
          <FormField label="Tên sản phẩm" required error={nameError} hint="3–120 ký tự">
            <Input value={name} onChange={(e) => setName(e.target.value)} />
          </FormField>
          <FormField label="Danh mục" required hint="Chỉ danh mục đang hoạt động">
            <Select defaultValue="">
              <option value="" disabled>
                Chọn danh mục
              </option>
              <option>Quạt giấy</option>
              <option>Quạt vải / lụa</option>
              <option>Quạt nan tre</option>
            </Select>
          </FormField>
          <FormField label="Mô tả" hint="Tối đa 5.000 ký tự">
            <Textarea placeholder="Chất liệu, kích thước, câu chuyện của mẫu quạt…" />
          </FormField>
          <FormField label="Ô bị khóa">
            <Input disabled value="Không sửa được" />
          </FormField>
        </Card>
      </Section>

      <Section title="Nhãn trạng thái (StatusBadge)">
        <div className="flex flex-col gap-3">
          {(Object.keys(STATUS) as StatusKind[]).map((kind) => (
            <div key={kind} className="flex flex-wrap items-center gap-2">
              <span className="w-28 text-xs text-ink-muted">{kind}</span>
              {Object.keys(STATUS[kind]).map((s) => (
                <StatusBadge key={s} kind={kind} status={s as never} />
              ))}
            </div>
          ))}
        </div>
      </Section>

      <Section title="Trạng thái của danh sách">
        <div className="grid gap-4 md:grid-cols-2">
          <ErrorBanner
            title="Không tải được danh sách"
            error={
              new ApiError(500, 'ERR-SYS-03', 'Hệ thống đang gặp sự cố. Vui lòng thử lại sau.')
            }
            onRetry={() => undefined}
          />
          <ErrorBanner error={new TypeError('Failed to fetch')} />
          <EmptyState
            title="Chưa có sản phẩm"
            description="Tạo sản phẩm đầu tiên để khách thấy trong showroom của bạn."
            action={<Button>Tạo sản phẩm</Button>}
          />
          <Card padded>
            <SkeletonText lines={4} />
          </Card>
        </div>
      </Section>

      <Section title="Phân trang (đổi ?page= trên URL)">
        <Pagination meta={{ page: 6, pageSize: 24, total: 300 }} />
        <p className="text-center text-xs text-ink-muted">
          Thu hẹp cửa sổ dưới 640 px để thấy dạng &quot;Trang x / y&quot;.
        </p>
      </Section>
    </div>
  );
}
