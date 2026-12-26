import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { bookSummary, sampleBook } from '../../shared/lib/sampleBook';
import { parseQuantityParam } from '../../shared/lib/quoteQuantity';
import { useLoad } from '../../shared/api/useLoad';
import { useAuth } from '../../shared/auth/AuthProvider';
import { formatThousands, formatVnd, vietnamToday } from '../../shared/lib/format';
import {
  addDays,
  clearFormDraft,
  dateHint,
  quickDates,
  readFormDraft,
  vndInWords,
  writeFormDraft,
} from '../../shared/lib/inputAssist';
import {
  Button,
  ButtonLink,
  Card,
  ErrorBanner,
  FormField,
  ImageUploader,
  Input,
  PageHeader,
  QuickPicks,
  Select,
  SkeletonText,
  Textarea,
  cn,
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
  buildRequestPreview,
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
import { Notice } from './board/NoticeBoard';
import { helpfulExtras, publishReadiness } from './requestReadiness';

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

// One draft per account: on a shared demo machine buyer 2 must not be offered buyer 1's draft.
const draftKeyFor = (userId: string | undefined) => `rfq-new:${userId ?? 'guest'}`;
const DRAFT_TTL_MS = 7 * 24 * 60 * 60 * 1000;

function hasContent(form: RequestFormState): boolean {
  return Boolean(form.title.trim() || form.description.trim());
}

/** Title ideas once a category is picked: the buyer edits one instead of starting from blank. */
function titleSuggestions(categoryName: string | undefined, quantity: number): string[] {
  if (!categoryName) return [];
  const what = `${quantity ? `${formatThousands(quantity)} ` : ''}${categoryName.toLowerCase()}`;
  return [
    `Đặt ${what} in logo làm quà tặng`,
    `Đặt ${what} cho sự kiện, hội nghị`,
    `Đặt ${what} trang trí cửa hàng`,
    `Đặt ${what} làm quà lưu niệm du lịch`,
  ];
}

function descriptionHint(length: number): string {
  if (length === 0) return 'Khi đăng: 30–5.000 ký tự';
  if (length < 30) return `${length}/5.000 ký tự · cần thêm ${30 - length} ký tự để đăng`;
  return `${formatThousands(length)}/5.000 ký tự`;
}

function budgetHint(budget: number, quantity: number): string {
  if (!budget) return 'Không bắt buộc';
  const perUnit = quantity ? ` · ≈ ${formatVnd(Math.round(budget / quantity))}/chiếc` : '';
  return `${vndInWords(budget)}${perUnit}`;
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
  const draftKey = draftKeyFor(useAuth().user?.id);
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
  // A new request is saved on this device while typing; coming back offers to restore it.
  const [restorable, setRestorable] = useState(() => {
    if (request) return null;
    const saved = readFormDraft<RequestFormState>(draftKey);
    return saved && Date.now() - saved.savedAt < DRAFT_TTL_MS && hasContent(saved.values)
      ? saved
      : null;
  });
  // Saves only what the buyer typed (not the prefilled form), so an untouched page never overwrites
  // the draft on offer; typing while the restore banner is up is saved too, newest wins.
  const startForm = useRef(form);
  useEffect(() => {
    if (request || form === startForm.current || !hasContent(form)) return;
    const timer = window.setTimeout(() => writeFormDraft(draftKey, form), 600);
    return () => window.clearTimeout(timer);
  }, [form, request, draftKey]);
  const today = vietnamToday();
  const category = categories.find(({ id }) => id === form.categoryId);
  const quantityNumber = Number(form.quantity) || 0;
  const titleIdeas = titleSuggestions(category?.name, quantityNumber);
  const referencePrice =
    (initialProduct?.id === form.referenceProductId ? initialProduct?.referencePrice : undefined) ??
    products.find(({ id }) => id === form.referenceProductId)?.referencePrice;
  const suggestedBudget = referencePrice && quantityNumber ? referencePrice * quantityNumber : 0;
  const bidMax = addDays(
    current?.status === 'SENT' && current.postedAt
      ? vietnamToday(new Date(current.postedAt))
      : today,
    30,
  );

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
      if (!request) clearFormDraft(draftKey);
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
  const postedAt = current?.status === 'SENT' ? current.postedAt : undefined;
  const readiness = publishReadiness(form, today, postedAt);
  const missing = readiness.filter((item) => !item.done);
  const extras = helpfulExtras(form, images.length + fixedAttachmentIds.length);
  const previewNow = Date.now();
  const preview = buildRequestPreview(
    form,
    current,
    category ? { id: category.id, name: category.name } : undefined,
    previewNow,
  );
  return (
    // Phiếu đặt làm (SCR-33): bốn mục đánh số bên trái; bên phải là tờ cáo thị xem trước, việc
    // còn thiếu để đăng và nút lưu / đăng, dính theo khi cuộn trên màn hình rộng.
    <div className="grid min-w-0 items-start gap-6 lg:grid-cols-[minmax(0,1fr)_24rem]">
      <form noValidate className="grid min-w-0 gap-5">
        <fieldset
          disabled={Boolean(saving)}
          className="grid min-w-0 grid-cols-[minmax(0,1fr)] gap-5"
        >
          {error != null && <ErrorBanner error={error} />}
          {restorable && (
            <div
              className="flex flex-wrap items-center justify-between gap-3 rounded-control border border-accent/40 bg-paper-light p-3 text-sm"
              role="status"
            >
              <p>
                Bạn có một yêu cầu đang soạn dở trên máy này
                {restorable.values.title ? (
                  <>
                    {' '}
                    (<strong>{restorable.values.title}</strong>)
                  </>
                ) : null}
                .
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  onClick={() => {
                    setForm({ ...form, ...restorable.values });
                    setRestorable(null);
                  }}
                >
                  Khôi phục
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    clearFormDraft(draftKey);
                    setRestorable(null);
                  }}
                >
                  Bỏ bản cũ
                </Button>
              </div>
            </div>
          )}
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

          <RequestSection
            index={1}
            title="Món hàng"
            lead="Gọi tên món quạt và chọn danh mục để đúng xưởng được báo."
          >
            <FormField label="Tiêu đề" required error={fields.title} hint="Khi đăng: 10–150 ký tự">
              <Input
                value={form.title}
                maxLength={150}
                list={titleIdeas.length ? 'vc-rfq-title-ideas' : undefined}
                onChange={(event) => update('title', event.target.value)}
                onBlur={() => validateOnBlur('title')}
              />
              {titleIdeas.length > 0 && (
                <datalist id="vc-rfq-title-ideas">
                  {titleIdeas.map((idea) => (
                    <option key={idea} value={idea} />
                  ))}
                </datalist>
              )}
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
          </RequestSection>
          <RequestSection
            index={2}
            title="Số lượng và ngân sách"
            lead="Ngân sách không bắt buộc. Chỉ các hộ đã duyệt và quản trị thấy ngân sách; khách và Buyer khác không thấy."
          >
            <FormField
              label="Số lượng (chiếc)"
              required={requiresPublishedFields}
              error={fields.quantity}
              hint="Gõ số, dấu chấm hàng nghìn tự thêm"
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
              <QuickPicks
                className="mt-2"
                label="Chọn nhanh số lượng"
                value={form.quantity}
                onPick={(value) => update('quantity', value)}
                picks={[500, 1000, 2000, 5000, 10000].map((n) => ({
                  label: formatThousands(n),
                  value: String(n),
                }))}
              />
            </FormField>
            <FormField
              label="Ngân sách dự kiến (đ)"
              error={fields.budget}
              hint={budgetHint(Number(form.budget) || 0, quantityNumber)}
            >
              <Input
                inputMode="numeric"
                value={form.budget ? formatThousands(Number(form.budget)) : ''}
                onChange={(event) => {
                  if (/^[\d.]*$/.test(event.target.value))
                    update('budget', event.target.value.replace(/\./g, '').slice(0, 12));
                }}
                onBlur={() => validateOnBlur('budget')}
              />
              {suggestedBudget > 0 && String(suggestedBudget) !== form.budget && (
                <p className="mt-2 flex flex-wrap items-center gap-2 text-xs text-ink-muted">
                  Theo giá tham khảo của sản phẩm mẫu: {formatVnd(referencePrice ?? 0)} ×{' '}
                  {formatThousands(quantityNumber)} ≈ {vndInWords(suggestedBudget)}.
                  <button
                    type="button"
                    className="inline-flex min-h-touch items-center font-semibold text-brand underline sm:min-h-0"
                    onClick={() => update('budget', String(suggestedBudget))}
                  >
                    Dùng mức này
                  </button>
                </p>
              )}
            </FormField>
          </RequestSection>
          <RequestSection
            index={3}
            title="Yêu cầu chế tác"
            lead="Càng rõ chất liệu, kích thước, họa tiết và công đoạn, báo giá càng sát."
          >
            <FormField
              label="Mô tả yêu cầu"
              required={requiresPublishedFields}
              error={fields.description}
              hint={descriptionHint(form.description.trim().length)}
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
          </RequestSection>
          <RequestSection
            index={4}
            title="Thời hạn"
            lead="Hạn nhận báo giá trong 30 ngày; hạn giao sau hạn nhận báo giá ít nhất 1 ngày."
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Hạn nhận báo giá"
                required={requiresPublishedFields}
                error={fields.bidDeadline}
              >
                <Input
                  type="date"
                  min={addDays(today, 1)}
                  max={bidMax}
                  value={form.bidDeadline}
                  onChange={(event) => update('bidDeadline', event.target.value)}
                  onBlur={() => validateOnBlur('bidDeadline')}
                />
                <QuickPicks
                  className="mt-2"
                  label="Chọn nhanh hạn nhận báo giá"
                  value={form.bidDeadline}
                  onPick={(value) => update('bidDeadline', value)}
                  picks={quickDates(
                    today,
                    [
                      ['3 ngày', 3],
                      ['1 tuần', 7],
                      ['2 tuần', 14],
                      ['30 ngày', 30],
                    ],
                    addDays(today, 1),
                    bidMax,
                  )}
                />
                {form.bidDeadline && (
                  <p className="mt-1 text-xs text-ink-muted">{dateHint(today, form.bidDeadline)}</p>
                )}
              </FormField>
              <FormField
                label="Hạn giao hàng"
                required={requiresPublishedFields}
                error={fields.deliveryDeadline}
              >
                <Input
                  type="date"
                  min={form.bidDeadline ? addDays(form.bidDeadline, 1) : addDays(today, 2)}
                  value={form.deliveryDeadline}
                  onChange={(event) => update('deliveryDeadline', event.target.value)}
                  onBlur={() => validateOnBlur('deliveryDeadline')}
                />
                {form.bidDeadline && (
                  <QuickPicks
                    className="mt-2"
                    label="Chọn nhanh hạn giao hàng, tính từ hạn nhận báo giá"
                    value={form.deliveryDeadline}
                    onPick={(value) => update('deliveryDeadline', value)}
                    picks={quickDates(form.bidDeadline, [
                      ['+2 tuần', 14],
                      ['+1 tháng', 30],
                      ['+2 tháng', 60],
                    ])}
                  />
                )}
                {form.deliveryDeadline && (
                  <p className="mt-1 text-xs text-ink-muted">
                    {dateHint(today, form.deliveryDeadline)}
                  </p>
                )}
              </FormField>
            </div>
          </RequestSection>
        </fieldset>
      </form>
      <aside
        aria-label="Xem trước và đăng"
        className="grid min-w-0 gap-4 lg:sticky lg:top-20 lg:max-h-[calc(100dvh-6rem)] lg:overflow-y-auto lg:overscroll-contain lg:-mx-3 lg:px-3 lg:pb-2"
      >
        <section aria-labelledby="vc-rfq-preview-title" className="grid gap-2">
          <h2
            id="vc-rfq-preview-title"
            className="text-xs font-semibold uppercase tracking-[0.17em] text-brand-dark"
          >
            Tờ cáo thị xem trước
          </h2>
          <div className="vc-board">
            <div className="vc-board-roof" aria-hidden="true">
              <span className="vc-board-plaque">Cáo thị · Đặt làm sỉ</span>
            </div>
            <div className="vc-board-wood">
              <Notice item={preview} now={previewNow} preview />
            </div>
          </div>
          <section aria-label="Mô tả riêng của yêu cầu" className="grid gap-1">
            <h3 className="text-xs font-semibold text-ink-muted">
              Mô tả yêu cầu · chỉ người đã đăng nhập thấy
            </h3>
            <p className="whitespace-pre-wrap break-words text-sm text-ink">
              {preview.description || 'Chưa nhập mô tả'}
            </p>
          </section>
          <p className="text-xs text-ink-muted" role="status" aria-live="polite">
            {saving === 'publish'
              ? 'Đang gửi yêu cầu lên sàn…'
              : current?.status === 'SENT'
                ? 'Yêu cầu đã được đăng lên sàn.'
                : 'Bản nháp · chưa đăng lên sàn.'}
          </p>
          <p className="text-xs text-ink-muted">
            Ai cũng thấy tờ này trên Sàn yêu cầu. Khách chưa đăng nhập chỉ thấy bản rút gọn; mô tả,
            công đoạn và hạn giao chỉ hiển thị sau khi đăng nhập. Ngân sách và tệp đính kèm chỉ hiện
            cho các hộ đã duyệt (SRS §6.2).
          </p>
        </section>
        <Card padded className="grid gap-3">
          <h2 className="font-display text-lg font-semibold">
            {missing.length === 0 ? 'Sẵn sàng đăng lên sàn' : `Còn ${missing.length} mục để đăng`}
          </h2>
          {/* Nút đặt ngay dưới dòng trạng thái, để cột dính theo màn hình vẫn thấy nút khi cuộn. */}
          <div className="grid gap-2">
            {canPublish && (
              <Button
                type="button"
                loading={saving === 'publish'}
                disabled={uploading || Boolean(saving)}
                onClick={() => void save('publish')}
              >
                Đăng lên sàn
              </Button>
            )}
            <div className="grid grid-cols-2 gap-2">
              <Button
                type="button"
                variant="secondary"
                loading={saving === 'draft'}
                disabled={uploading || Boolean(saving)}
                onClick={() => void save('draft')}
              >
                {current?.status === 'SENT' ? 'Lưu thay đổi' : 'Lưu nháp'}
              </Button>
              <ButtonLink to={path} variant="ghost" className="justify-center">
                Hủy
              </ButtonLink>
            </div>
          </div>
          <ul className="grid gap-1.5 text-sm">
            {readiness.map((item) => (
              <li key={item.key} className="flex items-start gap-2">
                <span
                  aria-hidden="true"
                  className={cn(
                    'mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold',
                    item.done
                      ? 'bg-success/15 text-success'
                      : 'border border-ink-faint text-transparent',
                  )}
                >
                  ✓
                </span>
                <span className="min-w-0">
                  <a
                    href={`#vc-rfq-section-${item.section}`}
                    className={cn(
                      'hover:underline',
                      item.done ? 'text-ink-muted' : 'font-medium text-ink',
                    )}
                  >
                    {item.label}
                  </a>
                  <span className="sr-only">{item.done ? ': đã xong' : ': chưa xong'}</span>
                  {!item.done && item.problem && (
                    <span className="block text-xs text-ink-muted">{item.problem}</span>
                  )}
                </span>
              </li>
            ))}
          </ul>
          <div className="border-t border-paper-edge pt-3">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-ink-muted">
              Giúp báo giá sát hơn
            </p>
            <ul className="mt-1.5 grid gap-1 text-sm">
              {extras.map((extra) => (
                <li
                  key={extra.label}
                  className={cn(
                    'flex items-center gap-2',
                    extra.done ? 'text-ink-muted' : 'text-ink',
                  )}
                >
                  <span aria-hidden="true">{extra.done ? '✓' : '＋'}</span>
                  {extra.label}
                  <span className="sr-only">{extra.done ? ': đã có' : ': chưa có'}</span>
                </li>
              ))}
            </ul>
          </div>
        </Card>
      </aside>
    </div>
  );
}

