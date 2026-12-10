// Font thư pháp Water Brush: chỉ tải khi trang cần (quạt 3D, tiêu đề trang chủ), không tải cho mọi trang.

/** Tải font thư pháp một lần; xong (hoặc lỗi) thì resolve. */
export function loadBrushFont(): Promise<void> {
  const id = 'vcraft-brush-font';
  const existing = document.getElementById(id) as HTMLLinkElement | null;
  if (existing?.sheet) return Promise.resolve();
  return new Promise((resolve) => {
    const link = existing ?? document.createElement('link');
    // The @font-face rules exist only once the stylesheet has loaded.
    link.addEventListener('load', () => resolve(), { once: true });
    link.addEventListener('error', () => resolve(), { once: true });
    if (!existing) {
      link.id = id;
      link.rel = 'stylesheet';
      link.href = 'https://fonts.googleapis.com/css2?family=Water+Brush&display=swap';
      document.head.appendChild(link);
    }
  });
}
