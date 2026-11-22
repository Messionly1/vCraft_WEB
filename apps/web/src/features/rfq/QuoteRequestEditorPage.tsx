import { useCallback, useState } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import type { Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { useLoad } from '../../shared/api/useLoad';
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
  SkeletonText,
  Textarea,
} from '../../shared/ui';
import {
  createQuoteRequest,
  getQuoteRequest,
  listCategories,
  listProcessStages,
  listReferenceProducts,
  publishQuoteRequest,
  updateQuoteRequest,
} from './api';
import {
  toCreateInput,
  toUpdateInput,
  validateRequestForm,
  type RequestFormState,
  type RequestIntent,
} from './requestForm';

type MediaInput = Schemas['MediaInput'];
const path = '/mua-si/yeu-cau';

function initialState(request: Schemas['QuoteRequestDetail'] | null): RequestFormState {
  return {
    title: request?.title ?? '',
    categoryId: request?.category?.id ?? '',
    referenceProductId: request?.referenceProduct?.id ?? '',
    stageIds: request?.stages?.map(({ id }) => id) ?? [],
    quantity: request?.quantity === undefined ? '' : String(request.quantity),
    description: request?.description ?? '',
    budget: request?.budget === undefined ? '' : String(request.budget),
    bidDeadline: request?.bidDeadline ?? '',
    deliveryDeadline: request?.deliveryDeadline ?? '',
  };
}

