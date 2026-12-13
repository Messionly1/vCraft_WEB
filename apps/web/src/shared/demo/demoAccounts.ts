// Tài khoản demo sau khi seed (README "Tài khoản demo sau khi seed", docs/07-demo-script.md).
// Chỉ dùng cho bảng đổi vai khi chạy bản demo: mật khẩu KHÔNG nằm trong mã, lấy từ biến môi trường lúc build.

export type DemoAccount = {
  key: string;
  label: string;
  /** Short line under the label: who this is in the demo script */
  note: string;
  email: string | null;
  admin?: boolean;
};

export const DEMO_ACCOUNTS: DemoAccount[] = [
  { key: 'guest', label: 'Khách', note: 'Chưa đăng nhập', email: null },
  { key: 'buyer', label: 'Người mua', note: 'buyer1', email: 'buyer1@demo.vcraft.vn' },
  { key: 'buyer2', label: 'Người mua 2', note: 'buyer2 (K5)', email: 'buyer2@demo.vcraft.vn' },
  {
    key: 'artisan',
    label: 'Hộ A',
    note: 'Quạt Chàng Sơn, có lô K2',
    email: 'quat-chang-son@demo.vcraft.vn',
  },
  { key: 'artisan2', label: 'Hộ B', note: 'Quạt Tú Tâm', email: 'quat-tu-tam@demo.vcraft.vn' },
  { key: 'pending', label: 'Hộ chờ duyệt', note: 'K1', email: 'artisan-cho1@demo.vcraft.vn' },
  { key: 'admin', label: 'Quản trị', note: 'admin1', email: 'admin1@vcraft.local', admin: true },
];

export type DemoPasswords = { member?: string; admin?: string };

/** Passwords from the build env; no member password means the panel is off. */
export function demoPasswords(
  env: Record<string, string | boolean | undefined>,
): DemoPasswords | null {
  const member = typeof env.VITE_DEMO_PASSWORD === 'string' ? env.VITE_DEMO_PASSWORD : '';
  if (!member) return null;
  const admin =
    typeof env.VITE_DEMO_ADMIN_PASSWORD === 'string' ? env.VITE_DEMO_ADMIN_PASSWORD : '';
  return { member, admin: admin || undefined };
}

/** Accounts the panel can sign in with: the admin only when its password is configured. */
export function usableAccounts(passwords: DemoPasswords): DemoAccount[] {
  return DEMO_ACCOUNTS.filter((account) => !account.admin || Boolean(passwords.admin));
}

/** True while the user is typing in a field: shortcuts must not fire (a switch reloads the page). */
export function isTypingTarget(target: EventTarget | null): boolean {
  if (!target || typeof (target as Element).closest !== 'function') return false;
  return Boolean(
    (target as Element).closest(
      'input, textarea, select, [contenteditable]:not([contenteditable="false"])',
    ),
  );
}

/** Alt+1 … Alt+7 picks the n-th usable account. */
export function accountForKey(
  event: { altKey: boolean; ctrlKey: boolean; metaKey: boolean; key: string },
  accounts: DemoAccount[],
) {
  if (!event.altKey || event.ctrlKey || event.metaKey) return undefined;
  const index = Number(event.key) - 1;
  return Number.isInteger(index) && index >= 0 ? accounts[index] : undefined;
}
