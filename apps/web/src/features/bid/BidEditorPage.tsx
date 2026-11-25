import { useCallback, useEffect, useMemo, useState, type FormEvent } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { ApiError, type Schemas } from '../../shared/api/client';
import { fieldErrors } from '../../shared/api/formErrors';
import { useLoad } from '../../shared/api/useLoad';
import { formatCalendarDate, formatThousands, formatVnd } from '../../shared/lib/format';
import { uploadMedia } from '../../shared/api/media';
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
  SkeletonText,
  Textarea,
  useConfirm,
} from '../../shared/ui';
import { getBid, getQuoteRequestForBid, resubmitBid, reviseBid, submitBid } from './api';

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
  const latest = currentBid?.versions.find((version) => version.isCurrent) ?? currentBid?.versions[0];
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
    const clientErrors: Record<string, string> = {};
    if (!Number.isSafeInteger(body.unitPrice) || body.unitPrice < 1 || body.unitPrice > 1_000_000_000)
      clientErrors.unitPrice = 'Đơn giá từ 1 đến 1.000.000.000 đồng.';
    if (!Number.isSafeInteger(body.quantity) || body.quantity < 1 || body.quantity > (detail?.quantity ?? currentBid?.quoteRequest.quantity ?? 0))
      clientErrors.quantity = 'Số lượng phải từ 1 đến số lượng yêu cầu.';
    if (!/^\d{4}-\d{2}-\d{2}$/.test(body.completionDate))
      clientErrors.completionDate = 'Chọn ngày hoàn thành hợp lệ.';
    if (body.note && body.note.length > 1000) clientErrors.note = 'Ghi chú tối đa 1.000 ký tự.';
    if (Object.keys(clientErrors).length) {
      setErrors(clientErrors);
      return;
    }
    setBusy(true);
    try {
      if (canRevise && currentBid) await reviseBid(currentBid.id, { ...body, baseVersion: currentBid.currentVersion });
      else if (canResubmit && currentBid) await resubmitBid(currentBid.id, body);
      else if (canSubmit) await submitBid(requestId, body);
      else return;
      navigate('/xuong/bao-gia');
    } catch (reason) {
      setError(reason);
      if (reason instanceof ApiError) setErrors(fieldErrors(reason));
    } finally {
      setBusy(false);
    }
  }

  async function withdraw() {
    if (!currentBid || !await askConfirm({ message: 'Bạn có chắc muốn rút báo giá này?', confirmLabel: 'Rút báo giá', tone: 'danger' })) return;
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

  if (resource.status === 'loading') return <section className="mx-auto max-w-page px-4 py-8"><SkeletonText lines={5} /></section>;
  if (resource.status === 'error') return <section className="mx-auto grid max-w-page gap-4 px-4 py-8"><ErrorBanner error={resource.error} onRetry={reload} /><ButtonLink to="/xuong/bao-gia">Về báo giá của tôi</ButtonLink></section>;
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
          {dateLimit && <p className="text-sm text-ink-muted">Hạn nhận báo giá: {formatCalendarDate(dateLimit)}</p>}
          {latest && <p className="text-sm text-ink-muted">Đang sửa phiên bản {currentBid?.currentVersion}</p>}
        </CardBody>
      </Card>
      {error !== undefined && <ErrorBanner error={error} />}
      {withdrawError !== undefined && <ErrorBanner error={withdrawError} />}
      {!statusAllowsSave && !canWithdraw && (
        <Card padded><CardBody><p>Báo giá hoặc yêu cầu hiện không cho phép thay đổi.</p><ButtonLink to="/xuong/bao-gia" variant="secondary">Về báo giá của tôi</ButtonLink></CardBody></Card>
      )}
      {statusAllowsSave && (
        <form className="grid min-w-0 gap-4" onSubmit={(event) => void save(event)}>
          <div className="grid gap-4 sm:grid-cols-2">
            <FormField label="Đơn giá mỗi chiếc (đồng)" required error={errors.unitPrice}>
              <Input inputMode="numeric" type="number" min={1} max={1_000_000_000} value={unitPrice} onChange={(event) => setUnitPrice(event.target.value)} />
            </FormField>
            <FormField label="Số lượng nhận" required error={errors.quantity} hint={`Tối đa ${formatThousands(requestQuantity)} chiếc`}>
              <Input inputMode="numeric" type="number" min={1} max={requestQuantity} value={quantity} onChange={(event) => setQuantity(event.target.value)} />
            </FormField>
            <FormField label="Ngày hoàn thành" required error={errors.completionDate}>
              <Input type="date" min={new Date().toISOString().slice(0, 10)} value={completionDate} onChange={(event) => setCompletionDate(event.target.value)} />
            </FormField>
            <div className="rounded-control bg-brand-50 p-3">
              <p className="text-sm text-ink-muted">Thành tiền tự tính</p>
              <p className="font-display text-xl font-semibold">{formatVnd(total)}</p>
            </div>
          </div>
          {late && <p role="status" className="rounded-control bg-warning-soft p-3 text-sm text-warning">Ngày hoàn thành sau hạn giao yêu cầu. Bạn vẫn có thể gửi báo giá này.</p>}
          <FormField label="Ghi chú" error={errors.note} hint="Tối đa 1.000 ký tự">
            <Textarea maxLength={1000} value={note} onChange={(event) => setNote(event.target.value)} />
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
            <Button type="submit" disabled={busy || uploading}>{busy ? 'Đang lưu…' : canResubmit ? 'Gửi lại báo giá' : canRevise ? 'Lưu phiên bản mới' : 'Gửi báo giá'}</Button>
            {canWithdraw && <Button type="button" variant="danger" disabled={busy} onClick={() => void withdraw()}>Rút báo giá</Button>}
            <ButtonLink variant="secondary" to={editing ? `/xuong/bao-gia/${bidId}` : '/san-yeu-cau'}>Hủy</ButtonLink>
          </div>
        </form>
      )}
    </section>
  );
}
