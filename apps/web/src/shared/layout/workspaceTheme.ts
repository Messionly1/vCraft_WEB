// Dải đầu trang của các khu làm việc (05-ui-spec §2.5): bàn xưởng cho nghệ nhân, quầy buôn cho
// người mua sỉ, xà đình cho quản trị. Trang dùng chung (hồ sơ, thông báo) lấy dải theo vai trò.
import type { ArtTheme } from '../ui/themes/ThemedHero';

export type WorkspaceTheme = Extract<ArtTheme, 'xuong' | 'muasi' | 'dinh'>;

const BY_ROLE: Record<string, WorkspaceTheme> = {
  ARTISAN: 'xuong',
  BUYER: 'muasi',
  ADMIN: 'dinh',
};

const BY_AREA: [prefix: string, theme: WorkspaceTheme][] = [
  ['/xuong', 'xuong'],
  ['/mua-si', 'muasi'],
  ['/quan-tri', 'dinh'],
];

const SHARED = ['/tai-khoan', '/thong-bao'];

function under(pathname: string, prefix: string) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
}

export function workspaceTheme(
  pathname: string,
  role: string | undefined,
): WorkspaceTheme | undefined {
  for (const [prefix, theme] of BY_AREA) if (under(pathname, prefix)) return theme;
  if (role && SHARED.some((prefix) => under(pathname, prefix))) return BY_ROLE[role];
  return undefined;
}
