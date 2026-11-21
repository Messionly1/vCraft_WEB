export function normalizeProductName(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/\p{M}/gu, '')
      // Ghép lại ký tự còn lại để không vượt độ dài cột (ví dụ âm tiết Hangul).
      .normalize('NFC')
      .replace(/đ/g, 'd')
      .replace(/\s+/g, ' ')
      .trim()
  );
}

export function normalizeProductSearchWords(query: string): string[] {
  const normalized = normalizeProductName(query);
  return normalized ? [...new Set(normalized.split(' '))].sort() : [];
}
