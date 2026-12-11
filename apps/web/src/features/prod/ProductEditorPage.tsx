import { useCallback, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { useLoad } from '../../shared/api/useLoad';
import { RequireRole } from '../../shared/auth/RequireRole';
import { formatThousands } from '../../shared/lib/format';
import {
  Button,
  ButtonLink,
  Card,
  CardBody,
  ErrorBanner,
  FormField,
  ImageUploader,
  Input,
  PageHeader,
  Select,
  Skeleton,
  STATUS,
  Textarea,
  useConfirm,
  useToast,
} from '../../shared/ui';
import { createProduct, getMyProduct, listCategories, updateProduct } from './api';
import { LeafPreview } from './preview/LeafPreview';

const path = '/xuong/san-pham';
const formColumns = 'grid min-w-0 gap-4 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)]';
type ProductStatus = Schemas['ProductStatus'];
type MediaInput = Schemas['MediaInput'];

function ProductForm({
  product,
  categories,
  reload,
}: {
  product: Schemas['MyProduct'] | null;
  categories: Schemas['Category'][];
  reload(): void;
}) {
  const askConfirm = useConfirm();
  const navigate = useNavigate();
  const toast = useToast();
  const [form, setForm] = useState({
    name: product?.name ?? '',
    categoryId: product?.category.id ?? '',
    description: product?.description ?? '',
    material: product?.material ?? '',
    dimensions: product?.dimensions ?? '',
    referencePrice: product?.referencePrice === undefined ? '' : String(product.referencePrice),
    status: product?.status ?? 'DRAFT',
  });
  const [images, setImages] = useState<MediaInput[]>(() =>
    (product?.images ?? []).map(({ id, alt }) => ({ mediaId: id, alt })),
  );
  const [cover, setCover] = useState<Schemas['ImageRef'] | undefined>(product?.images[0]);
  const showCover = useCallback((list: Schemas['ImageRef'][]) => setCover(list[0]), []);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>();
  const statuses: ProductStatus[] =
    product?.status === 'PUBLIC' || product?.status === 'HIDDEN'
      ? ['PUBLIC', 'HIDDEN']
      : ['DRAFT', 'PUBLIC'];

  function update<K extends keyof typeof form>(key: K, value: (typeof form)[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setFields((previous) => ({ ...previous, [key]: '' }));
  }

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving || uploading) return;
    setError(undefined);
    const name = form.name.trim();
    const referencePrice = form.referencePrice ? Number(form.referencePrice) : undefined;
    const validation: Record<string, string> = {};
    if (name.length < 3) validation.name = 'Nhập ít nhất 3 ký tự.';
    if (!form.categoryId) validation.categoryId = 'Chọn một danh mục.';
    if (
      referencePrice !== undefined &&
      (!Number.isInteger(referencePrice) || referencePrice < 1 || referencePrice > 1_000_000_000)
    ) {
      validation.referencePrice = 'Nhập giá từ 1 đến 1.000.000.000 đ.';
    }
    if (form.status === 'PUBLIC') {
      if (referencePrice === undefined)
        validation.referencePrice = 'Nhập giá tham khảo để công khai.';
      if (!images.length) validation.images = 'Thêm ít nhất một ảnh để công khai.';
    }
    setFields(validation);
    if (Object.keys(validation).length) return;

    const description = form.description.trim();
    const material = form.material.trim();
    const dimensions = form.dimensions.trim();
    setSaving(true);
    try {
      if (product) {
        await updateProduct(product.id, {
          name,
          images,
          ...(form.categoryId !== product.category.id ? { categoryId: form.categoryId } : {}),
          description: description || null,
          material: material || null,
          dimensions: dimensions || null,
          referencePrice: referencePrice ?? null,
          status: form.status,
          version: product.version,
        });
      } else {
        await createProduct({
          name,
          categoryId: form.categoryId,
          images,
          description: description || undefined,
          material: material || undefined,
          dimensions: dimensions || undefined,
          referencePrice,
          status: form.status === 'PUBLIC' ? 'PUBLIC' : 'DRAFT',
        });
      }
      toast.success(product ? 'Đã lưu sản phẩm' : 'Đã tạo sản phẩm');
      navigate(path);
    } catch (caught) {
      setFields(fieldErrors(caught));
      setError(caught);
    } finally {
      setSaving(false);
    }
  }

  const conflict = error instanceof ApiError && error.code === 'ERR-SYS-04';
  return (
    <Card>
      <CardBody>
        <form onSubmit={(event) => void submit(event)} noValidate>
          <fieldset disabled={saving} className="grid min-w-0 gap-4">
            {error != null && <ErrorBanner error={error} />}
            {conflict && (
              <div>
                <Button
                  variant="secondary"
                  onClick={async () => {
                    if (
                      await askConfirm({
                        message: 'Tải bản mới nhất? Các thay đổi chưa lưu sẽ bị bỏ.',
                        confirmLabel: 'Tải bản mới',
                        tone: 'danger',
                      })
                    )
                      reload();
                  }}
                >
                  Tải dữ liệu mới nhất
                </Button>
              </div>
            )}
            <div className={formColumns}>
              <div className="grid min-w-0 content-start gap-4">
                <FormField label="Tên sản phẩm" required error={fields.name}>
                  <Input
                    value={form.name}
                    maxLength={120}
                    onChange={(event) => update('name', event.target.value)}
                  />
                </FormField>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Danh mục" required error={fields.categoryId}>
                    <Select
                      value={form.categoryId}
                      onChange={(event) => update('categoryId', event.target.value)}
                    >
                      <option value="">Chọn danh mục</option>
                      {categories.length === 0 && <option disabled>Chưa có danh mục</option>}
                      {product && !categories.some(({ id }) => id === product.category.id) && (
                        <option value={product.category.id}>{product.category.name} (đã ẩn)</option>
                      )}
                      {categories.map(({ id, name }) => (
                        <option key={id} value={id}>
                          {name}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                  <FormField label="Trạng thái" required error={fields.status}>
                    <Select
                      value={form.status}
                      onChange={(event) => update('status', event.target.value as ProductStatus)}
                    >
                      {statuses.map((status) => (
                        <option key={status} value={status}>
                          {STATUS.product[status].label}
                        </option>
                      ))}
                    </Select>
                  </FormField>
                </div>
                <FormField label="Mô tả" error={fields.description}>
                  <Textarea
                    value={form.description}
                    maxLength={5000}
                    onChange={(event) => update('description', event.target.value)}
                  />
                </FormField>
                <div className="grid gap-4 sm:grid-cols-2">
                  <FormField label="Chất liệu" error={fields.material}>
                    <Input
                      value={form.material}
                      maxLength={200}
                      onChange={(event) => update('material', event.target.value)}
                    />
                  </FormField>
                  <FormField label="Kích thước" error={fields.dimensions}>
                    <Input
                      value={form.dimensions}
                      maxLength={100}
                      onChange={(event) => update('dimensions', event.target.value)}
                    />
                  </FormField>
                </div>
                <FormField
                  label="Giá tham khảo (đ/chiếc)"
                  required={form.status === 'PUBLIC'}
                  error={fields.referencePrice}
                >
                  <Input
                    inputMode="numeric"
                    value={form.referencePrice ? formatThousands(Number(form.referencePrice)) : ''}
                    onChange={(event) => {
                      if (/^[\d.]*$/.test(event.target.value))
                        update(
                          'referencePrice',
                          event.target.value.replace(/\./g, '').slice(0, 10),
                        );
                    }}
                  />
                </FormField>
              </div>
              <div className="grid min-w-0 content-start gap-4">
                <LeafPreview
                  cover={cover}
                  name={form.name}
                  referencePrice={form.referencePrice ? Number(form.referencePrice) : undefined}
                  isPublic={form.status === 'PUBLIC'}
                />
                <ImageUploader
                  fallbackAlt={form.name.trim() || 'Ảnh sản phẩm'}
                  context="PRODUCT"
                  value={images}
                  initialImages={product?.images}
                  onUploadingChange={setUploading}
                  onImagesChange={showCover}
                  onChange={(value) => {
                    setImages(value);
                    setFields((previous) => ({ ...previous, images: '' }));
                  }}
                  max={10}
                  label="Ảnh sản phẩm"
                />
                {fields.images && (
                  <p role="alert" className="text-sm text-danger">
                    {fields.images}
                  </p>
                )}
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button type="submit" loading={saving} disabled={uploading}>
                {uploading ? 'Đang tải ảnh…' : 'Lưu sản phẩm'}
              </Button>
              <ButtonLink to={path} variant="secondary">
                Hủy
              </ButtonLink>
            </div>
          </fieldset>
        </form>
      </CardBody>
    </Card>
  );
}

function ProductEditor() {
  const { productId } = useParams();
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [categories, product] = await Promise.all([
        listCategories(signal),
        productId ? getMyProduct(productId, signal) : null,
      ]);
      return { categories: categories.items, product };
    },
    [productId],
  );
  const { resource, reload } = useLoad(load);
  return (
    <section className="mx-auto w-full max-w-page min-w-0 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title={productId ? 'Sửa sản phẩm' : 'Tạo sản phẩm'}
        breadcrumbs={[{ label: 'Sản phẩm của tôi', to: path }]}
      />
      {resource.status === 'loading' && (
        <Card padded role="status" aria-label="Đang tải biểu mẫu sản phẩm" className="grid gap-4">
          <div className={formColumns}>
            <div className="grid gap-4">
              <Skeleton className="h-16" />
              <div className="grid gap-4 sm:grid-cols-2">
                <Skeleton className="h-16" />
                <Skeleton className="h-16" />
              </div>
              <Skeleton className="h-32" />
              <Skeleton className="h-16" />
            </div>
            <div className="grid content-start gap-4">
              <Skeleton className="h-24" />
              {productId && (
                <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-4">
                  {[0, 1, 2, 3].map((item) => (
                    <Skeleton key={item} className="aspect-square" />
                  ))}
                </div>
              )}
            </div>
          </div>
          <Skeleton className="min-h-touch w-32" />
        </Card>
      )}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && <ProductForm {...resource.data} reload={reload} />}
    </section>
  );
}

export default function ProductEditorPage() {
  return (
    <RequireRole roles={['ARTISAN']}>
      <ProductEditor />
    </RequireRole>
  );
}
