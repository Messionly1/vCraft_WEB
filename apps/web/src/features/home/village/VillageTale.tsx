import { useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Link } from 'react-router-dom';
import type { Schemas } from '../../../shared/api/client';
import { formatThousands } from '../../../shared/lib/format';
import { cn, ImageFrame } from '../../../shared/ui';
import { getProduct } from '../../prod/api';
import { getBatchTrace } from '../../qr/api';
import { BrushHeading, NightSparks, TornEdge } from './villageArt';
import { pickTaleBatch, taleSpanDays, taleSteps } from './villageData';

// SCR-01 closing scene (FR-SHOW-11, FR-QR-01): instead of more ways out of the page, the village tells the
// story of one real batch from the latest products, milestone by milestone, and hangs its QR tag under
// the moon so a visitor can scan it with a phone and read the whole traceability page (requirement 4.1).
// The batch is looked up only when the scene comes near the viewport: a few product reads, then one trace.

type Tale = { trace: Schemas['BatchTrace']; qr: string; url: string };
type TaleState = { status: 'idle' | 'loading' | 'none' } | { status: 'ready'; tale: Tale };

const MAX_STEPS = 6;

async function findTale(
  products: Schemas['ProductCard'][],
  signal: AbortSignal,
): Promise<Tale | null> {
  const details: Array<{ recentBatches: Schemas['RecentBatch'][] }> = [];
  for (const product of products.slice(0, 6)) {
    const detail = await getProduct(product.id, signal).catch(() => null);
    if (signal.aborted) return null;
    if (!detail) continue;
    details.push(detail);
    if (detail.recentBatches.some(({ status }) => status === 'COMPLETED')) break;
  }
  const code = pickTaleBatch(details);
  if (!code) return null;
  const trace = await getBatchTrace(code, signal);
  const url = `${window.location.origin}/lo/${encodeURIComponent(trace.batch.code)}`;
  const qr = await QRCode.toDataURL(url, {
    width: 360,
    margin: 1,
    errorCorrectionLevel: 'M',
    color: { dark: '#2b1a10', light: '#fffaf0' },
  });
  return { trace, qr, url };
}

function shortDate(date: string): string {
  const [, m, d] = date.slice(0, 10).split('-');
  return `${d}/${m}`;
}

