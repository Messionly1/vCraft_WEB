import { describe, expect, it } from 'vitest';
import { inkScene } from './stageInk';

describe('inkScene', () => {
  it('maps the seeded process stages', () => {
    expect(
      [
        'Chọn tre / nứa',
        'Chẻ & vót nan',
        'Phơi / sấy nan',
        'Khoan lỗ, xâu chốt, ghép khung',
        'Bồi giấy / vải',
        'Vẽ / in hoa văn',
        'Hoàn thiện',
        'Kiểm phẩm',
        'Thành phẩm',
      ].map(inkScene),
    ).toEqual(['bamboo', 'split', 'dry', 'drill', 'paper', 'paint', 'finish', 'inspect', 'done']);
  });

  it('falls back to the finishing scene for unknown names', () => {
    expect(inkScene('Công đoạn riêng của hộ')).toBe('finish');
  });
});
