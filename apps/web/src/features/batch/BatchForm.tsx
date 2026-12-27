import { useState, type FormEvent } from 'react';
import { ApiError, type Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import {
  Button,
  ErrorBanner,
  FormField,
  Input,
  Select,
  Textarea,
  useConfirm,
} from '../../shared/ui';

type Details = Pick<Schemas['BatchInput'], 'quantity' | 'startDate' | 'note'>;
type ProductOption = Pick<Schemas['MyProductListItem'], 'id' | 'name'>;

export function todayInVietnam(): string {
  return new Date(Date.now() + 7 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

export function BatchForm({
  initial,
  products,
  selectedProduct,
  onSave,
  onCancel,
  onReload,
}: {
  initial?: Details;
  products?: ProductOption[];
  selectedProduct?: string;
  onSave(data: Details, productId: string): Promise<void>;
  onCancel(): void;
  onReload?(): void;
}) {
  const askConfirm = useConfirm();
  const [productId, setProductId] = useState(() =>
    products?.some(({ id }) => id === selectedProduct) ? (selectedProduct ?? '') : '',
  );
  const [quantity, setQuantity] = useState(initial ? String(initial.quantity) : '');
  const [startDate, setStartDate] = useState(initial?.startDate ?? todayInVietnam);
  const [note, setNote] = useState(initial?.note ?? '');
  const [fields, setFields] = useState<Record<string, string>>({});
  const [error, setError] = useState<unknown>();
  const [saving, setSaving] = useState(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (saving) return;
    setError(undefined);
    const count = Number(quantity);
    const errors: Record<string, string> = {};
    if (products && !products.some(({ id }) => id === productId))
      errors.productId = 'Chọn một sản phẩm.';
    if (!Number.isInteger(count) || count < 1 || count > 1_000_000)
      errors.quantity = 'Nhập số lượng từ 1 đến 1.000.000 chiếc.';
    if (!startDate || startDate > todayInVietnam())
      errors.startDate = 'Chọn ngày bắt đầu không ở tương lai.';
    setFields(errors);
    if (Object.keys(errors).length) return;
    setSaving(true);
    try {
      await onSave({ quantity: count, startDate, note: note.trim() || undefined }, productId);
    } catch (caught) {
      setFields(fieldErrors(caught));
      setError(caught);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form onSubmit={(event) => void submit(event)} noValidate>
      <fieldset disabled={saving} className="grid min-w-0 gap-4">
        {error != null && <ErrorBanner error={error} />}
        {onReload && error instanceof ApiError && error.code === 'ERR-SYS-04' && (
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
                  onReload();
              }}
            >
              Tải dữ liệu mới nhất
            </Button>
          </div>
        )}
        {products && (
          <FormField label="Sản phẩm" required error={fields.productId}>
            <Select value={productId} onChange={(event) => setProductId(event.target.value)}>
              <option value="">Chọn sản phẩm</option>
              {products.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.name}
                </option>
              ))}
            </Select>
          </FormField>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          <FormField label="Số lượng (chiếc)" required error={fields.quantity}>
            <Input
              type="number"
              min={1}
              max={1_000_000}
              step={1}
              inputMode="numeric"
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
          </FormField>
          <FormField label="Ngày bắt đầu" required error={fields.startDate}>
            <Input
              type="date"
              max={todayInVietnam()}
              value={startDate}
              onChange={(event) => setStartDate(event.target.value)}
            />
          </FormField>
        </div>
        <FormField label="Ghi chú lô" hint="Hiển thị trên trang QR." error={fields.note}>
          <Textarea
            value={note}
            maxLength={500}
            rows={3}
            onChange={(event) => setNote(event.target.value)}
          />
        </FormField>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" loading={saving}>
            {initial ? 'Lưu thay đổi' : 'Tạo lô'}
          </Button>
          <Button variant="secondary" onClick={onCancel}>
            Hủy
          </Button>
        </div>
      </fieldset>
    </form>
  );
}
