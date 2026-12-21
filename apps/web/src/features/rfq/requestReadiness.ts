// "Còn thiếu gì để đăng" on the request editor (SCR-33): the publish rules of
// validateRequestForm, read as a checklist, plus the optional details that help workshops
// quote closer. Pure, so the sidebar and its tests share one source.
import { validateRequestForm, type RequestFormState } from './requestForm';

export interface ReadinessItem {
  key: keyof RequestFormState;
  label: string;
  /** The section of the form that holds the field (1–4), for the jump link. */
  section: number;
  done: boolean;
  /** What is still wrong, when not done. */
  problem?: string;
}

const REQUIRED: { key: keyof RequestFormState; label: string; section: number }[] = [
  { key: 'title', label: 'Tiêu đề', section: 1 },
  { key: 'categoryId', label: 'Danh mục', section: 1 },
  { key: 'quantity', label: 'Số lượng', section: 2 },
  { key: 'description', label: 'Mô tả yêu cầu', section: 3 },
  { key: 'bidDeadline', label: 'Hạn nhận báo giá', section: 4 },
  { key: 'deliveryDeadline', label: 'Hạn giao hàng', section: 4 },
];

export function publishReadiness(
  form: RequestFormState,
  today?: string,
  postedAt?: string,
): ReadinessItem[] {
  const errors = validateRequestForm(form, 'publish', today, postedAt);
  return REQUIRED.map((item) => ({
    ...item,
    done: !errors[item.key],
    problem: errors[item.key],
  }));
}

/** Optional details that make bids closer; shown as hints, never block publishing. */
export function helpfulExtras(
  form: RequestFormState,
  attachmentCount: number,
): { label: string; done: boolean }[] {
  return [
    { label: 'Công đoạn cần gia công', done: form.stageIds.length > 0 },
    { label: 'Ngân sách dự kiến', done: Boolean(form.budget) },
    {
      label: 'Sản phẩm mẫu hoặc tệp đính kèm',
      done: Boolean(form.referenceProductId) || attachmentCount > 0,
    },
  ];
}
