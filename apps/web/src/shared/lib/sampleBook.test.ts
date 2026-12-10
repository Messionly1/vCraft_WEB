import { describe, expect, it } from 'vitest';
import { BOOK_MAX, addTo, bookSummary, parseBook, type Sample } from './sampleBook';

const sample = (n: number, extra: Partial<Sample> = {}): Sample => ({
  id: `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`,
  name: `Quạt ${n}`,
  showroom: 'Xưởng quạt Hòa An',
  price: 45000,
  category: 'Quạt giấy',
  image: null,
  ...extra,
});

describe('sample book', () => {
  it('parses a stored book and drops bad or repeated entries', () => {
    const raw = JSON.stringify([sample(1), sample(1), { id: 'x' }, sample(2), null]);
    expect(parseBook(raw).map((s) => s.name)).toEqual(['Quạt 1', 'Quạt 2']);
    expect(parseBook('not json')).toEqual([]);
    expect(parseBook('{"a":1}')).toEqual([]);
    expect(parseBook(null)).toEqual([]);
  });

  it(`holds at most ${BOOK_MAX} samples and no duplicates`, () => {
    let book: Sample[] = [];
    for (let n = 1; n <= BOOK_MAX; n += 1) book = addTo(book, sample(n)).book;
    expect(book).toHaveLength(BOOK_MAX);
    expect(addTo(book, sample(99)).result).toBe('full');
    expect(addTo([sample(1)], sample(1)).result).toBe('present');
    expect(addTo([], sample(1)).result).toBe('added');
  });

  it('writes an RFQ description that lists every sample with its link', () => {
    const text = bookSummary([sample(1), sample(2, { price: null })], 'https://vcraft.vn');
    expect(text).toContain('Đặt sỉ theo sổ mẫu (2 mẫu)');
    expect(text).toContain('1. Quạt 1 · Xưởng quạt Hòa An · giá tham khảo');
    expect(text).toContain(`https://vcraft.vn/san-pham/${sample(2).id}`);
    expect(text).not.toContain('2. Quạt 2 · Xưởng quạt Hòa An · giá');
    expect(text.length).toBeLessThanOrEqual(5000);
  });
});
