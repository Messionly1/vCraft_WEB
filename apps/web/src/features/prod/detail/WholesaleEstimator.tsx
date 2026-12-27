import { useId, useState } from 'react';
import { formatVnd } from '../../../shared/lib/format';
import { ButtonLink, Input, cn } from '../../../shared/ui';
import { FanRange } from '../../../shared/ui/FanRange';
import {
  BUNDLE,
  QTY_MAX,
  QTY_MIN,
  RFQ_QTY_MAX,
  SLIDER_MAX,
  bundles,
  estimatorValues,
  normalizeEstimatorQuantity,
  sliderToQuantity,
  typeEstimatorQuantity,
} from './detailLogic';

// "Bàn tính sỉ" (SCR-05): the buyer drags how many fans they need, bundles of 100 stack up, the
// reference total updates, and the CTA opens the quote request with that quantity (FR-RFQ-01).
// vCraft sells wholesale only (BRULE-10): this is an estimate, real prices come in sealed bids.

const PRESETS = [500, 1000, 2000, 5000];
/** Most bundles drawn; above that the pile shows "+N". */
const DRAWN = 100;

function Bundle({ index }: { index: number }) {
  return (
    <svg
      viewBox="0 0 24 24"
      className="vc-bundle"
      style={{ animationDelay: `${Math.min(index, 30) * 12}ms` }}
      aria-hidden="true"
    >
      <path d="M3 17 A 10 10 0 0 1 21 17 L 12 21 Z" className="fill-brand-300" />
      <path d="M3 17 A 10 10 0 0 1 21 17" className="fill-none stroke-brand-700" strokeWidth="1" />
      <rect x="10.2" y="16" width="3.6" height="3.2" rx="0.6" className="fill-accent" />
    </svg>
  );
}

export function WholesaleEstimator({
  productId,
  name,
  price,
  canQuote,
}: {
  productId: string;
  name: string;
  price: number;
  canQuote: boolean;
}) {
  const [quantity, setQuantity] = useState(1000);
  const [inputQuantity, setInputQuantity] = useState('1000');
  const sliderId = useId();
  const count = bundles(quantity);
  const drawn = Math.min(count, DRAWN);
  const estimate = estimatorValues(quantity, productId, price);
  return (
    <section
      className="vc-estimator grid gap-5 md:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]"
      aria-labelledby={`${sliderId}-title`}
    >
      <div className="grid content-start gap-4">
        <div>
          <p className="text-sm font-semibold uppercase tracking-wider text-accent">Bàn tính sỉ</p>
          <h2 id={`${sliderId}-title`} className="font-display text-2xl font-semibold">
            Bạn cần bao nhiêu chiếc?
          </h2>
        </div>
        <div className="grid gap-2">
          <label htmlFor={sliderId} className="sr-only">
            Số lượng {name}
          </label>
          <FanRange
            id={sliderId}
            min={0}
            max={SLIDER_MAX}
            value={estimate.sliderValue}
            onChange={(event) => {
              const nextQuantity = sliderToQuantity(Number(event.target.value));
              setQuantity(nextQuantity);
              setInputQuantity(String(nextQuantity));
            }}
            aria-valuetext={`${quantity.toLocaleString('vi-VN')} chiếc`}
          />
          <div className="flex justify-between text-xs text-ink-muted">
            <span>{QTY_MIN.toLocaleString('vi-VN')}</span>
            <span>{QTY_MAX.toLocaleString('vi-VN')}</span>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((preset) => (
            <button
              key={preset}
              type="button"
              aria-pressed={quantity === preset}
              onClick={() => {
                setQuantity(preset);
                setInputQuantity(String(preset));
              }}
              className={cn(
                'min-h-touch rounded-pill border px-3 text-sm font-medium motion-safe:transition-colors motion-safe:duration-fast',
                quantity === preset
                  ? 'border-brand bg-brand text-white'
                  : 'border-paper-edge bg-paper-light hover:bg-brand-50',
              )}
            >
              {preset.toLocaleString('vi-VN')}
            </button>
          ))}
          <label className="flex items-center gap-2 text-sm text-ink-muted">
            hoặc nhập
            <Input
              type="number"
              inputMode="numeric"
              min={1}
              max={RFQ_QTY_MAX}
              value={inputQuantity}
              onChange={(event) => {
                const next = typeEstimatorQuantity(event.target.value, quantity);
                setInputQuantity(next.input);
                setQuantity(next.quantity);
              }}
              onBlur={() => {
                const nextQuantity = normalizeEstimatorQuantity(inputQuantity, quantity);
                setQuantity(nextQuantity);
                setInputQuantity(String(nextQuantity));
              }}
              onKeyDown={(event) => {
                if (event.key === 'Enter') {
                  const nextQuantity = normalizeEstimatorQuantity(inputQuantity, quantity);
                  setQuantity(nextQuantity);
                  setInputQuantity(String(nextQuantity));
                }
              }}
              className="w-28"
              aria-label="Số lượng"
            />
          </label>
        </div>
        <div className="grid gap-3 rounded-card border border-paper-edge bg-paper-light p-4">
          <dl className="grid gap-3 sm:grid-cols-2">
            <div>
              <dt className="text-sm text-ink-muted">Số lượng</dt>
              <dd className="text-2xl font-semibold tabular-nums">
                {quantity.toLocaleString('vi-VN')}{' '}
                <span className="text-base font-normal">chiếc</span>
              </dd>
            </div>
            <div>
              <dt className="text-sm text-ink-muted">Tổng theo giá tham khảo</dt>
              <dd
                className="whitespace-nowrap text-xl font-semibold tabular-nums text-brand-dark sm:text-2xl"
                aria-live="polite"
              >
                {formatVnd(estimate.total)}
              </dd>
            </div>
          </dl>
          <p className="text-xs text-ink-muted">
            Chỉ để ước lượng. Giá sỉ thật do các hộ gửi báo giá kín trên sàn, thường thấp hơn khi
            đặt nhiều.
          </p>
        </div>
        {canQuote && (
          <ButtonLink to={estimate.quoteUrl} className="justify-self-start text-center">
            Yêu cầu báo giá cho {quantity.toLocaleString('vi-VN')} chiếc
          </ButtonLink>
        )}
      </div>
      <div className="vc-pile" aria-hidden="true">
        <div className="vc-pile-grid">
          {Array.from({ length: drawn }, (_, i) => (
            <Bundle key={i} index={i} />
          ))}
        </div>
        <p className="vc-pile-legend">
          {count > DRAWN ? `${DRAWN} bó + ${count - DRAWN} bó nữa` : `${count} bó`} · mỗi bó{' '}
          {BUNDLE} chiếc
        </p>
      </div>
    </section>
  );
}
