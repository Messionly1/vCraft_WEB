import { describe, expect, it } from 'vitest';
import type { Schemas } from '../../../shared/api/client';
import { certificateCaption, directionsUrl, showroomSections, splitLead } from './sections';

const empty = {
  artisans: [],
  certificates: [],
  gallery: [],
  featuredProducts: [],
  products: [],
  recentBatches: [],
} as unknown as Schemas['ShowroomPublic'];

describe('showroomSections', () => {
  it('keeps story and contact even when every list is empty', () => {
    expect(showroomSections(empty).map(({ id }) => id)).toEqual(['cau-chuyen', 'lien-he']);
  });

  it('adds blocks that have content, in page order', () => {
    const showroom = {
      ...empty,
      gallery: [{}],
      products: [{}],
      artisans: [{}],
    } as unknown as Schemas['ShowroomPublic'];
    expect(showroomSections(showroom).map(({ id }) => id)).toEqual([
      'cau-chuyen',
      'nghe-nhan',
      'thu-vien-anh',
      'san-pham',
      'lien-he',
    ]);
  });
});

describe('splitLead', () => {
  it('splits on the first blank line', () => {
    expect(splitLead('Một.\n\nHai.\n\nBa.')).toEqual({ lead: 'Một.', rest: 'Hai.\n\nBa.' });
  });

  it('keeps a single paragraph as the lead', () => {
    expect(splitLead('  Một dòng\nvẫn một đoạn  ')).toEqual({
      lead: 'Một dòng\nvẫn một đoạn',
      rest: '',
    });
  });
});

describe('helpers', () => {
  it('builds an OSM directions link', () => {
    expect(directionsUrl(20.9, 105.6)).toBe(
      'https://www.openstreetmap.org/directions?to=20.9%2C105.6#map=17/20.9/105.6',
    );
  });

  it('joins certificate parts that exist', () => {
    expect(
      certificateCaption({
        id: 'x',
        name: 'OCOP 4 sao',
        issuedYear: 2024,
      } as Schemas['Certificate']),
    ).toBe('OCOP 4 sao · 2024');
  });
});
