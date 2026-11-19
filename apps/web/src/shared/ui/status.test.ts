// Bảng nhãn trạng thái phải phủ ĐỦ giá trị enum trong hợp đồng (đọc thẳng openapi.yaml), để khi hợp đồng
// thêm trạng thái mà web quên thêm nhãn thì test đỏ.
import { describe, expect, it } from 'vitest';
import openapi from '../../../../../docs/contracts/openapi.yaml?raw';
import { STATUS, statusInfo, TONE_CLASSES, type StatusInfo } from './status';

function contractEnum(schema: string): string[] {
  const m = openapi.match(
    new RegExp(`^ {4}${schema}: \\{type: string, enum: \\[([^\\]]+)\\]\\}`, 'm'),
  );
  if (!m) throw new Error(`Không thấy enum ${schema} trong openapi.yaml`);
  return m[1]!.split(',').map((s) => s.trim());
}

const KIND_TO_SCHEMA = {
  quoteRequest: 'QuoteRequestStatus',
  bid: 'BidStatus',
  allotment: 'AllotmentStatus',
  product: 'ProductStatus',
  batch: 'BatchStatus',
  showroom: 'ShowroomStatus',
  artisanProfile: 'ArtisanProfileStatus',
  account: 'AccountStatus',
  news: 'NewsStatus',
} as const satisfies Record<keyof typeof STATUS, string>;

describe('STATUS', () => {
  it.each(Object.entries(KIND_TO_SCHEMA))('%s khớp đúng enum %s của hợp đồng', (kind, schema) => {
    const keys = Object.keys(STATUS[kind as keyof typeof STATUS]).sort();
    expect(keys).toEqual(contractEnum(schema).sort());
  });

  it('mọi nhãn khác rỗng và mọi tông đều có class', () => {
    for (const table of Object.values(STATUS) as Record<string, StatusInfo>[]) {
      for (const info of Object.values(table)) {
        expect(info.label.trim()).not.toBe('');
        expect(TONE_CLASSES[info.tone]).toBeTruthy();
      }
    }
  });

  it('trạng thái lạ hiện nguyên văn, tông neutral', () => {
    expect(statusInfo('batch', 'ARCHIVED')).toEqual({ label: 'ARCHIVED', tone: 'neutral' });
    expect(statusInfo('batch', 'COMPLETED')).toEqual({ label: 'Hoàn thành', tone: 'success' });
  });
});
