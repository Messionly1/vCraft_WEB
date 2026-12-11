import { describe, expect, it } from 'vitest';
import { sealLines } from './stampSeal';

describe('sealLines', () => {
  it('carves short text on one line and longer text on two', () => {
    expect(sealLines('Duyệt')).toEqual(['Duyệt']);
    expect(sealLines('Đã duyệt')).toEqual(['Đã', 'duyệt']);
    expect(sealLines('  Đã  chốt báo giá ')).toEqual(['Đã chốt', 'báo giá']);
  });
});
