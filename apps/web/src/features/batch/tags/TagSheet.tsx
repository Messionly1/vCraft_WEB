import { useCallback, useEffect, useMemo, useState, type CSSProperties } from 'react';
import { createPortal } from 'react-dom';
import QRCode from 'qrcode';
import type { Schemas } from '../../../shared/api/client';
import { useLoad } from '../../../shared/api/useLoad';
import { formatThousands } from '../../../shared/lib/format';
import {
  Button,
  Card,
  CardBody,
  ErrorBanner,
  FormField,
  Input,
  Select,
  Skeleton,
} from '../../../shared/ui';
import {
  MAX_TAGS,
  QR_SIZES,
  QUIET_MODULES,
  clampTagCount,
  defaultTagCount,
  pageCount,
  qrBox,
  tagCell,
  tagsPerPage,
  type QrSize,
} from './tags';
import './tags.css';

// "Tem treo cán quạt" (SCR-25): print the batch QR as hang tags, one per fan, on A4 with cut
// lines. The QR holds only `publicUrl`, like the PNG download (FR-QR-01). Printing hides the app
// and prints only the sheet, so the browser's own print dialog is the whole flow.

type Batch = Pick<Schemas['MyBatchDetail'], 'code' | 'publicUrl' | 'quantity'>;

function Tag({ svg, batch }: { svg: string; batch: Batch }) {
  return (
    <div className="vc-htag">
      <span className="vc-htag-hole" aria-hidden="true" />
      <span className="vc-htag-village">Quạt Chàng Sơn</span>
      <span className="vc-htag-qr" dangerouslySetInnerHTML={{ __html: svg }} />
      <span className="vc-htag-code">{batch.code}</span>
      <span className="vc-htag-hint">Quét xem nhật ký lô</span>
    </div>
  );
}

export function TagSheet({ batch }: { batch: Batch }) {
  // Symbol size in modules, to print the code itself at exactly the chosen size with its quiet zone.
  const modules = useMemo(() => {
    try {
      return QRCode.create(batch.publicUrl, { errorCorrectionLevel: 'H' }).modules.size;
    } catch {
      return 0;
    }
  }, [batch.publicUrl]);
  const [qr, setQr] = useState<QrSize>(20);
  const box = qrBox(qr, modules);
  const [count, setCount] = useState(() => defaultTagCount(batch.quantity, 20, qrBox(20, modules)));
  const [printing, setPrinting] = useState(false);
  const load = useCallback(
    () =>
      QRCode.toString(batch.publicUrl, {
        type: 'svg',
        margin: QUIET_MODULES,
        errorCorrectionLevel: 'H',
        color: { dark: '#000000', light: '#ffffff' },
      }),
    [batch.publicUrl],
  );
  const { resource, reload } = useLoad(load);
  const cell = tagCell(qr, box);
  const { cols, perPage } = tagsPerPage(qr, box);
  const total = clampTagCount(count);
  const style = {
    '--tag-qr': `${box}mm`,
    '--tag-w': `${cell.width}mm`,
    '--tag-h': `${cell.height}mm`,
    '--tag-pad': `${cell.pad}mm`,
    '--tag-cols': cols,
  } as CSSProperties;

  useEffect(() => {
    if (!printing) return;
    document.body.classList.add('vc-printing-tags');
    const done = () => setPrinting(false);
    window.addEventListener('afterprint', done);
    // Let the portal paint before the dialog opens.
    const frame = requestAnimationFrame(() => window.print());
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener('afterprint', done);
      document.body.classList.remove('vc-printing-tags');
    };
  }, [printing]);

  return (
    <Card>
      <CardBody className="grid gap-4">
        <div>
          <h2 className="font-display text-xl font-semibold">Tem treo cán quạt</h2>
          <p className="text-sm text-ink-muted">
            In mã QR của lô thành tem buộc vào cán quạt, mỗi chiếc một tem. Tờ A4 có sẵn đường cắt.
          </p>
        </div>
        <div className="grid gap-4 md:grid-cols-[minmax(0,1fr)_auto] md:items-start">
          <div className="grid gap-3 sm:grid-cols-2">
            <FormField
              label="Cỡ mã QR"
              hint="Cỡ của phần mã, chưa tính viền trắng 4 ô quanh mã. In thử một tờ và quét trước khi in nhiều."
            >
              <Select
                value={qr}
                onChange={(event) => {
                  const next = Number(event.target.value) as QrSize;
                  setQr(next);
                  setCount(defaultTagCount(batch.quantity, next, qrBox(next, modules)));
                }}
              >
                {QR_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size / 10} cm ({tagsPerPage(size, qrBox(size, modules)).perPage} tem / tờ)
                  </option>
                ))}
              </Select>
            </FormField>
            <FormField
              label="Số tem"
              hint={`Lô có ${formatThousands(batch.quantity)} chiếc · ${pageCount(total, qr, box)} tờ A4`}
            >
              <Input
                type="number"
                inputMode="numeric"
                min={1}
                max={MAX_TAGS}
                value={count}
                onChange={(event) => setCount(Number(event.target.value))}
                onBlur={() => setCount(total)}
              />
            </FormField>
            <div className="flex flex-wrap gap-2 sm:col-span-2">
              <Button
                disabled={resource.status !== 'ready'}
                // If the browser never fired `afterprint`, the sheet is still mounted: print again.
                onClick={() => (printing ? window.print() : setPrinting(true))}
              >
                In tờ tem
              </Button>
              {total !== batch.quantity && batch.quantity <= MAX_TAGS && (
                <Button variant="secondary" onClick={() => setCount(batch.quantity)}>
                  Đủ {formatThousands(batch.quantity)} tem
                </Button>
              )}
            </div>
          </div>
          <div className="vc-htag-preview" style={style}>
            {resource.status === 'ready' ? (
              <div className="vc-htag-zoom" role="img" aria-label={`Mẫu tem của lô ${batch.code}`}>
                <Tag svg={resource.data} batch={batch} />
              </div>
            ) : resource.status === 'error' ? (
              <ErrorBanner title="Không tạo được mã QR" error={resource.error} onRetry={reload} />
            ) : (
              <Skeleton className="h-48 w-36" />
            )}
          </div>
        </div>
        {printing &&
          resource.status === 'ready' &&
          createPortal(
            <div className="vc-print-sheet" style={style} aria-hidden="true">
              {Array.from({ length: total }, (_, i) => (
                <Tag key={i} svg={resource.data} batch={batch} />
              ))}
            </div>,
            document.body,
          )}
        <p className="sr-only" aria-live="polite">
          {printing ? `Đang mở hộp thoại in ${total} tem, ${perPage} tem mỗi tờ.` : ''}
        </p>
      </CardBody>
    </Card>
  );
}
