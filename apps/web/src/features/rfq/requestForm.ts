import type { Schemas } from '../../shared/api/client';
import { vietnamToday } from '../../shared/lib/format';

export interface RequestFormState {
  title: string;
  categoryId: string;
  referenceProductId: string;
  stageIds: string[];
  quantity: string;
  description: string;
  budget: string;
  bidDeadline: string;
  deliveryDeadline: string;
}

export type RequestIntent = 'draft' | 'publish';
export type RequestPreview = Schemas['QuoteRequestSummary'] & { description: string };

export function buildRequestPreview(
  form: RequestFormState,
  current: QuoteRequest | null,
  category: { id: string; name: string } | undefined,
  now = Date.now(),
): RequestPreview {
  const quantity = Number(form.quantity);
  const isPublished = current?.status === 'SENT';
  return {
    id: current?.id ?? 'xem-truoc',
    title: form.title.trim(),
    description: form.description.trim(),
    category,
    quantity: form.quantity.trim() && Number.isFinite(quantity) ? quantity : 0,
    bidDeadline: form.bidDeadline,
    status: isPublished ? 'SENT' : 'DRAFT',
    bidCount: current?.bidCount ?? 0,
    isAcceptingBids: current?.status === 'SENT' ? current.isAcceptingBids : false,
    postedAt: current?.postedAt ?? new Date(now).toISOString(),
  };
}

export function validationSummary(intent: RequestIntent): string {
  const action = intent === 'publish' ? 'đăng yêu cầu' : 'lưu yêu cầu';
  return `Không thể ${action}. Vui lòng kiểm tra các trường được đánh dấu.`;
}

type QuoteRequest = Schemas['QuoteRequestDetail'];

interface SaveRequestDependencies {
  create(input: Schemas['QuoteRequestCreateInput']): Promise<QuoteRequest>;
  update(id: string, input: Schemas['QuoteRequestUpdateInput']): Promise<QuoteRequest>;
  publish(id: string): Promise<QuoteRequest>;
}

const dateDiff = (from: string, to: string) =>
  Math.round((Date.parse(`${to}T00:00:00Z`) - Date.parse(`${from}T00:00:00Z`)) / 86_400_000);

export function validateRequestForm(
  form: RequestFormState,
  intent: RequestIntent,
  today = vietnamToday(),
  postedAt?: string,
): Record<string, string> {
  const errors: Record<string, string> = {};
  const title = form.title.trim();
  const description = form.description.trim();
  const quantity = form.quantity ? Number(form.quantity) : undefined;
  const budget = form.budget ? Number(form.budget) : undefined;

  if (!title) errors.title = 'Nhập tiêu đề yêu cầu.';
  if (title.length > 150) errors.title = 'Tiêu đề tối đa 150 ký tự.';
  if (
    quantity !== undefined &&
    (!Number.isInteger(quantity) || quantity < 1 || quantity > 1_000_000)
  ) {
    errors.quantity = 'Nhập số lượng từ 1 đến 1.000.000 chiếc.';
  }
  if (description.length > 5_000) errors.description = 'Mô tả tối đa 5.000 ký tự.';
  if (
    budget !== undefined &&
    (!Number.isSafeInteger(budget) || budget < 1 || budget > 999_999_999_999)
  ) {
    errors.budget = 'Nhập ngân sách hợp lệ.';
  }

  if (intent === 'publish') {
    if (title.length < 10) errors.title = 'Tiêu đề cần ít nhất 10 ký tự để đăng.';
    if (!form.categoryId) errors.categoryId = 'Chọn một danh mục.';
    if (quantity === undefined) errors.quantity = 'Nhập số lượng cần làm.';
    if (description.length < 30) errors.description = 'Mô tả cần ít nhất 30 ký tự để đăng.';
    if (!form.bidDeadline) errors.bidDeadline = 'Chọn hạn nhận báo giá.';
    if (!form.deliveryDeadline) errors.deliveryDeadline = 'Chọn hạn giao hàng.';
    if (form.bidDeadline) {
      const firstPostedDay = postedAt ? vietnamToday(new Date(postedAt)) : today;
      if (
        dateDiff(today, form.bidDeadline) < 1 ||
        dateDiff(firstPostedDay, form.bidDeadline) > 30
      ) {
        errors.bidDeadline = postedAt
          ? 'Hạn nhận báo giá phải còn ở tương lai và trong 30 ngày từ ngày đăng ban đầu.'
          : 'Hạn nhận báo giá phải sau hôm nay từ 1 đến 30 ngày.';
      }
    }
    if (
      form.bidDeadline &&
      form.deliveryDeadline &&
      dateDiff(form.bidDeadline, form.deliveryDeadline) < 1
    ) {
      errors.deliveryDeadline = 'Hạn giao phải sau hạn nhận báo giá ít nhất 1 ngày.';
    }
  }
  return errors;
}

export function toCreateInput(
  form: RequestFormState,
  attachmentIds: string[],
): Schemas['QuoteRequestCreateInput'] {
  return {
    title: form.title.trim(),
    categoryId: form.categoryId || undefined,
    referenceProductId: form.referenceProductId || undefined,
    stageIds: form.stageIds,
    quantity: form.quantity ? Number(form.quantity) : undefined,
    description: form.description.trim() || undefined,
    attachmentIds,
    budget: form.budget ? Number(form.budget) : undefined,
    bidDeadline: form.bidDeadline || undefined,
    deliveryDeadline: form.deliveryDeadline || undefined,
  };
}

export function toUpdateInput(
  form: RequestFormState,
  attachmentIds: string[],
  version: number,
): Schemas['QuoteRequestUpdateInput'] {
  return {
    title: form.title.trim(),
    categoryId: form.categoryId || null,
    referenceProductId: form.referenceProductId || null,
    stageIds: form.stageIds,
    quantity: form.quantity ? Number(form.quantity) : null,
    description: form.description.trim() || null,
    attachmentIds,
    budget: form.budget ? Number(form.budget) : null,
    bidDeadline: form.bidDeadline || null,
    deliveryDeadline: form.deliveryDeadline || null,
    version,
  };
}

export async function saveQuoteRequest(
  current: QuoteRequest | null,
  form: RequestFormState,
  attachmentIds: string[],
  intent: RequestIntent,
  dependencies: SaveRequestDependencies,
  onSaved: (request: QuoteRequest) => void,
): Promise<QuoteRequest> {
  let saved = current
    ? await dependencies.update(current.id, toUpdateInput(form, attachmentIds, current.version!))
    : await dependencies.create(toCreateInput(form, attachmentIds));
  onSaved(saved);
  if (intent === 'publish' && saved.status === 'DRAFT') {
    saved = await dependencies.publish(saved.id);
    onSaved(saved);
  }
  return saved;
}

export function includeSelected<T extends { id: string }>(items: T[], selected?: T): T[] {
  return selected && !items.some(({ id }) => id === selected.id) ? [selected, ...items] : items;
}

export function previousPageAfterRemoval(page: number, itemCount: number): number | undefined {
  return page > 1 && itemCount === 0 ? page - 1 : undefined;
}

export function boardState(value: string | null): 'OPEN' | 'IN_PROGRESS' | 'CLOSED' | 'ALL' {
  return value === 'IN_PROGRESS' || value === 'CLOSED' || value === 'ALL' ? value : 'OPEN';
}
