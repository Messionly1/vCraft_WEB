import { describe, expect, it, vi } from 'vitest';
import { ApiError } from '../api/client';
import { errorMessage, isNetworkError, isUnexpectedError } from './ErrorBanner';

describe('errorMessage', () => {
  it('ApiError hiện thông điệp tiếng Việt của máy chủ', () => {
    expect(
      errorMessage(new ApiError(404, 'ERR-SYS-01', 'Không tìm thấy nội dung bạn yêu cầu.')),
    ).toBe('Không tìm thấy nội dung bạn yêu cầu.');
  });

  it.each(['Failed to fetch', 'NetworkError when attempting to fetch resource.', 'Load failed'])(
    'lỗi mạng của trình duyệt ("%s") → câu báo mất kết nối',
    (message) => {
      expect(isNetworkError(new TypeError(message))).toBe(true);
      expect(errorMessage(new TypeError(message))).toMatch(/Không kết nối được máy chủ/);
    },
  );

  it('TypeError do lỗi lập trình KHÔNG bị coi là lỗi mạng, và errorMessage không tự ghi console', () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const bug = new TypeError("Cannot read properties of undefined (reading 'items')");
    expect(isNetworkError(bug)).toBe(false);
    expect(isUnexpectedError(bug)).toBe(true);
    expect(errorMessage(bug)).toBe('Đã có lỗi xảy ra. Vui lòng thử lại.');
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('ApiError và lỗi mạng không bị coi là lỗi lập trình', () => {
    expect(isUnexpectedError(new ApiError(500, 'ERR-SYS-03', 'x'))).toBe(false);
    expect(isUnexpectedError(new TypeError('Failed to fetch'))).toBe(false);
  });
});
