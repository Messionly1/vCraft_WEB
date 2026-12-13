// Giờ và mùa của làng cho các dải chủ đề (05-ui-spec §2.5): sắc trời đổi theo giờ Việt Nam, và vài
// dịp trong năm (Tết, Trung thu) thêm họa tiết riêng. Demo được bằng ?gio=sang|ngay|chieu|dem và
// ?dip=tet|trungthu|khong trên đường dẫn (nhớ trong phiên).

const VN_OFFSET = 7 * 60 * 60 * 1000;
const DAY = 24 * 60 * 60 * 1000;

export type DayPhase = 'dawn' | 'day' | 'dusk' | 'night';
export type Festival = 'tet' | 'trungthu' | null;

/** Hour of the day in Vietnam (UTC+7, no DST), whatever the device's zone. */
export function vnHour(date: Date) {
  return new Date(date.getTime() + VN_OFFSET).getUTCHours();
}

export function dayPhase(date: Date): DayPhase {
  const hour = vnHour(date);
  if (hour >= 5 && hour < 8) return 'dawn';
  if (hour >= 8 && hour < 17) return 'day';
  if (hour >= 17 && hour < 19) return 'dusk';
  return 'night';
}

// Mùng 1 Tết and Rằm tháng Tám (solar dates, Vietnam calendar), 2026–2030.
const TET = ['2026-02-17', '2027-02-06', '2028-01-26', '2029-02-13', '2030-02-03'];
const TRUNG_THU = ['2026-09-25', '2027-09-15', '2028-10-03', '2029-09-22', '2030-09-12'];

function vnDay(date: Date) {
  const t = new Date(date.getTime() + VN_OFFSET);
  return Date.UTC(t.getUTCFullYear(), t.getUTCMonth(), t.getUTCDate());
}

function within(date: Date, days: readonly string[], before: number, after: number) {
  const today = vnDay(date);
  return days.some((day) => {
    const at = Date.parse(`${day}T00:00:00Z`);
    return today >= at - before * DAY && today <= at + after * DAY;
  });
}

/** Tết from a week before mùng 1 to mùng 7; Trung thu from a week before to two days after. */
export function festival(date: Date): Festival {
  if (within(date, TET, 7, 6)) return 'tet';
  if (within(date, TRUNG_THU, 7, 2)) return 'trungthu';
  return null;
}

const PHASES: Record<string, DayPhase> = { sang: 'dawn', ngay: 'day', chieu: 'dusk', dem: 'night' };
const FESTIVALS: Record<string, Festival> = { tet: 'tet', trungthu: 'trungthu', khong: null };
const KEY = 'vc-season-preview';

/** Reads the ?gio= / ?dip= preview from the URL (kept for the session), if any. */
export function seasonPreview(
  search: string,
  store?: Pick<Storage, 'getItem' | 'setItem'>,
): { phase?: DayPhase; festival?: Festival } {
  const params = new URLSearchParams(search);
  let choice: { gio?: string | null; dip?: string | null } = {
    gio: params.get('gio'),
    dip: params.get('dip'),
  };
  try {
    if (choice.gio || choice.dip) store?.setItem(KEY, JSON.stringify(choice));
    else choice = JSON.parse(store?.getItem(KEY) ?? '{}') as typeof choice;
  } catch {
    // Storage blocked or malformed: no preview.
  }
  const { gio, dip } = choice;
  return {
    phase: gio && gio in PHASES ? PHASES[gio] : undefined,
    festival: dip && dip in FESTIVALS ? FESTIVALS[dip] : undefined,
  };
}

/** Phase and festival now, or as previewed through the URL. */
export function villageSeason(now = new Date()) {
  const preview =
    typeof window === 'undefined' ? {} : seasonPreview(window.location.search, safeSession());
  return {
    phase: preview.phase ?? dayPhase(now),
    festival: preview.festival !== undefined ? preview.festival : festival(now),
  };
}

function safeSession() {
  try {
    return window.sessionStorage;
  } catch {
    return undefined;
  }
}
