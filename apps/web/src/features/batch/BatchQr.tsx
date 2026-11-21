import { useCallback } from 'react';
import QRCode from 'qrcode';
import type { Schemas } from '../../shared/api/client';
import { useLoad } from '../../shared/api/useLoad';
import { buttonClasses, ButtonLink, Card, CardBody, ErrorBanner, Skeleton } from '../../shared/ui';

async function makeQr(url: string, code: string): Promise<string> {
  const size = 1100;
  const qr = document.createElement('canvas');
  await QRCode.toCanvas(qr, url, { width: size, margin: 4, errorCorrectionLevel: 'H' });
  const image = document.createElement('canvas');
  image.width = size;
  image.height = size + 82;
  const context = image.getContext('2d');
  if (!context) throw new Error('Canvas context unavailable');
  context.fillStyle = '#fff';
  context.fillRect(0, 0, image.width, image.height);
  context.drawImage(qr, 0, 0, size, size);
  context.fillStyle = '#000';
  context.font = 'bold 48px monospace';
  context.textAlign = 'center';
  context.fillText(code, size / 2, size + 30);
  return image.toDataURL('image/png');
}

export function BatchQr({ code, publicUrl }: Pick<Schemas['MyBatchDetail'], 'code' | 'publicUrl'>) {
  const load = useCallback(() => makeQr(publicUrl, code), [publicUrl, code]);
  const { resource, reload } = useLoad(load);
  return (
    <Card>
      <CardBody className="grid justify-items-start gap-3">
        <h2 className="font-display text-xl font-semibold">Mã QR của lô</h2>
        {resource.status === 'loading' && <Skeleton className="aspect-square w-full max-w-60" />}
        {resource.status === 'error' && (
          <ErrorBanner
            title="Không tạo được mã QR"
            error="ERR-QR-02 · Vui lòng thử lại."
            onRetry={reload}
          />
        )}
        {resource.status === 'ready' && (
          <img
            src={resource.data}
            width={1100}
            height={1182}
            alt={`Mã QR của lô ${code}`}
            className="h-auto w-full max-w-60 rounded-control border border-paper-edge"
          />
        )}
        <a
          href={publicUrl}
          className="max-w-full break-all text-sm text-brand underline"
          target="_blank"
          rel="noreferrer"
        >
          {publicUrl}
        </a>
        <div className="flex flex-wrap gap-2">
          {resource.status === 'ready' && (
            <a href={resource.data} download={`vcraft-${code}.png`} className={buttonClasses()}>
              Tải ảnh QR (PNG)
            </a>
          )}
          <ButtonLink to={`/lo/${encodeURIComponent(code)}`} variant="secondary">
            Mở trang truy xuất
          </ButtonLink>
        </div>
      </CardBody>
    </Card>
  );
}
