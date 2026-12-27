import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../shared/api/client';
import { readinessRibs, readinessVerdict } from './readiness';

const base = {
  name: 'Xưởng A',
  artisans: [],
  certificates: [],
  gallery: [],
  categories: [],
  stages: [],
  openingHours: [],
  featuredProductIds: [],
  missingForPublish: ['story', 'location'],
} as unknown as Schemas['MyShowroom'];

describe('showroom readiness fan', () => {
  it('takes the required ribs from missingForPublish and puts them first', () => {
    const ribs = readinessRibs(base);
    expect(ribs).toHaveLength(12);
    expect(ribs.slice(0, 5).every((rib) => rib.required)).toBe(true);
    expect(ribs.filter((rib) => rib.required && !rib.done).map((rib) => rib.id)).toEqual([
      'story',
      'location',
    ]);
    expect(readinessVerdict(ribs)).toBe('Còn 2 mục bắt buộc trước khi công khai');
  });

  it('counts the recommended ribs once the required ones are in', () => {
    const ribs = readinessRibs({
      ...base,
      missingForPublish: [],
      familyHistory: 'Ba đời',
      gallery: [{}, {}, {}],
      openingHours: [{}],
    } as unknown as Schemas['MyShowroom']);
    expect(ribs.filter((rib) => rib.done)).toHaveLength(8);
    expect(readinessVerdict(ribs)).toBe('Đủ để công khai. Thêm 4 mục nữa để khách tin hơn');
    expect(readinessVerdict(ribs.map((rib) => ({ ...rib, done: true })))).toMatch(/đầy đủ/);
  });
});
