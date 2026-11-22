import { describe, expect, it } from 'vitest';
import { ApiError } from './client';
import { fieldErrors } from './formErrors';

describe('field errors from API responses', () => {
  it('uses the first error per visible form field, including nested image fields', () => {
    const error = new ApiError(400, 'ERR-PROD-01', 'Thông tin chưa hợp lệ.', {
      fields: [
        { field: 'images[0].alt', code: 'too_big', message: 'Mô tả ảnh quá dài.' },
        { field: 'images[1].mediaId', code: 'invalid_format', message: 'Ảnh không hợp lệ.' },
        { field: 'referencePrice', code: 'too_small', message: 'Giá phải lớn hơn 0.' },
      ],
    });
    expect(fieldErrors(error)).toEqual({
      images: 'Mô tả ảnh quá dài.',
      referencePrice: 'Giá phải lớn hơn 0.',
    });
  });

  it('leaves network errors and conflicts for the page banner', () => {
    expect(fieldErrors(new TypeError('Offline'))).toEqual({});
    expect(
      fieldErrors(
        new ApiError(409, 'ERR-SYS-04', 'Dữ liệu đã thay đổi.', {
          currentVersion: 2,
        }),
      ),
    ).toEqual({});
  });
});
