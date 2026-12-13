import { describe, expect, it } from 'vitest';
import { dayPhase, festival, seasonPreview } from './villageSeason';

const vn = (iso: string) => new Date(`${iso}+07:00`);

describe('villageSeason', () => {
  it('reads the phase from Vietnam time', () => {
    expect(dayPhase(vn('2026-12-12T06:00:00'))).toBe('dawn');
    expect(dayPhase(vn('2026-12-12T12:00:00'))).toBe('day');
    expect(dayPhase(vn('2026-12-12T17:30:00'))).toBe('dusk');
    expect(dayPhase(vn('2026-12-12T23:50:00'))).toBe('night');
    expect(dayPhase(vn('2026-12-12T02:00:00'))).toBe('night');
  });

  it('finds Tết and Trung thu windows', () => {
    expect(festival(vn('2027-01-30T10:00:00'))).toBe('tet');
    expect(festival(vn('2027-02-12T10:00:00'))).toBe('tet');
    expect(festival(vn('2027-02-14T10:00:00'))).toBeNull();
    expect(festival(vn('2026-09-20T10:00:00'))).toBe('trungthu');
    expect(festival(vn('2026-12-12T10:00:00'))).toBeNull();
  });

  it('takes a preview from the URL and keeps it for the session', () => {
    const data = new Map<string, string>();
    const store = {
      getItem: (k: string) => data.get(k) ?? null,
      setItem: (k: string, v: string) => void data.set(k, v),
    };
    expect(seasonPreview('?gio=dem&dip=tet', store)).toEqual({ phase: 'night', festival: 'tet' });
    expect(seasonPreview('', store)).toEqual({ phase: 'night', festival: 'tet' });
    expect(seasonPreview('?dip=khong', store)).toEqual({ phase: undefined, festival: null });
    expect(seasonPreview('?gio=xyz', undefined)).toEqual({ phase: undefined, festival: undefined });
  });
});
