// Thanh lối tắt dưới đáy màn hình cho nghệ nhân trên điện thoại (đợt UX 38). Hàm thuần, để test.
import type { CurrentUser } from '../../shared/api/client';

/** The dock shows only in the workshop area, for an approved artisan. */
export function showWorkshopDock(
  pathname: string,
  user: Pick<CurrentUser, 'role' | 'artisanProfileStatus'> | null | undefined,
) {
  if (!user || user.role !== 'ARTISAN' || user.artisanProfileStatus !== 'APPROVED') return false;
  if (!(pathname === '/xuong' || pathname.startsWith('/xuong/'))) return false;
  // The profile-status page is for artisans still waiting; the milestone form is the dock's own target.
  return !pathname.startsWith('/xuong/ho-so') && !/\/moc\//.test(pathname);
}

/** On a batch page, "Ghi mốc" goes straight to a new milestone of that batch. */
export function batchInPath(pathname: string): string | undefined {
  const match = /^\/xuong\/lo\/([^/]+)\/?$/.exec(pathname);
  return match?.[1];
}
