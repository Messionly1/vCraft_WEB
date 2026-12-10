import { describe, expect, it } from 'vitest';
import { addStamp, parsePassport, sealTilt, sealWords } from './passport';
import { projectRoute } from './postcard';
import { atVnMinutes, formatClock, skyAt, tileFilter, vnMinutes } from './timeOfDay';
import { bearing, easeInOut, footprints, legDuration } from './walk';

describe('time of day (Vietnam time)', () => {
  it('reads minutes in UTC+7 whatever the device zone', () => {
    expect(vnMinutes(new Date('2026-12-10T01:30:00Z'))).toBe(8 * 60 + 30);
    expect(vnMinutes(new Date('2026-12-10T17:05:00Z'))).toBe(5);
  });

  it('builds a time on the same Vietnamese day', () => {
    // 23:30 on 10/12 in Vietnam is 16:30Z; 06:00 that same VN day is 23:00Z on 9/12.
    const base = new Date('2026-12-10T16:30:00Z');
    expect(atVnMinutes(base, 360).toISOString()).toBe('2026-12-09T23:00:00.000Z');
    expect(vnMinutes(atVnMinutes(base, 1095))).toBe(1095);
  });

  it('formats a clock', () => {
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(1095)).toBe('18:15');
    expect(formatClock(1440 + 61)).toBe('01:01');
  });

  it('is day at noon, warm at sunset, lit at night', () => {
    expect(skyAt(720)).toMatchObject({ night: 0, glow: 0, lit: false, label: 'Buổi trưa' });
    expect(skyAt(1080).glow).toBe(1);
    expect(skyAt(1080).label).toBe('Hoàng hôn');
    expect(skyAt(1260)).toMatchObject({ night: 1, lit: true });
    expect(skyAt(120).lit).toBe(true);
    expect(skyAt(390).lit).toBe(false);
  });

  it('darkens the tiles at night', () => {
    expect(tileFilter(skyAt(720))).toContain('brightness(1.03)');
    expect(tileFilter(skyAt(1320))).toContain('brightness(0.65)');
  });
});

describe('passport', () => {
  const a = { showroomId: 'a', name: 'Xưởng quạt Hòa An', at: '2026-12-10T01:00:00Z' };

  it('parses only well-formed stamps', () => {
    expect(parsePassport(null)).toEqual([]);
    expect(parsePassport('nope')).toEqual([]);
    expect(parsePassport(JSON.stringify([a, { showroomId: 1 }, null]))).toEqual([a]);
  });

  it('keeps the first visit of a workshop', () => {
    const once = addStamp([], a);
    expect(addStamp(once, { ...a, at: 'later' })).toEqual([a]);
  });

  it('cuts the last two syllables of the workshop name into the seal', () => {
    expect(sealWords('Xưởng quạt Hòa An')).toEqual(['HÒA', 'AN']);
    expect(sealWords('Quạt Chàng Sơn – Cô Tuấn')).toEqual(['CÔ', 'TUẤN']);
    expect(sealWords('Quạt nghệ thuật Dương Văn Đoàn')).toEqual(['VĂN', 'ĐOÀN']);
    expect(sealWords('Bà Nguyễn Thị Thuận')).toEqual(['THỊ', 'THUẬN']);
    expect(sealWords('Từ Tâm')).toEqual(['TỪ', 'TÂM']);
    expect(sealWords('Xưởng quạt')).toEqual(['XƯỞNG', 'QUẠT']);
  });

  it('tilts each seal a little, always the same way', () => {
    expect(sealTilt('abc')).toBe(sealTilt('abc'));
    expect(Math.abs(sealTilt('xyz'))).toBeLessThanOrEqual(7);
  });
});

describe('walk', () => {
  const a = { latitude: 21, longitude: 105.6 };
  const north = { latitude: 21.001, longitude: 105.6 };
  const east = { latitude: 21, longitude: 105.601 };

  it('finds the heading', () => {
    expect(bearing(a, north)).toBeCloseTo(0);
    expect(bearing(a, east)).toBeCloseTo(90);
    expect(bearing(north, a)).toBeCloseTo(180);
  });

  it('leaves alternating footprints along the leg', () => {
    const steps = footprints(a, north, 9);
    expect(steps.length).toBe(12); // about 111 m
    expect(steps[0]!.side).toBe(-1);
    expect(steps[1]!.side).toBe(1);
    expect(steps.every((s, i) => i === 0 || s.t > steps[i - 1]!.t)).toBe(true);
    expect(footprints(a, a)).toEqual([]);
    expect(footprints(a, { latitude: 22, longitude: 105.6 }).length).toBe(60);
  });

  it('keeps legs between 1.2 and 3.2 seconds, and eases', () => {
    expect(legDuration(10)).toBe(1200);
    expect(legDuration(200)).toBe(2100);
    expect(legDuration(5000)).toBe(3200);
    expect(easeInOut(0)).toBe(0);
    expect(easeInOut(0.5)).toBe(0.5);
    expect(easeInOut(1)).toBe(1);
  });
});

describe('postcard route', () => {
  it('fits the stops in the box, north up', () => {
    const pts = projectRoute(
      [
        { latitude: 21, longitude: 105.6 },
        { latitude: 21.01, longitude: 105.6 },
      ],
      { x: 0, y: 0, w: 100, h: 100 },
    );
    expect(pts[0]).toEqual({ x: 50, y: 100 });
    expect(pts[1]!.y).toBeCloseTo(0);
  });

  it('puts a single stop in the middle', () => {
    expect(
      projectRoute([{ latitude: 21, longitude: 105 }], { x: 10, y: 10, w: 80, h: 40 }),
    ).toEqual([{ x: 50, y: 30 }]);
  });
});
