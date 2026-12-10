// TASK-ADM-05: list, lock (A6) and unlock (A7) Buyer / Artisan accounts (FR-ADM-08 … 10).
import type { Schema } from '../../contract';
import { lockRow, withTx } from '../../shared/db/tx';
import { PAGE_SIZE, skipTake, toPage } from '../../shared/http/pagination';
import { sysErrors } from '../../shared/http/sys.errors';
import { invalidate, invalidatePrefix } from '../../shared/redis/cache';
import { revokeSessions } from '../auth';
import { withdrawAllForLockedArtisan } from '../bid';
import { admErrors } from './adm.errors';
import { toUserAdminItem } from './adm.accounts.mapper';
import * as repo from './adm.accounts.repository';
import type { ListUsersQuery } from './adm.accounts.schemas';
import { audit } from './index';

export async function listUsers(query: ListUsersQuery) {
  const { skip, take } = skipTake(query.page, PAGE_SIZE.admin);
  const { rows, total } = await repo.listUsers(query, skip, take);
  return toPage(rows.map(toUserAdminItem), total, query.page, take);
}

type Target = NonNullable<Awaited<ReturnType<typeof repo.findUser>>>;

/** Locks the User row first (lock order User → R, design §5) and checks the target. */
async function lockTarget(tx: Parameters<typeof repo.findUser>[0], id: string): Promise<Target> {
  if (!(await lockRow(tx, 'User', id))) throw sysErrors.create('ERR-SYS-01');
  const user = await repo.findUser(tx, id);
  if (!user) throw sysErrors.create('ERR-SYS-01');
  if (user.role === 'ADMIN') throw admErrors.create('ERR-ADM-10');
  return user;
}

/**
 * Public pages of an Artisan read owner status in their queries; drop the cached copies so the
 * workshop disappears / reappears at once instead of after the 30 s TTL (FR-ADM-09 (4), FR-ADM-10).
 */
async function invalidatePublicCaches(user: Target): Promise<void> {
  if (user.role !== 'ARTISAN') return;
  await Promise.all([
    invalidate(
      'cache:map:pins',
      'cache:home:public',
      ...(user.showroom?.slug ? [`cache:showroom:${user.showroom.slug}`] : []),
    ),
    invalidatePrefix('cache:showrooms:'),
    invalidatePrefix('cache:products:'),
    invalidatePrefix('cache:product:'),
    invalidatePrefix('cache:trace:'),
    // Locking withdraws the Artisan's Submitted bids, so Guest RFQ pages show a stale bidCount.
    invalidatePrefix('cache:rfq:guest:'),
  ]);
}

/** A6. Callback is retry-safe: DB writes only; sessions and caches are handled after commit. */
export async function lockUser(
  actorId: string,
  id: string,
  reason: string,
): Promise<Schema<'UserAdminItem'>> {
  const user = await withTx(async (tx) => {
    const target = await lockTarget(tx, id);
    if (target.status === 'LOCKED') throw admErrors.create('ERR-ADM-09');
    const locked = await repo.setLocked(tx, id, actorId, reason);
    // ST-14 variant: Submitted bids → Withdrawn inside this transaction (FR-BID-12, NTF-04).
    if (target.role === 'ARTISAN') await withdrawAllForLockedArtisan(tx, id);
    await audit(tx, {
      actorId,
      action: 'ACCOUNT_LOCK',
      targetType: 'USER',
      targetId: id,
      targetLabel: target.email,
      reason,
    });
    return locked;
  });
  // The LOCKED status already blocks every request once the snapshot is evicted (authenticate step 3);
  // revokeSessions deletes the rows and evicts sessions + snapshot.
  await revokeSessions(id);
  await invalidatePublicCaches(user);
  return toUserAdminItem(user);
}

/** A7. Bids withdrawn by the lock are not restored (AS-SRS-12). */
export async function unlockUser(
  actorId: string,
  id: string,
  note: string | undefined,
): Promise<Schema<'UserAdminItem'>> {
  const user = await withTx(async (tx) => {
    const target = await lockTarget(tx, id);
    if (target.status !== 'LOCKED') throw admErrors.create('ERR-ADM-09');
    const active = await repo.setActive(tx, id);
    await audit(tx, {
      actorId,
      action: 'ACCOUNT_UNLOCK',
      targetType: 'USER',
      targetId: id,
      targetLabel: target.email,
      ...(note && { reason: note }),
    });
    return active;
  });
  await revokeSessions(id);
  await invalidatePublicCaches(user);
  return toUserAdminItem(user);
}