function RequestForm({
  request,
  categories,
  stages,
  products,
}: {
  request: Schemas['QuoteRequestDetail'] | null;
  categories: Schemas['Category'][];
  stages: Schemas['ProcessStage'][];
  products: Schemas['ProductCard'][];
}) {
  const navigate = useNavigate();
  const [form, setForm] = useState(() => initialState(request));
  const existingFiles = request?.attachments ?? [];
  const fixedAttachmentIds = existingFiles.filter(({ image }) => !image).map(({ id }) => id);
  const initialImages = existingFiles.flatMap(({ image }) => (image ? [image] : []));
  const [images, setImages] = useState<MediaInput[]>(() =>
    initialImages.map(({ id, alt }) => ({ mediaId: id, alt })),
  );
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState<RequestIntent>();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>();

  function update<K extends keyof RequestFormState>(key: K, value: RequestFormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setFields((previous) => ({ ...previous, [key]: '' }));
  }

  async function save(intent: RequestIntent) {
    if (saving || uploading) return;
    const validation = validateRequestForm(form, intent);
    setFields(validation);
    if (Object.keys(validation).length) return;
    setSaving(intent);
    setError(undefined);
    try {
      const attachmentIds = [...fixedAttachmentIds, ...images.map(({ mediaId }) => mediaId)];
      let saved: Schemas['QuoteRequestDetail'];
      if (request) {
        saved = await updateQuoteRequest(
          request.id,
          toUpdateInput(form, attachmentIds, request.version!),
        );
      } else {
        saved = await createQuoteRequest(toCreateInput(form, attachmentIds));
      }
      if (intent === 'publish' && saved.status === 'DRAFT') {
        saved = await publishQuoteRequest(saved.id);
      }
      navigate(intent === 'publish' ? `/san-yeu-cau/${saved.id}` : path, {
        state: { request: saved },
      });
    } catch (caught) {
      setFields(fieldErrors(caught));
      setError(caught);
    } finally {
      setSaving(undefined);
    }
  }

  const canPublish = !request || request.status === 'DRAFT';
  return (
    <Card>
      <CardBody>
        <form noValidate className="grid gap-4">
          <fieldset disabled={Boolean(saving)} className="grid min-w-0 gap-4">
            {error != null && <ErrorBanner error={error} />}
            <FormField label="Tiêu đề" required error={fields.title} hint="Khi đăng: 10–150 ký tự">
              <Input
                value={form.title}
                maxLength={150}
                onChange={(event) => update('title', event.target.value)}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Danh mục" required={canPublish} error={fields.categoryId}>
                <Select
                  value={form.categoryId}
                  onChange={(event) => update('categoryId', event.target.value)}
                >
                  <option value="">Chọn danh mục</option>
                  {categories.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <FormField label="Sản phẩm mẫu" hint="Không bắt buộc">
                <Select
                  value={form.referenceProductId}
                  onChange={(event) => update('referenceProductId', event.target.value)}
                >
                  <option value="">Không chọn sản phẩm mẫu</option>
                  {products.map(({ id, name, showroom }) => (
                    <option key={id} value={id}>
                      {name} · {showroom.name}
                    </option>
                  ))}
                </Select>
              </FormField>
            </div>
            <FormField label="Số lượng (chiếc)" required={canPublish} error={fields.quantity}>
              <Input
                inputMode="numeric"
                value={form.quantity ? formatThousands(Number(form.quantity)) : ''}
                onChange={(event) => {
                  if (/^[\d.]*$/.test(event.target.value))
                    update('quantity', event.target.value.replace(/\./g, '').slice(0, 7));
                }}
              />
            </FormField>
            <FormField
              label="Mô tả yêu cầu"
              required={canPublish}
              error={fields.description}
              hint="Khi đăng: 30–5.000 ký tự"
            >
              <Textarea
                rows={6}
                maxLength={5000}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
              />
            </FormField>
            <fieldset className="grid gap-2">
              <legend className="text-sm font-medium">Công đoạn cần gia công</legend>
              <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-3">
                {stages.map(({ id, name }) => (
                  <label
                    key={id}
                    className="flex min-h-touch items-center gap-2 rounded-control border border-paper-edge px-3 py-2 text-sm"
                  >
                    <input
                      type="checkbox"
                      checked={form.stageIds.includes(id)}
                      onChange={(event) =>
                        update(
                          'stageIds',
                          event.target.checked
                            ? [...form.stageIds, id]
                            : form.stageIds.filter((value) => value !== id),
                        )
                      }
                    />
                    {name}
                  </label>
                ))}
              </div>
            </fieldset>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField label="Hạn nhận báo giá" required={canPublish} error={fields.bidDeadline}>
                <Input
                  type="date"
                  value={form.bidDeadline}
                  onChange={(event) => update('bidDeadline', event.target.value)}
                />
              </FormField>
              <FormField
                label="Hạn giao hàng"
                required={canPublish}
                error={fields.deliveryDeadline}
              >
                <Input
                  type="date"
                  value={form.deliveryDeadline}
                  onChange={(event) => update('deliveryDeadline', event.target.value)}
                />
              </FormField>
            </div>
            <FormField label="Ngân sách dự kiến (đ)" error={fields.budget} hint="Không bắt buộc">
              <Input
                inputMode="numeric"
                value={form.budget ? formatThousands(Number(form.budget)) : ''}
                onChange={(event) => {
                  if (/^[\d.]*$/.test(event.target.value))
                    update('budget', event.target.value.replace(/\./g, '').slice(0, 12));
                }}
              />
            </FormField>
            <ImageUploader
              context="RFQ_ATTACHMENT"
              value={images}
              initialImages={initialImages}
              onUploadingChange={setUploading}
              onChange={setImages}
              max={5}
              label="Ảnh đính kèm"
              hint="Tối đa 5 ảnh, mỗi ảnh có thể thêm mô tả thay thế."
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                loading={saving === 'draft'}
                disabled={uploading}
                onClick={() => void save('draft')}
              >
                Lưu nháp
              </Button>
              {canPublish && (
                <Button
                  type="button"
                  loading={saving === 'publish'}
                  disabled={uploading}
                  onClick={() => void save('publish')}
                >
                  Đăng lên sàn
                </Button>
              )}
              <ButtonLink to={path} variant="ghost">
                Hủy
              </ButtonLink>
            </div>
          </fieldset>
        </form>
      </CardBody>
    </Card>
  );
}

export default function QuoteRequestEditorPage() {
  const { requestId } = useParams();
  const load = useCallback(
    async (signal: AbortSignal) => {
      const [categories, stages, products, request] = await Promise.all([
        listCategories(signal),
        listProcessStages(signal),
        listReferenceProducts(signal),
        requestId ? getQuoteRequest(requestId, signal) : null,
      ]);
      return {
        categories: categories.items,
        stages: stages.items,
        products: products.items,
        request,
      };
    },
    [requestId],
  );
  const { resource, reload } = useLoad(load);
  return (
    <section className="mx-auto grid w-full max-w-4xl min-w-0 gap-4 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title={requestId ? 'Sửa yêu cầu' : 'Tạo yêu cầu'}
        breadcrumbs={[{ label: 'Yêu cầu của tôi', to: path }]}
      />
      {resource.status === 'loading' && <SkeletonText lines={8} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && <RequestForm {...resource.data} />}
    </section>
  );
}
