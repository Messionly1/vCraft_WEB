import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type FormEvent,
} from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { useLoad } from '../../shared/api/useLoad';
import {
  formatCalendarDate,
  formatThousands,
  formatVnd,
  vietnamToday,
} from '../../shared/lib/format';
import { uploadMedia } from '../../shared/api/media';
import { dateHint, daysBetween, quickDates, vndInWords } from '../../shared/lib/inputAssist';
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
  QuickPicks,
  SkeletonText,
  Textarea,
  useConfirm,
} from '../../shared/ui';
import { getBid, getQuoteRequestForBid, resubmitBid, reviseBid, submitBid } from './api';
import { BidLetter } from './BidLetter';
import { stampSeal } from '../../shared/ui/stampSeal';
import {
  MAX_UNIT_PRICE_DIGITS,
  parseVndDigits,
  validateBidForm,
  vndCaretPosition,
} from './bidForm';

type MediaInput = Schemas['MediaInput'];

function isoDate(value?: string) {
  if (!value) return '';
  return value.slice(0, 10);
}

export default function BidEditorPage() {
  const askConfirm = useConfirm();
  const { requestId = '', bidId } = useParams();
  const editing = Boolean(bidId);
  const navigate = useNavigate();
  const load = useCallback(
    async (signal: AbortSignal) => {
      if (bidId) return { bid: await getBid(bidId, signal), request: undefined };
      return { bid: undefined, request: await getQuoteRequestForBid(requestId, signal) };
    },
    [bidId, requestId],
  );
  const { resource, reload } = useLoad(load);
  const [unitPrice, setUnitPrice] = useState('');
  const unitPriceInput = useRef<HTMLInputElement>(null);
  const priceDigitsBeforeCaret = useRef<number | null>(null);
  const [quantity, setQuantity] = useState('');
  const [completionDate, setCompletionDate] = useState('');
  const [note, setNote] = useState('');
  const [images, setImages] = useState<MediaInput[]>([]);
  const [initialImages, setInitialImages] = useState<Schemas['ImageRef'][]>([]);
  const [uploading, setUploading] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<unknown>();
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [withdrawError, setWithdrawError] = useState<unknown>();

  const readyData = resource.status === 'ready' ? resource.data : undefined;
  const detail = readyData?.request;
  const currentBid = readyData?.bid;
  const latest =
    currentBid?.versions.find((version) => version.isCurrent) ?? currentBid?.versions[0];
  useEffect(() => {
    if (latest) {
      setUnitPrice(String(latest.unitPrice));
      setQuantity(String(latest.quantity));
      setCompletionDate(isoDate(latest.completionDate));
      setNote(latest.note ?? '');
      setInitialImages(latest.sampleImages);
      setImages(latest.sampleImages.map(({ id, alt }) => ({ mediaId: id, alt })));
    }
  }, [latest]);

  useLayoutEffect(() => {
    const digitsBeforeCaret = priceDigitsBeforeCaret.current;
    const input = unitPriceInput.current;
    if (digitsBeforeCaret !== null && input && document.activeElement === input) {
      const position = vndCaretPosition(input.value, digitsBeforeCaret);
      input.setSelectionRange(position, position);
    }
    priceDigitsBeforeCaret.current = null;
  }, [unitPrice]);

  const total = useMemo(() => {
    const price = Number(unitPrice);
    const count = Number(quantity);
    return Number.isSafeInteger(price) && Number.isSafeInteger(count) ? price * count : 0;
  }, [unitPrice, quantity]);
  const deadline = detail?.deliveryDeadline ?? currentBid?.quoteRequest.deliveryDeadline;
  const late = Boolean(deadline && completionDate && completionDate > deadline);
  const canWithdraw = editing && currentBid?.status === 'SUBMITTED';
  const canSubmit = !editing && detail?.allowedActions.includes('SUBMIT_BID');
  const canResubmit = editing && currentBid?.status === 'WITHDRAWN';
  const canRevise = editing && currentBid?.status === 'SUBMITTED';

  function validateOnBlur(key: string) {
    const validation = validateBidForm(
      { unitPrice, quantity, completionDate, note },
      detail?.quantity ?? currentBid?.quoteRequest.quantity ?? 0,
    );
    setErrors((previous) => ({ ...previous, [key]: validation[key] ?? '' }));
  }

  function handleUnitPriceChange(value: string, selectionStart: number | null) {
    const digits = parseVndDigits(value);
    if (digits !== null) {
      priceDigitsBeforeCaret.current = value
        .slice(0, selectionStart ?? value.length)
        .replace(/\D/g, '').length;
      setUnitPrice(digits);
      setErrors((previous) => ({ ...previous, unitPrice: '' }));
    } else if (/^[\d.]*$/.test(value) && value.replace(/\D/g, '').length > MAX_UNIT_PRICE_DIGITS) {
      setErrors((previous) => ({
        ...previous,
        unitPrice: `Đơn giá tối đa ${MAX_UNIT_PRICE_DIGITS} chữ số.`,
      }));
    }
  }

  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(undefined);
    setErrors({});
    const body = {
      unitPrice: Number(unitPrice),
      quantity: Number(quantity),
      completionDate,
      ...(note.trim() ? { note: note.trim() } : {}),
      ...(images.length ? { sampleImages: images } : {}),
    };
    const clientErrors = validateBidForm(
      { unitPrice, quantity, completionDate, note },
      detail?.quantity ?? currentBid?.quoteRequest.quantity ?? 0,
    );
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }
    setBusy(true);
    try {
      if (canRevise && currentBid)
        await reviseBid(currentBid.id, { ...body, baseVersion: currentBid.currentVersion });
      else if (canResubmit && currentBid) await resubmitBid(currentBid.id, body);
      else if (canSubmit) await submitBid(requestId, body);
      else return;
      // The sealed-bid moment: a wax seal presses down while the list opens behind it.
      stampSeal(canRevise ? 'Phiên bản mới' : 'Niêm phong');
      navigate('/xuong/bao-gia');
    } catch (reason) {
      setError(reason);
      if (reason instanceof ApiError) setErrors(fieldErrors(reason));
    } finally {
      setBusy(false);
    }
  }

  async function withdraw() {
    if (
      !currentBid ||
      !(await askConfirm({
        message: 'Bạn có chắc muốn rút báo giá này?',
        confirmLabel: 'Rút báo giá',
        tone: 'danger',
      }))
    )
      return;
    setBusy(true);
    setWithdrawError(undefined);
    try {
      const { withdrawBid } = await import('./api');
      await withdrawBid(currentBid.id);
      navigate('/xuong/bao-gia');
    } catch (reason) {
      setWithdrawError(reason);
    } finally {
      setBusy(false);
    }
  }

  if (resource.status === 'loading')
    return (
      <section className="mx-auto max-w-page px-4 py-8">
        <SkeletonText lines={5} />
      </section>
    );
  if (resource.status === 'error')
    return (
      <section className="mx-auto grid max-w-page gap-4 px-4 py-8">
        <ErrorBanner error={resource.error} onRetry={reload} />
        <ButtonLink to="/xuong/bao-gia">Về báo giá của tôi</ButtonLink>
      </section>
    );
  const requestTitle = detail?.title ?? currentBid?.quoteRequest.title ?? 'Báo giá';
  const requestQuantity = detail?.quantity ?? currentBid?.quoteRequest.quantity ?? 0;
  const dateLimit = detail?.bidDeadline ?? currentBid?.quoteRequest.bidDeadline;
  const statusAllowsSave = canSubmit || canRevise || canResubmit;

  return (
    <section className="mx-auto grid w-full max-w-page min-w-0 gap-5 px-4 py-6 sm:px-6 sm:py-8">
      <PageHeader title={editing ? 'Sửa báo giá' : 'Gửi báo giá'} description={requestTitle} />
      <Card padded>
        <CardBody className="gap-2">
          <p>Yêu cầu: {formatThousands(requestQuantity)} chiếc</p>
          {dateLimit && (
            <p className="text-sm text-ink-muted">
              Hạn nhận báo giá: {formatCalendarDate(dateLimit)}
            </p>
          )}
          {latest && (
            <p className="text-sm text-ink-muted">
              Đang sửa phiên bản {currentBid?.currentVersion}
            </p>
          )}
        </CardBody>
      </Card>
      {error !== undefined && <ErrorBanner error={error} />}
      {withdrawError !== undefined && <ErrorBanner error={withdrawError} />}
      {!statusAllowsSave && !canWithdraw && (
        <Card padded>
          <CardBody>
            <p>Báo giá hoặc yêu cầu hiện không cho phép thay đổi.</p>
            <ButtonLink to="/xuong/bao-gia" variant="secondary">
              Về báo giá của tôi
            </ButtonLink>
          </CardBody>
        </Card>
      )}
      {statusAllowsSave && (
        <div className="grid min-w-0 gap-6 lg:grid-cols-[minmax(0,1fr)_22rem] lg:items-start">
          <form className="grid min-w-0 gap-4" onSubmit={(event) => void save(event)}>
            <div className="grid gap-4 sm:grid-cols-2">
              <FormField
                label="Đơn giá mỗi chiếc (đồng)"
                required
                error={errors.unitPrice}
                hint={unitPriceHint(Number(unitPrice) || 0, detail?.budget, requestQuantity)}
              >
                <Input
                  ref={unitPriceInput}
                  inputMode="numeric"
                  value={unitPrice ? formatThousands(Number(unitPrice)) : ''}
                  onChange={(event) =>
                    handleUnitPriceChange(event.target.value, event.target.selectionStart)
                  }
                  onBlur={() => validateOnBlur('unitPrice')}
                />
              </FormField>
              <FormField
                label="Số lượng nhận"
                required
                error={errors.quantity}
                hint={`Tối đa ${formatThousands(requestQuantity)} chiếc`}
              >
                <Input
                  inputMode="numeric"
                  type="number"
                  min={1}
                  max={requestQuantity}
                  value={quantity}
                  onChange={(event) => setQuantity(event.target.value)}
                  onBlur={() => validateOnBlur('quantity')}
                />
                {requestQuantity > 1 && (
                  <QuickPicks
                    className="mt-2"
                    label="Chọn nhanh số lượng nhận"
                    value={quantity}
                    onPick={setQuantity}
                    picks={quantityPicks(requestQuantity)}
                  />
                )}
              </FormField>
              <FormField label="Ngày hoàn thành" required error={errors.completionDate}>
                <Input
                  type="date"
                  min={vietnamToday()}
                  value={completionDate}
                  onChange={(event) => setCompletionDate(event.target.value)}
                  onBlur={() => validateOnBlur('completionDate')}
                />
                {deadline && (
                  <QuickPicks
                    className="mt-2"
                    label="Chọn nhanh ngày hoàn thành theo hạn giao của người mua"
                    value={completionDate}
                    onPick={setCompletionDate}
                    picks={quickDates(
                      isoDate(deadline),
                      [
                        ['Sớm 2 tuần', -14],
                        ['Sớm 1 tuần', -7],
                        ['Đúng hạn giao', 0],
                      ],
                      vietnamToday(),
                    )}
                  />
                )}
                {completionDate && (
                  <p className="mt-1 text-xs text-ink-muted">
                    {dateHint(vietnamToday(), completionDate)}
                    {deadline && !late && daysBetween(completionDate, isoDate(deadline)) > 0
                      ? ` · trước hạn giao ${daysBetween(completionDate, isoDate(deadline))} ngày`
                      : ''}
                  </p>
                )}
              </FormField>
              <div className="rounded-control bg-brand-50 p-3">
                <p className="text-sm text-ink-muted">Thành tiền tự tính</p>
                <p className="font-display text-xl font-semibold">{formatVnd(total)}</p>
                {total > 0 && <p className="text-xs text-ink-muted">{vndInWords(total)}</p>}
              </div>
            </div>
            {late && (
              <p role="status" className="rounded-control bg-warning-soft p-3 text-sm text-warning">
                Ngày hoàn thành sau hạn giao yêu cầu. Bạn vẫn có thể gửi báo giá này.
              </p>
            )}
            <FormField label="Ghi chú" error={errors.note} hint="Tối đa 1.000 ký tự">
              <Textarea
                maxLength={1000}
                value={note}
                onChange={(event) => setNote(event.target.value)}
                onBlur={() => validateOnBlur('note')}
              />
            </FormField>
            <ImageUploader
              context="BID_SAMPLE"
              value={images}
              initialImages={initialImages}
              max={5}
              fallbackAlt={`Ảnh mẫu báo giá ${requestTitle}`}
              upload={uploadMedia}
              onChange={setImages}
              onUploadingChange={setUploading}
            />
            <div className="flex flex-wrap gap-2">
              <Button type="submit" disabled={busy || uploading}>
                {busy
                  ? 'Đang lưu…'
                  : canResubmit
                    ? 'Gửi lại báo giá'
                    : canRevise
                      ? 'Lưu phiên bản mới'
                      : 'Gửi báo giá'}
              </Button>
              {canWithdraw && (
                <Button
                  type="button"
                  variant="danger"
                  disabled={busy}
                  onClick={() => void withdraw()}
                >
                  Rút báo giá
                </Button>
              )}
              <ButtonLink
                variant="secondary"
                to={editing ? `/xuong/bao-gia/${bidId}` : '/san-yeu-cau'}
              >
                Hủy
              </ButtonLink>
            </div>
          </form>
          <div className="lg:sticky lg:top-24">
            <BidLetter
              requestTitle={requestTitle}
              requestQuantity={requestQuantity}
              budget={detail?.budget}
              unitPrice={Number(unitPrice) || 0}
              quantity={Number(quantity) || 0}
              completionDate={completionDate}
              deadline={deadline}
              version={canRevise && currentBid ? currentBid.currentVersion + 1 : undefined}
            />
          </div>
        </div>
      )}
    </section>
  );
}

/** "45 nghìn đồng/chiếc", plus the buyer's budget per piece when the request has one. */
function unitPriceHint(
  price: number,
  budget: number | undefined,
  quantity: number,
): string | undefined {
  const parts: string[] = [];
  if (price > 0) parts.push(`${vndInWords(price)}/chiếc`);
  if (budget && quantity)
    parts.push(`ngân sách người mua ≈ ${formatVnd(Math.round(budget / quantity))}/chiếc`);
  return parts.length ? parts.join(' · ') : undefined;
}

function quantityPicks(requested: number) {
  const picks = [
    { label: `Nhận hết ${formatThousands(requested)}`, value: String(requested) },
    { label: 'Một nửa', value: String(Math.ceil(requested / 2)) },
    { label: 'Một phần tư', value: String(Math.ceil(requested / 4)) },
  ];
  return picks.filter(
    (pick, index) => picks.findIndex(({ value }) => value === pick.value) === index,
  );
}
