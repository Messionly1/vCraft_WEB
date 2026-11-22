import type { Schemas } from '../../shared/api/client';

export const stepFields = [
  ['email', 'password'],
  ['ownerName', 'nationalId', 'phone', 'workshopAddress'],
  ['workshopImages', 'certificateImages'],
] as const;
export type Field = (typeof stepFields)[number][number];
export type ImageField = (typeof stepFields)[2][number];
export type TextField = Exclude<Field, ImageField>;
export type FieldErrors = Partial<Record<Field, string>>;

export const labels: Record<Field, string> = {
  email: 'Email',
  password: 'Mật khẩu',
  ownerName: 'Tên chủ hộ',
  nationalId: 'Số CCCD',
  phone: 'Số điện thoại',
  workshopAddress: 'Địa chỉ xưởng',
  workshopImages: 'Ảnh xưởng',
  certificateImages: 'Giấy chứng nhận',
};

export function validateText(field: TextField, input: string): string | undefined {
  const value = field === 'password' ? input : input.trim();
  switch (field) {
    case 'email':
      if (value.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value))
        return 'Vui lòng nhập địa chỉ email hợp lệ.';
      break;
    case 'password':
      if (value.length < 8 || value.length > 72 || !/\p{L}/u.test(value) || !/[0-9]/.test(value))
        return 'Mật khẩu cần 8–72 ký tự, gồm cả chữ và số.';
      break;
    case 'ownerName':
      if (value.length < 2 || value.length > 80) return 'Tên chủ hộ phải có từ 2 đến 80 ký tự.';
      break;
    case 'nationalId':
      if (!/^[0-9]{12}$/.test(value)) return 'Số CCCD phải gồm đúng 12 chữ số.';
      break;
    case 'phone':
      if (!/^0[0-9]{9}$/.test(value)) return 'Số điện thoại phải gồm 10 chữ số, bắt đầu bằng 0.';
      break;
    case 'workshopAddress':
      if (value.length < 10 || value.length > 200)
        return 'Địa chỉ xưởng phải có từ 10 đến 200 ký tự.';
  }
}

export const imageTypes = ['image/jpeg', 'image/png', 'image/webp'];
export function matchesImageHeader(type: string, bytes: Uint8Array) {
  const startsWith = (signature: number[]) =>
    signature.every((byte, index) => bytes[index] === byte);
  if (type === 'image/jpeg') return startsWith([0xff, 0xd8, 0xff]);
  if (type === 'image/png') return startsWith([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]);
  return (
    type === 'image/webp' &&
    String.fromCharCode(...bytes.slice(0, 4)) === 'RIFF' &&
    String.fromCharCode(...bytes.slice(8, 12)) === 'WEBP'
  );
}
export function validateImages(
  field: ImageField,
  files: readonly Pick<File, 'type' | 'size' | 'name'>[],
) {
  if (field === 'workshopImages' && files.length === 0) return 'Cần ít nhất 1 ảnh xưởng.';
  if (files.length > 5) return `${labels[field]} chỉ được chọn tối đa 5 ảnh.`;
  for (const file of files) {
    if (!imageTypes.includes(file.type))
      return `Tệp ${file.name} không đúng định dạng. Chỉ nhận JPG, PNG, WebP.`;
    if (file.size > 10 * 1024 * 1024) return `Tệp ${file.name} vượt quá 10 MB.`;
  }
}

export function firstErrorStep(errors: FieldErrors) {
  return stepFields.findIndex((fields) => fields.some((field) => errors[field]));
}

const codeFields: Record<string, Field> = {
  'ERR-AUTH-04': 'email',
  'ERR-AUTH-05': 'password',
  'ERR-ADM-02': 'nationalId',
  'ERR-ADM-03': 'nationalId',
  'ERR-ADM-04': 'nationalId',
  'ERR-ADM-05': 'workshopImages',
};

export function mapServerFields(error: Schemas['Error']): FieldErrors {
  const errors: FieldErrors = {};
  for (const { field: path, message } of error.details?.fields ?? []) {
    const field = stepFields
      .flat()
      .find((name) => name === path || path.startsWith(name + '[') || path.startsWith(name + '.'));
    if (field) errors[field] ??= message;
  }
  const fallback = codeFields[error.code];
  if (fallback) errors[fallback] ??= error.message;
  return errors;
}
