import { z } from 'zod';
import { redis } from '../redis/client';

export const ACCESS_LIFETIME_SECONDS = 900;
const sessionKey = (id: string) => `auth:session:${id}`;
const userKey = (id: string) => `auth:user:${id}`;

// Compose runs one API process, which remembers failed DELs. In a multi-process deployment
// another process could accept the stale key for the remaining JWT lifetime (15 min).
const revoked = new Map<string, number>();

function pruneRevocations(now: number): void {
  // Insertion order is expiry order. Reinsert renewed entries at the end.
  for (const [id, until] of revoked) {
    if (until > now) break;
    revoked.delete(id);
  }
}

export function isLocallyRevoked(id: string): boolean {
  pruneRevocations(Date.now());
  return revoked.has(id);
}

// Discard in-flight DB reads that could otherwise refill a key after its DEL.
let generation = 0;
export const cacheGeneration = () => generation;

export async function cachedSessionOwner(id: string): Promise<string | null> {
  try {
    return await redis.get(sessionKey(id));
  } catch {
    return null;
  }
}

export async function cacheSession(
  session: { id: string; userId: string; expiresAt: Date },
  observedGeneration: number,
): Promise<void> {
  const ttl = Math.floor((session.expiresAt.getTime() - Date.now()) / 1000);
  if (observedGeneration !== generation || ttl <= 0 || isLocallyRevoked(session.id)) return;
  try {
    await redis.set(sessionKey(session.id), session.userId, 'EX', ttl);
  } catch {
    // The next request can use PostgreSQL.
  }
}

const snapshotSchema = z.object({
  role: z.enum(['ADMIN', 'ARTISAN', 'BUYER']),
  status: z.enum(['ACTIVE', 'LOCKED']),
  lockReason: z.string().nullable(),
  profileStatus: z.enum(['PENDING', 'APPROVED', 'REJECTED']).nullable(),
  mustChangePassword: z.boolean(),
  showroomId: z.uuid().nullable(),
});
type Snapshot = z.infer<typeof snapshotSchema>;

export async function cachedSnapshot(id: string): Promise<Snapshot | null> {
  try {
    const value = await redis.get(userKey(id));
    return value === null ? null : snapshotSchema.parse(JSON.parse(value));
  } catch {
    return null;
  }
}

export async function cacheSnapshot(id: string, snapshot: Snapshot, observedGeneration: number) {
  if (observedGeneration !== generation) return;
  try {
    await redis.set(userKey(id), JSON.stringify(snapshot), 'EX', 60);
  } catch {
    // The database snapshot still serves this request.
  }
}

export async function evictSessions(ids: string[], userId?: string): Promise<void> {
  generation++;
  const keys = ids.map(sessionKey);
  if (userId !== undefined) keys.push(userKey(userId));
  if (!keys.length) return;
  try {
    await redis.del(...keys);
  } catch {
    const now = Date.now();
    pruneRevocations(now);
    for (const id of ids) {
      revoked.delete(id);
      revoked.set(id, now + ACCESS_LIFETIME_SECONDS * 1000);
    }
  }
}
