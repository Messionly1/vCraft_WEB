const internalOrigin = 'https://vcraft.invalid';

export function safeReturnTo(raw: string | null | undefined): string | null {
  if (!raw?.startsWith('/') || raw.startsWith('//') || /[\\\t\r\n]/.test(raw)) return null;

  try {
    const url = new URL(raw, internalOrigin);
    const path = decodeURIComponent(url.pathname);
    if (
      url.origin !== internalOrigin ||
      path.startsWith('//') ||
      path.includes('\\') ||
      /^\/(?:dang-nhap(?:\/|$)|dang-ky)/i.test(path)
    )
      return null;
    return raw;
  } catch {
    return null;
  }
}
