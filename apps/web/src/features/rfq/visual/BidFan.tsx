// Quạt báo giá (SCR-34, UC-21): khi Buyer mở yêu cầu, các báo giá kín xòe ra thành một chiếc quạt,
// mỗi nan là một báo giá (nan càng dài đơn giá càng cao). Chạm vào nan để chọn: nan được chọn được
// dán giấy son, viền vàng của quạt đầy dần theo tổng số lượng đã chọn so với số lượng yêu cầu.
// Bảng so sánh bên dưới vẫn là cách chọn chính; quạt là cách nhìn nhanh, chọn được bằng bàn phím.
import { useState, type CSSProperties, type KeyboardEvent } from 'react';
import type { Schemas } from '../../../shared/api/client';
import { formatThousands, formatVnd } from '../../../shared/lib/format';
import { cn } from '../../../shared/ui';
import { PAPER_START, RIB_MAX, bidRibs, edgeArc, paperWidth, wedgePath } from './bidFanGeometry';
import './rfqVisual.css';

type Bid = Schemas['BidCompareRow'];

export function BidFan({
  bids,
  selectedIds,
  canSelect,
  needed,
  picked,
  onToggle,
}: {
  bids: Bid[];
  selectedIds: Set<string>;
  /** The request still takes bids (BIDDING): ribs can be picked. */
  canSelect: boolean;
  needed: number;
  /** Total quantity of the picked bids. */
  picked: number;
  onToggle: (bid: Bid) => void;
}) {
  const [focused, setFocused] = useState<string>();
  const ribs = bidRibs(
    bids.map((bid) => ({
      id: bid.id,
      unitPrice: bid.unitPrice,
      quantity: bid.quantity,
      selectable: canSelect && bid.status === 'SUBMITTED',
    })),
  );
  const byId = new Map(bids.map((bid) => [bid.id, bid]));
  const width = paperWidth(ribs.length);
  // After acceptance the edge shows what was accepted, not the (empty) live selection.
  const pickedQty = canSelect
    ? picked
    : bids
        .filter(({ status }) => status === 'ACCEPTED')
        .reduce((sum, bid) => sum + bid.quantity, 0);
  const share = needed > 0 ? pickedQty / needed : 0;
  const edge = edgeArc(share, RIB_MAX + 9);
  const shown =
    byId.get(focused ?? '') ??
    bids.find((bid) => selectedIds.has(bid.id) || bid.status === 'ACCEPTED');

  function onKey(event: KeyboardEvent, bid: Bid) {
    if (event.key === ' ' || event.key === 'Enter') {
      event.preventDefault();
      onToggle(bid);
    }
  }

  return (
    <figure className="vc-bidfan grid justify-items-center gap-2">
      <svg
        viewBox="-118 -122 236 138"
        className="w-full max-w-md overflow-visible"
        role="group"
        aria-label={`Quạt báo giá: ${bids.length} nan, mỗi nan là một báo giá`}
      >
        <path d={edgeArc(1, RIB_MAX + 9) ?? undefined} className="vc-bidfan-edge-track" />
        {edge && (
          <path
            d={edge}
            className={cn('vc-bidfan-edge', share > 1 && 'is-over', share >= 1 && 'is-full')}
          />
        )}
        {ribs.map((rib, index) => {
          const bid = byId.get(rib.id)!;
          const won = bid.status === 'ACCEPTED';
          const checked = selectedIds.has(rib.id) || won;
          const dead = bid.status !== 'SUBMITTED' && !won;
          return (
            <g
              key={rib.id}
              className={cn(
                'vc-bidfan-rib',
                checked && 'is-picked',
                dead && 'is-dead',
                rib.selectable && 'is-pickable',
              )}
              style={{ '--a': `${rib.angle}deg`, '--i': index } as CSSProperties}
              role="checkbox"
              aria-checked={checked}
              aria-disabled={!rib.selectable}
              aria-label={`${bid.artisan.name}: ${formatVnd(bid.unitPrice)} mỗi chiếc, ${formatThousands(bid.quantity)} chiếc`}
              tabIndex={rib.selectable ? 0 : -1}
              onClick={() => rib.selectable && onToggle(bid)}
              onKeyDown={(event) => rib.selectable && onKey(event, bid)}
              onFocus={() => setFocused(rib.id)}
              onBlur={() => setFocused(undefined)}
              onPointerEnter={() => setFocused(rib.id)}
              onPointerLeave={() => setFocused(undefined)}
            >
              <path d={wedgePath(width, PAPER_START, rib.length)} className="vc-bidfan-paper" />
              <line x1="0" y1="6" x2="0" y2={-rib.length} className="vc-bidfan-stick" />
              <line x1="0" y1="0" x2="0" y2={-rib.length - 4} className="vc-bidfan-hit" />
              {checked && <circle cy={-rib.length + 7} r="3.2" className="vc-bidfan-dot" />}
            </g>
          );
        })}
        <circle r="7" className="vc-bidfan-hub" />
        <circle r="2.2" className="vc-bidfan-pin" />
      </svg>
      <figcaption
        className="grid min-h-[3rem] justify-items-center text-center text-sm"
        aria-live="polite"
      >
        {shown ? (
          <>
            <span className="font-semibold">{shown.artisan.name}</span>
            <span className="text-ink-muted">
              {formatVnd(shown.unitPrice)}/chiếc · {formatThousands(shown.quantity)} chiếc ·{' '}
              {shown.status === 'ACCEPTED'
                ? 'đã chốt'
                : selectedIds.has(shown.id)
                  ? 'đã chọn'
                  : shown.status === 'SUBMITTED'
                    ? 'chưa chọn'
                    : 'không chọn được'}
            </span>
          </>
        ) : (
          <span className="text-ink-muted">
            Mỗi nan là một báo giá, nan càng dài đơn giá càng cao.
            {canSelect ? ' Chạm vào nan để chọn; viền vàng đầy khi đủ số lượng.' : ''}
          </span>
        )}
      </figcaption>
    </figure>
  );
}