export function VillageTale({
  loading,
  products,
}: {
  loading: boolean;
  products: Schemas['ProductCard'][];
}) {
  const root = useRef<HTMLElement>(null);
  const [near, setNear] = useState(false);
  const [seen, setSeen] = useState(false);
  const [state, setState] = useState<TaleState>({ status: 'idle' });

  // Two observers: one wakes the lookup early (600 px ahead), one starts the reveal when in view.
  useEffect(() => {
    const el = root.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setNear(true);
      setSeen(true);
      return;
    }
    const early = new IntersectionObserver(([entry]) => entry?.isIntersecting && setNear(true), {
      rootMargin: '600px 0px',
    });
    const view = new IntersectionObserver(([entry]) => entry?.isIntersecting && setSeen(true), {
      threshold: 0.2,
    });
    early.observe(el);
    view.observe(el);
    return () => {
      early.disconnect();
      view.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!near || loading) return;
    if (products.length === 0) {
      setState({ status: 'none' });
      return;
    }
    const controller = new AbortController();
    setState({ status: 'loading' });
    findTale(products, controller.signal).then(
      (tale) =>
        !controller.signal.aborted &&
        setState(tale ? { status: 'ready', tale } : { status: 'none' }),
      () => !controller.signal.aborted && setState({ status: 'none' }),
    );
    return () => controller.abort();
  }, [near, loading, products]);

  const tale = state.status === 'ready' ? state.tale : null;
  const steps = tale ? taleSteps(tale.trace.milestones, MAX_STEPS) : null;
  const span = tale ? taleSpanDays(tale.trace.milestones) : 0;

  return (
    <section
      ref={root}
      className={cn('vc-gate vc-tale', seen && 'is-seen')}
      aria-labelledby="vc-tale-title"
    >
      <div className="vc-gate-sky" aria-hidden="true">
        <span className="vc-tale-moon" />
        <span className="vc-night-stars" />
      </div>
      <Hills />
      <span className="vc-gate-mist" aria-hidden="true" />
      <NightSparks mode="fireflies" />

      <div className="relative mx-auto w-full max-w-page px-4 pb-28 pt-16 sm:px-6 sm:pb-36 sm:pt-24">
        <BrushHeading
          id="vc-tale-title"
          kicker="Truy xuất nguồn gốc"
          title="Chuyện một lô quạt"
          sub="mỗi lô quạt mang một mã QR kể lại từ ngày đầu"
          center
        />

        {state.status === 'none' ? (
          <p className="vc-tale-empty">
            Mỗi lô quạt trên vCraft có một mã QR riêng. Quét mã là đọc được nhật ký làm ra lô quạt
            ấy: ngày chẻ nan, ngày phơi, ngày bồi giấy, cùng ảnh chụp tại xưởng.
          </p>
        ) : (
          <div className="vc-tale-grid">
            <article className="vc-tale-scroll" aria-busy={!tale}>
              {tale && steps ? (
                <>
                  <header className="vc-tale-head">
                    {tale.trace.product.thumbnail && (
                      <span className="vc-tale-thumb">
                        <ImageFrame image={tale.trace.product.thumbnail} variant="thumb" alt="" />
                      </span>
                    )}
                    <span className="min-w-0">
                      <span className="vc-tale-code">Lô {tale.trace.batch.code}</span>
                      <span className="vc-tale-name">{tale.trace.product.name}</span>
                      <span className="vc-tale-by">{tale.trace.showroom.name}</span>
                    </span>
                  </header>
                  <p className="vc-tale-facts">
                    {formatThousands(tale.trace.batch.quantity)} chiếc
                    {span > 0 && <> · làm trong {span} ngày</>}
                    {' · '}
                    {tale.trace.milestones.length} mốc có ảnh và ngày ghi lại
                  </p>
                  <ol className="vc-tale-steps">
                    {steps.shown.map((step, index) => (
                      <li
                        key={step.id}
                        className="vc-tale-step"
                        style={{ ['--i' as string]: index }}
                      >
                        <time className="vc-tale-date" dateTime={step.performedDate.slice(0, 10)}>
                          {shortDate(step.performedDate)}
                        </time>
                        <span className="vc-tale-dot" aria-hidden="true" />
                        <span className="min-w-0">
                          <span className="vc-tale-stage">{step.stageName}</span>
                          {step.description && (
                            <span className="vc-tale-desc">{step.description}</span>
                          )}
                        </span>
                        {step.images[0] && (
                          <span className="vc-tale-shot">
                            <ImageFrame
                              image={step.images[0]}
                              variant="thumb"
                              alt={`Ảnh công đoạn ${step.stageName}`}
                            />
                          </span>
                        )}
                      </li>
                    ))}
                  </ol>
                  {steps.more > 0 && (
                    <p className="vc-tale-more">… và {steps.more} mốc nữa trong nhật ký của lô.</p>
                  )}
                </>
              ) : (
                <div className="vc-tale-wait" role="status">
                  Đang mở nhật ký một lô quạt…
                </div>
              )}
            </article>

            <aside className="vc-tale-tagwrap" aria-label="Tem lô quạt có mã QR">
              <span className="vc-tale-cord" aria-hidden="true" />
              <div className="vc-tale-tag">
                <span className="vc-tale-hole" aria-hidden="true" />
                <p className="vc-tale-tag-kicker">Tem truy xuất</p>
                {tale ? (
                  <img
                    className="vc-tale-qr"
                    src={tale.qr}
                    width={360}
                    height={360}
                    alt={`Mã QR của lô ${tale.trace.batch.code}`}
                  />
                ) : (
                  <span className="vc-tale-qr is-blank" aria-hidden="true" />
                )}
                <p className="vc-tale-tag-code">{tale?.trace.batch.code ?? '· · ·'}</p>
                <p className="vc-tale-tag-hint">
                  Đưa camera điện thoại vào mã để đọc trọn nhật ký lô này.
                </p>
                {tale && (
                  <Link
                    className="vc-tale-link"
                    to={`/lo/${encodeURIComponent(tale.trace.batch.code)}`}
                  >
                    Đọc trọn câu chuyện <span aria-hidden="true">→</span>
                  </Link>
                )}
              </div>
            </aside>
          </div>
        )}
      </div>
      <TornEdge side="bottom" className="text-paper" />
    </section>
  );
}

function Hills() {
  return (
    <svg
      className="vc-gate-hills"
      viewBox="0 0 1600 400"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
    >
      <defs>
        <linearGradient id="vc-gate-hill-far" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#4f9285" />
          <stop offset="1" stopColor="#1e4f4a" stopOpacity="0.15" />
        </linearGradient>
        <linearGradient id="vc-gate-hill-near" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#24594f" />
          <stop offset="1" stopColor="#0f2b27" />
        </linearGradient>
      </defs>
      <path
        d="M0 210Q120 110 240 170Q330 60 470 150Q560 90 660 140Q780 40 930 130Q1040 80 1140 150Q1260 50 1400 140Q1500 100 1600 160V400H0Z"
        fill="url(#vc-gate-hill-far)"
        opacity="0.5"
      />
      <path
        d="M0 300Q150 210 300 262Q420 180 560 250Q700 196 820 258Q960 170 1100 250Q1250 206 1380 268Q1500 236 1600 280V400H0Z"
        fill="url(#vc-gate-hill-near)"
        opacity="0.92"
      />
    </svg>
  );
}
