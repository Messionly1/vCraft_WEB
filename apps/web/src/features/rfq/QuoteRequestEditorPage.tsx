import { useCallback, useMemo, useState } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { bookSummary, sampleBook } from '../../shared/lib/sampleBook';
import { parseQuantityParam } from '../../shared/lib/quoteQuantity';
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
  getProduct,
  getQuoteRequest,
  listCategories,
  listProcessStages,
  listReferenceProducts,
  publishQuoteRequest,
  updateQuoteRequest,
} from './api';
import {
  includeSelected,
  saveQuoteRequest,
  validationSummary,
  validateRequestForm,
  type RequestFormState,
  type RequestIntent,
} from './requestForm';
import { readDraft } from '../../shared/lib/designDraft';
import { DesignDraftCard } from './DesignDraftCard';
import {
  attachmentIdsFor,
  attachmentSlotsLeft,
  canSaveRequest,
  draftForNewRequest,
  uploaderMax,
} from './designDraftForm';
import { SizeHelper } from './SizeHelper';
import { Blueprint } from './Blueprint';

type MediaInput = Schemas['MediaInput'];
type ProductOption = { id: string; name: string; showroomName?: string };
const path = '/mua-si/yeu-cau';

function initialState(
  request: Schemas['QuoteRequestDetail'] | null,
  initialProduct?: Schemas['ProductPublic'],
): RequestFormState {
  return {
    title: request?.title ?? '',
    categoryId: request?.category?.id ?? initialProduct?.category.id ?? '',
    referenceProductId: request?.referenceProduct?.id ?? initialProduct?.id ?? '',
    stageIds: request?.stages?.map(({ id }) => id) ?? [],
    quantity: request?.quantity === undefined ? '' : String(request.quantity),
    description: request?.description ?? '',
    budget: request?.budget === undefined ? '' : String(request.budget),
    bidDeadline: request?.bidDeadline ?? '',
    deliveryDeadline: request?.deliveryDeadline ?? '',
  };
}

function productOption(product: Schemas['ProductCard'] | Schemas['ProductPublic']): ProductOption {
  return { id: product.id, name: product.name, showroomName: product.showroom.name };
}

