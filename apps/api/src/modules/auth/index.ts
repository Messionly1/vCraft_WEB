import { evictSessions } from '../../shared/auth/session-cache';
import { deleteUserSessions } from './auth.repository';

export async function revokeSessions(userId: string, exceptSessionId?: string): Promise<void> {
  const ids = await deleteUserSessions(userId, exceptSessionId);
  await evictSessions(ids, userId);
}

export async function invalidateUserSnapshot(userId: string): Promise<void> {
  await evictSessions([], userId);
}
