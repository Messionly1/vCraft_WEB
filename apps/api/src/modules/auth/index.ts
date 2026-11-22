import { evictSessions } from '../../shared/auth/session-cache';
import { deleteUserSessions } from './auth.repository';

export async function revokeSessions(userId: string, exceptSessionId?: string): Promise<void> {
  const ids = await deleteUserSessions(userId, exceptSessionId);
  await evictSessions(ids, userId);
}

export async function invalidateUserSnapshot(userId: string): Promise<void> {
  await evictSessions([], userId);
}

// Used by ADM.registerArtisan, which creates the account inside its own transaction (FR-ADM-01).
export { authErrors } from './auth.errors';
export { clientInfo, sendSession } from './auth.controller';
export { isDuplicateEmail } from './auth.repository';
export { email as emailInput, passwordPolicy } from './auth.schemas';
export { hashPassword, startSession, type ClientInfo, type StartedSession } from './auth.service';
