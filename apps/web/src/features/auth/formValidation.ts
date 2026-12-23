import { ApiError, type Schemas } from '../../shared/api/client';

export type AuthMode = 'login' | 'register';
export type Field = keyof Schemas['RegisterBuyerInput'];
export type FieldErrors = Partial<Record<Field, string>>;
export interface FormError {
  message: string;
  fields: FieldErrors;
}

const invalidFields = 'Thông tin chưa hợp lệ. Vui lòng kiểm tra các trường được đánh dấu.';
const passwordPolicy = 'Mật khẩu cần 8–72 ký tự, gồm cả chữ và số.';

export function validate(mode: AuthMode, input: Schemas['RegisterBuyerInput']): FormError | null {
  const fields: FieldErrors = {};
  if (input.email.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(input.email)) {
    fields.email = 'Vui lòng nhập địa chỉ email hợp lệ (tối đa 254 ký tự).';
  }
  if (mode === 'register') {
    if (
      input.password.length < 8 ||
      input.password.length > 72 ||
      !/\p{L}/u.test(input.password) ||
      !/[0-9]/.test(input.password)
    ) {
      fields.password = passwordPolicy;
    }
    if (input.displayName.length < 2 || input.displayName.length > 60) {
      fields.displayName = 'Tên hiển thị cần từ 2 đến 60 ký tự.';
    }
    if (input.phone && !/^0[0-9]{9}$/.test(input.phone)) {
      fields.phone = 'Số điện thoại cần có 10 chữ số, bắt đầu bằng số 0.';
    }
  } else if (!input.password.length || input.password.length > 72) {
    fields.password = 'Vui lòng nhập mật khẩu từ 1 đến 72 ký tự.';
  }
  return Object.keys(fields).length ? { message: invalidFields, fields } : null;
}

export function submissionError(error: unknown): FormError {
  if (!(error instanceof ApiError)) {
    return { message: 'Không thể kết nối đến máy chủ. Vui lòng thử lại.', fields: {} };
  }
  const fields: FieldErrors = {};
  for (const { field, message } of error.details?.fields ?? []) {
    if (field === 'email' || field === 'password' || field === 'displayName' || field === 'phone') {
      fields[field] = fields[field] ? `${fields[field]} ${message}` : message;
    }
  }
  if (error.code === 'ERR-AUTH-04') fields.email ??= error.message;
  if (error.code === 'ERR-AUTH-05') fields.password ??= error.message;
  return { message: error.message, fields };
}
