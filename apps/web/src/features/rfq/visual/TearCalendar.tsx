// "Tờ lịch xé" (đợt UX 36, SCR-20): quyển lịch bloc treo tường của xưởng. Tờ trên cùng là hôm nay, có
// ngày âm và năm can chi; mỗi tờ phía sau là một hạn chót (hạn nhận báo giá của yêu cầu hợp xưởng, hạn
// hoàn thành phần việc). Bấm "Xé tờ này" thì tờ trên bị xé, bay xuống và lộ hạn kế tiếp. Chỉ là cách xem:
// không xé mất dữ liệu gì, "Về hôm nay" gắn lại cả quyển. Giảm chuyển động: đổi tờ ngay, không bay.
import { useState, type AnimationEvent, type ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { canChiYear, lunarLabel, lunarOf } from '../../../shared/lib/lunar';
import { playCraftSound } from '../../../shared/lib/fanSound';
import { cn } from '../../../shared/ui/cn';
import { daysLeftLabel, type DeadlineSheet } from '../workday';
import './tearCalendar.css';

const WEEKDAY = ['Chủ nhật', 'Thứ Hai', 'Thứ Ba', 'Thứ Tư', 'Thứ Năm', 'Thứ Sáu', 'Thứ Bảy'];

function parts(iso: string) {
  const [y, m, d] = iso.slice(0, 10).split('-').map(Number);
  const weekday = new Date(Date.UTC(y!, m! - 1, d!)).getUTCDay();
  return { y: y!, m: m!, d: d!, weekday };
}

function SheetFace({ date, children }: { date: string; children?: ReactNode }) {
  const p = parts(date);
  const lunar = lunarOf(date);
  return (
    <>
      <p className="vc-tearcal-month">
        Tháng {p.m} · {p.y}
      </p>
      <p className={cn('vc-tearcal-day', p.weekday === 0 && 'is-sunday')}>{p.d}</p>
      <p className="vc-tearcal-weekday">{WEEKDAY[p.weekday]}</p>
      <p className="vc-tearcal-lunar">
        {lunarLabel(lunar)}
        <span> · năm {canChiYear(lunar.year)}</span>
      </p>
      {children}
    </>
  );
}

export function TearCalendar({ today, sheets }: { today: string; sheets: DeadlineSheet[] }) {
  const [index, setIndex] = useState(0);
  const [tearing, setTearing] = useState(false);
  const total = sheets.length + 1;
  const current = index === 0 ? undefined : sheets[index - 1];

  function tear() {
    if (tearing || index >= total - 1) return;
    playCraftSound('giay');
    const reduced = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    if (reduced) setIndex(index + 1);
    else setTearing(true);
  }
  function torn(event: AnimationEvent) {
    if (event.target !== event.currentTarget) return;
    setTearing(false);
    setIndex((value) => value + 1);
  }

  // The sheet under the top one is drawn already, so tearing reveals it instead of a blank pad.
  const under = index + 1 < total ? sheets[index] : undefined;

  return (
    <section className="vc-tearcal" aria-label="Lịch xưởng: hôm nay và các hạn chót">
      <div className="vc-tearcal-pad">
        <div aria-hidden="true" className="vc-tearcal-head">
          <span className="vc-tearcal-ring" />
          <span className="vc-tearcal-brand">Lịch xưởng</span>
          <span className="vc-tearcal-ring" />
        </div>
        <div className="vc-tearcal-stack">
          {under && (
            <div aria-hidden="true" className="vc-tearcal-sheet is-under">
              <SheetFace date={under.date} />
            </div>
          )}
          <div
            key={index}
            className={cn(
              'vc-tearcal-sheet',
              tearing && 'is-tearing',
              current?.overdue && 'is-overdue',
            )}
            onAnimationEnd={torn}
          >
            {current ? (
              <SheetFace date={current.date}>
                <p className="vc-tearcal-kind">
                  {current.kind === 'bid' ? 'Hạn nhận báo giá' : 'Hạn hoàn thành phần việc'}
                  <span
                    className={cn(
                      'vc-tearcal-left',
                      (current.overdue || current.daysLeft <= 1) && 'is-urgent',
                    )}
                  >
                    {daysLeftLabel(current.daysLeft)}
                  </span>
                </p>
                <Link to={current.to} className="vc-tearcal-title">
                  {current.title}
                </Link>
              </SheetFace>
            ) : (
              <SheetFace date={today}>
                <p className="vc-tearcal-kind">
                  {sheets.length
                    ? `${sheets.length} hạn chót ở các tờ phía sau`
                    : 'Chưa có hạn chót nào sắp tới'}
                </p>
              </SheetFace>
            )}
          </div>
        </div>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs text-ink-muted" aria-live="polite">
          Tờ {index + 1}/{total}
          <span className="sr-only">
            {current
              ? `: ${current.kind === 'bid' ? 'hạn nhận báo giá' : 'hạn hoàn thành phần việc'} “${current.title}”, ${daysLeftLabel(current.daysLeft).toLowerCase()}`
              : ': hôm nay'}
          </span>
        </p>
        <div className="flex gap-2">
          {index > 0 && (
            <button type="button" className="vc-tearcal-btn" onClick={() => setIndex(0)}>
              Về hôm nay
            </button>
          )}
          <button
            type="button"
            className="vc-tearcal-btn is-primary"
            onClick={tear}
            disabled={index >= total - 1}
          >
            Xé tờ này
          </button>
        </div>
      </div>
    </section>
  );
}
