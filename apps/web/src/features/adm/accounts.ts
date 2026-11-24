import { parsePageParam } from '../../shared/ui/pageRange';

export const roleLabels = { ALL: 'Tất cả', BUYER: 'Người mua', ARTISAN: 'Nghệ nhân' };
export const statusLabels = { ALL: 'Tất cả', ACTIVE: 'Hoạt động', LOCKED: 'Bị khóa' };

export function parseAccountsQuery(params: URLSearchParams) {
  const role = params.get('role');
  const status = params.get('status');
  const page = parsePageParam(params.get('page'));
  return {
    role: role === 'BUYER' || role === 'ARTISAN' ? role : 'ALL',
    status: status === 'ACTIVE' || status === 'LOCKED' ? status : 'ALL',
    q: (params.get('q') ?? '').slice(0, 100),
    page: Number.isSafeInteger(page) ? page : 1,
  } as const;
}

export function validateAccountReason(action: 'lock' | 'unlock', value: string) {
  const length = value.trim().length;
  if (action === 'lock' && length < 10) return 'Vui lòng nhập lý do (ít nhất 10 ký tự).';
  if (length > 500) return 'Vui lòng nhập tối đa 500 ký tự.';
}
