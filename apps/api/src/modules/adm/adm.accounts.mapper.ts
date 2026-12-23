import type { Schema } from '../../contract';
import type { UserAdminRow } from './adm.accounts.repository';

export function toUserAdminItem(row: UserAdminRow): Schema<'UserAdminItem'> {
  const { id, email, displayName, role, status, createdAt } = row;
  const item: Schema<'UserAdminItem'> = {
    id,
    email,
    displayName,
    role,
    status,
    createdAt: createdAt.toISOString(),
  };
  if (role === 'ARTISAN' && row.artisanProfile)
    item.artisanProfileStatus = row.artisanProfile.status;
  if (row.lockReason) item.lockReason = row.lockReason;
  return item;
}