function ReferenceProductPicker({
  initialProducts,
  initialSelected,
  value,
  onChange,
}: {
  initialProducts: Schemas['ProductCard'][];
  initialSelected?: ProductOption;
  value: string;
  onChange(value: string): void;
}) {
  const [query, setQuery] = useState('');
  const [selected, setSelected] = useState(initialSelected);
  const load = useCallback(
    async (signal: AbortSignal) => {
      const normalized = query.trim();
      return normalized.length >= 2
        ? listReferenceProducts(normalized, signal)
        : { items: initialProducts };
    },
    [initialProducts, query],
  );
  const { resource, reload } = useLoad(load);
  const options = includeSelected(
    resource.status === 'ready' ? resource.data.items.map(productOption) : [],
    selected,
  );

  return (
    <FormField label="Sản phẩm mẫu" hint="Không bắt buộc; nhập ít nhất 2 ký tự để tìm">
      <div className="grid gap-2">
        <Input
          aria-label="Tìm sản phẩm mẫu"
          placeholder="Tìm theo tên sản phẩm"
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
        {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
        <Select
          value={value}
          disabled={resource.status === 'loading'}
          onChange={(event) => {
            const next = event.target.value;
            setSelected(options.find(({ id }) => id === next));
            onChange(next);
          }}
        >
          <option value="">
            {resource.status === 'loading' ? 'Đang tìm sản phẩm…' : 'Không chọn sản phẩm mẫu'}
          </option>
          {options.map(({ id, name, showroomName }) => (
            <option key={id} value={id}>
              {name}
              {showroomName ? ` · ${showroomName}` : ''}
            </option>
          ))}
        </Select>
      </div>
    </FormField>
  );
}

function RequestForm({
  request,
  categories,
  stages,
  products,
  initialProduct,
}: {
  request: Schemas['QuoteRequestDetail'] | null;
  categories: Schemas['Category'][];
  stages: Schemas['ProcessStage'][];
  products: Schemas['ProductCard'][];
  initialProduct?: Schemas['ProductPublic'];
}) {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  // A fan designed on the home page (?mau=thiet-ke): its summary fills an empty description.
  const [draft, setDraft] = useState(() =>
    draftForNewRequest(!request, searchParams.get('mau'), readDraft),
  );
  const [current, setCurrent] = useState(request);
  const [form, setForm] = useState(() => {
    const state = initialState(request, initialProduct);
    // Or the buyer's sample book from the product pages (?mau=so-mau): one line per sample.
    const prefill =
      draft?.summary ??
      (!request && searchParams.get('mau') === 'so-mau' && sampleBook.all().length > 0
        ? bookSummary(sampleBook.all(), window.location.origin)
        : undefined);
    // A quantity picked on the product page's wholesale estimator (?soLuong=).
    const quantity = request ? null : parseQuantityParam(searchParams.get('soLuong'));
    const withQuantity =
      quantity && !state.quantity ? { ...state, quantity: String(quantity) } : state;
    return prefill && !withQuantity.description
      ? { ...withQuantity, description: prefill }
      : withQuantity;
  });
  const existingFiles = request?.attachments ?? [];
  const fixedAttachmentIds = existingFiles.filter(({ image }) => !image).map(({ id }) => id);
  const savedImages = existingFiles.flatMap(({ image }) => (image ? [image] : []));
  const [draftImages, setDraftImages] = useState<Schemas['ImageRef'][]>([]);
  const [images, setImages] = useState<MediaInput[]>(() =>
    savedImages.map(({ id, alt }) => ({ mediaId: id, alt })),
  );
  // eslint-disable-next-line react-hooks/exhaustive-deps -- saved images only change with the request
  const initialImages = useMemo(() => [...savedImages, ...draftImages], [request, draftImages]);
  const [uploaderUploading, setUploaderUploading] = useState(false);
  const [uploaderInFlight, setUploaderInFlight] = useState(0);
  const [draftUploading, setDraftUploading] = useState(false);
  const uploading = uploaderUploading || draftUploading;
  const [saving, setSaving] = useState<RequestIntent>();
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>();

  function update<K extends keyof RequestFormState>(key: K, value: RequestFormState[K]) {
    setForm((previous) => ({ ...previous, [key]: value }));
    setFields((previous) => ({ ...previous, [key]: '' }));
    setError(undefined);
  }

  function validateOnBlur(key: keyof RequestFormState) {
    const error = validateRequestForm(
      form,
      'publish',
      undefined,
      current?.status === 'SENT' ? current.postedAt : undefined,
    )[key];
    setFields((previous) => ({ ...previous, [key]: error ?? '' }));
  }

  async function save(intent: RequestIntent) {
    if (!canSaveRequest({ saving: Boolean(saving), uploaderUploading, draftUploading })) return;
    const validation = validateRequestForm(
      form,
      current?.status === 'SENT' ? 'publish' : intent,
      undefined,
      current?.status === 'SENT' ? current.postedAt : undefined,
    );
    setFields(validation);
    if (Object.keys(validation).length) {
      setError(validationSummary(intent));
      return;
    }
    setSaving(intent);
    setError(undefined);
    try {
      const attachmentIds = attachmentIdsFor(
        fixedAttachmentIds,
        images.map(({ mediaId }) => mediaId),
      );
      if (!attachmentIds) throw new Error('Chỉ đính kèm được tối đa 5 tệp. Hãy bỏ bớt tệp.');
      const saved = await saveQuoteRequest(
        current,
        form,
        attachmentIds,
        intent,
        { create: createQuoteRequest, update: updateQuoteRequest, publish: publishQuoteRequest },
        setCurrent,
      );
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

  const canPublish = !current || current.status === 'DRAFT';
  const requiresPublishedFields = canPublish || current?.status === 'SENT';
  const selectedProduct = initialProduct
    ? productOption(initialProduct)
    : request?.referenceProduct?.id
      ? { id: request.referenceProduct.id, name: request.referenceProduct.name }
      : undefined;
  return (
    <Card>
      <CardBody>
        <form noValidate className="grid min-w-0 gap-4">
          <fieldset
            disabled={Boolean(saving)}
            className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-4"
          >
            {error != null && <ErrorBanner error={error} />}
            {draft && (
              <DesignDraftCard
                draft={draft}
                canAttach={
                  attachmentSlotsLeft({
                    fixed: fixedAttachmentIds.length,
                    images: images.length,
                    uploading: uploaderInFlight,
                    draftUploading,
                  }) > 0
                }
                onUploadingChange={setDraftUploading}
                onAttached={(media, image) => {
                  setDraftImages((previous) => [...previous, image]);
                  setImages((previous) => [...previous, media]);
                }}
                onDismiss={() => setDraft(null)}
              />
            )}
            <FormField label="Tiêu đề" required error={fields.title} hint="Khi đăng: 10–150 ký tự">
              <Input
                value={form.title}
                maxLength={150}
                onChange={(event) => update('title', event.target.value)}
                onBlur={() => validateOnBlur('title')}
              />
            </FormField>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Danh mục"
                required={requiresPublishedFields}
                error={fields.categoryId}
              >
                <Select
                  value={form.categoryId}
                  onChange={(event) => update('categoryId', event.target.value)}
                  onBlur={() => validateOnBlur('categoryId')}
                >
                  <option value="">Chọn danh mục</option>
                  {categories.map(({ id, name }) => (
                    <option key={id} value={id}>
                      {name}
                    </option>
                  ))}
                </Select>
              </FormField>
              <ReferenceProductPicker
                initialProducts={products}
                initialSelected={selectedProduct}
                value={form.referenceProductId}
                onChange={(value) => update('referenceProductId', value)}
              />
            </div>
            <FormField
              label="Số lượng (chiếc)"
              required={requiresPublishedFields}
              error={fields.quantity}
            >
              <Input
                inputMode="numeric"
                value={form.quantity ? formatThousands(Number(form.quantity)) : ''}
                onChange={(event) => {
                  if (/^[\d.]*$/.test(event.target.value))
                    update('quantity', event.target.value.replace(/\./g, '').slice(0, 7));
                }}
                onBlur={() => validateOnBlur('quantity')}
              />
            </FormField>
            <FormField
              label="Mô tả yêu cầu"
              required={requiresPublishedFields}
              error={fields.description}
              hint="Khi đăng: 30–5.000 ký tự"
            >
              <Textarea
                rows={6}
                maxLength={5000}
                value={form.description}
                onChange={(event) => update('description', event.target.value)}
                onBlur={() => validateOnBlur('description')}
              />
            </FormField>
            <SizeHelper
              description={form.description}
              referenceDimensions={initialProduct?.dimensions}
              onApply={(text) => update('description', text)}
            />
            <Blueprint
              description={form.description}
              quantity={form.quantity ? Number(form.quantity) || null : null}
              stageNames={(form.stageIds.length
                ? stages.filter(({ id }) => form.stageIds.includes(id))
                : stages
              ).map(({ name }) => name)}
              onApply={(text) => update('description', text)}
            />
            <fieldset className="grid min-w-0 gap-2">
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
              <FormField
                label="Hạn nhận báo giá"
                required={requiresPublishedFields}
                error={fields.bidDeadline}
              >
                <Input
                  type="date"
                  value={form.bidDeadline}
                  onChange={(event) => update('bidDeadline', event.target.value)}
                  onBlur={() => validateOnBlur('bidDeadline')}
                />
              </FormField>
              <FormField
                label="Hạn giao hàng"
                required={requiresPublishedFields}
                error={fields.deliveryDeadline}
              >
                <Input
                  type="date"
                  value={form.deliveryDeadline}
                  onChange={(event) => update('deliveryDeadline', event.target.value)}
                  onBlur={() => validateOnBlur('deliveryDeadline')}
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
                onBlur={() => validateOnBlur('budget')}
              />
            </FormField>
            <ImageUploader
              context="RFQ_ATTACHMENT"
              value={images}
              initialImages={initialImages}
              onUploadingChange={setUploaderUploading}
              onStateChange={({ uploading: inFlight }) => setUploaderInFlight(inFlight)}
              onChange={setImages}
              max={uploaderMax(fixedAttachmentIds.length, draftUploading)}
              accept="image/jpeg,image/png,image/webp,application/pdf"
              label="Tệp đính kèm"
              hint="Tối đa 5 tệp ảnh hoặc PDF, mỗi tệp tối đa 10 MB."
            />
            <div className="flex flex-wrap gap-2">
              <Button
                type="button"
                variant="secondary"
                loading={saving === 'draft'}
                disabled={uploading}
                onClick={() => void save('draft')}
              >
                {current?.status === 'SENT' ? 'Lưu thay đổi' : 'Lưu nháp'}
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
  const [searchParams] = useSearchParams();
  const referenceProductId = requestId ? null : searchParams.get('referenceProductId');
  const load = useCallback(
    async (signal: AbortSignal) => {
      const productRequest = referenceProductId
        ? getProduct(referenceProductId, signal).catch((error: unknown) => {
            if (error instanceof ApiError && error.status === 404) return undefined;
            throw error;
          })
        : undefined;
      const [categories, stages, products, request, initialProduct] = await Promise.all([
        listCategories(signal),
        listProcessStages(signal),
        listReferenceProducts(undefined, signal),
        requestId ? getQuoteRequest(requestId, signal) : null,
        productRequest,
      ]);
      return {
        categories: categories.items,
        stages: stages.items,
        products: products.items,
        request,
        initialProduct,
      };
    },
    [referenceProductId, requestId],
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
