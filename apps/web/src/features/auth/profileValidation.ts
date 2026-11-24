// Kiểm tra phía web cho SCR-16 (FR-AUTH-07, FR-AUTH-08). Máy chủ vẫn kiểm tra lại.
import type { Schemas } from '../../shared/api/client';

export type ProfileErrors = Partial<Record<'displayName' | 'phone', string>>;
export type PasswordErrors = Partial<Record<'currentPassword' | 'newPassword' | 'confirm', string>>;

export const PASSWORD_POLICY = 'Mật khẩu cần 8–72 ký tự, gồm cả chữ và số.';

export function validateProfile(
  input: Schemas['UpdateMeInput'],
  role: Schemas['Role'],
): ProfileErrors {
  const errors: ProfileErrors = {};
  const name = input.displayName.trim();
  if (name.length < 2 || name.length > 60) {
    errors.displayName = 'Tên hiển thị cần từ 2 đến 60 ký tự.';
  }
  const phone = input.phone?.trim() ?? '';
  if (phone && !/^0[0-9]{9}$/.test(phone)) {
    errors.phone = 'Số điện thoại cần có 10 chữ số, bắt đầu bằng số 0.';
  } else if (!phone && role === 'ARTISAN') {
    errors.phone = 'Nghệ nhân cần có số điện thoại liên hệ.';
  }
  return errors;
}

export function validatePassword(input: {
  currentPassword: string;
  newPassword: string;
  confirm: string;
}): PasswordErrors {
  const errors: PasswordErrors = {};
  if (!input.currentPassword || input.currentPassword.length > 72) {
    errors.currentPassword = 'Vui lòng nhập mật khẩu hiện tại.';
  }
  const next = input.newPassword;
  if (next.length < 8 || next.length > 72 || !/\p{L}/u.test(next) || !/[0-9]/.test(next)) {
    errors.newPassword = PASSWORD_POLICY;
  } else if (next === input.currentPassword) {
    errors.newPassword = 'Mật khẩu mới phải khác mật khẩu hiện tại.';
  }
  if (input.confirm !== next) errors.confirm = 'Mật khẩu nhập lại không khớp.';
  return errors;
}
