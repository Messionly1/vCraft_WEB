import { describe, expect, it } from 'vitest';
import { pageRange, parsePageParam, totalPages } from './pageRange';

describe('totalPages', () => {
  it('làm tròn lên, tối thiểu 1 trang', () => {
    expect(totalPages(0, 24)).toBe(1);
    expect(totalPages(24, 24)).toBe(1);
    expect(totalPages(25, 24)).toBe(2);
    expect(totalPages(300, 24)).toBe(13);
  });
});

describe('pageRange', () => {
  it('ít trang thì hiện đủ', () => {
    expect(pageRange(1, 1)).toEqual([1]);
    expect(pageRange(3, 7)).toEqual([1, 2, 3, 4, 5, 6, 7]);
  });

  it('nhiều trang thì lược bớt, luôn có trang đầu, cuối, hiện tại và hai bên', () => {
    expect(pageRange(1, 12)).toEqual([1, 2, 3, 4, 5, 'gap', 12]);
    expect(pageRange(4, 12)).toEqual([1, 2, 3, 4, 5, 'gap', 12]);
    expect(pageRange(6, 12)).toEqual([1, 'gap', 5, 6, 7, 'gap', 12]);
    expect(pageRange(9, 12)).toEqual([1, 'gap', 8, 9, 10, 11, 12]);
    expect(pageRange(12, 12)).toEqual([1, 'gap', 8, 9, 10, 11, 12]);
  });

  it('số phần tử không đổi khi chuyển trang (thanh phân trang không nhảy)', () => {
    for (let p = 1; p <= 30; p++) expect(pageRange(p, 30)).toHaveLength(7);
  });

  it('trang ngoài khoảng được kẹp lại', () => {
    expect(pageRange(99, 12)).toEqual(pageRange(12, 12));
    expect(pageRange(0, 12)).toEqual(pageRange(1, 12));
  });
});

describe('parsePageParam', () => {
  it('giá trị sai hoặc thiếu thành trang 1', () => {
    expect(parsePageParam(null)).toBe(1);
    expect(parsePageParam('')).toBe(1);
    expect(parsePageParam('abc')).toBe(1);
    expect(parsePageParam('0')).toBe(1);
    expect(parsePageParam('-2')).toBe(1);
    expect(parsePageParam('2.5')).toBe(1);
    expect(parsePageParam('3')).toBe(3);
  });
});