function RequestSection({
  index,
  title,
  lead,
  children,
}: {
  index: number;
  title: string;
  lead: string;
  children: ReactNode;
}) {
  return (
    <Card
      as="section"
      padded
      aria-labelledby={`vc-rfq-section-${index}-title`}
      className="grid min-w-0 scroll-mt-24 gap-4"
      id={`vc-rfq-section-${index}`}
    >
      <header className="flex items-start gap-3">
        <span
          aria-hidden="true"
          className="grid size-9 shrink-0 -rotate-3 place-items-center rounded-[5px] border-2 border-accent font-display text-base font-bold text-accent"
        >
          {index}
        </span>
        <div className="min-w-0">
          <h2
            id={`vc-rfq-section-${index}-title`}
            className="font-display text-xl font-semibold leading-tight"
          >
            {title}
          </h2>
          <p className="mt-0.5 text-sm text-ink-muted">{lead}</p>
        </div>
      </header>
      {children}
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
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-4 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader
        title={requestId ? 'Sửa yêu cầu' : 'Tạo yêu cầu'}
        breadcrumbs={[
          {
            label: (
              <span className="inline-flex items-center gap-1.5">
                <svg
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 transition-transform duration-150 ease-out group-hover:-translate-x-0.5"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="1.8"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M19 12H5" />
                  <path d="m12 19-7-7 7-7" />
                </svg>
                <span className="group-hover:underline">Yêu cầu của tôi</span>
              </span>
            ),
            to: path,
            underlineOnHover: false,
            className:
              'group gap-1 text-sm font-medium text-ink-muted transition-colors focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-brand-dark',
          },
        ]}
      />
      {resource.status === 'loading' && <SkeletonText lines={8} />}
      {resource.status === 'error' && <ErrorBanner error={resource.error} onRetry={reload} />}
      {resource.status === 'ready' && <RequestForm {...resource.data} />}
    </section>
  );
}
