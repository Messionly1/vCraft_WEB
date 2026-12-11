import bcrypt from 'bcrypt';
import type { AccountStatus, Prisma } from '@prisma/client';
import type { Schema } from '../../contract';
import {
  ACCESS_LIFETIME_SECONDS,
  cacheGeneration,
  cacheSession,
  evictSessions,
} from '../../shared/auth/session-cache';
import { prisma } from '../../shared/db/prisma';
import * as adm from '../adm';
import { authErrors } from './auth.errors';
import { recallRotation, rememberRotation } from './auth.grace';
import { checkLoginLock, clearEmailFailures, loginKeys, recordLoginFailure } from './auth.lockout';
import { toCurrentUser, type UserForResponse } from './auth.mapper';
import * as repo from './auth.repository';
import type {
  ChangePasswordInput,
  LoginInput,
  RegisterBuyerInput,
  UpdateMeInput,
} from './auth.schemas';
import { accessToken, newRefreshToken, REFRESH_LIFETIME_MS, tokenHash } from './auth.tokens';

const DUMMY_HASH = '$2b$10$b9NEZVH4ZhPcBMqC6el4gOXzp8Ctnec37OSCAJcZ9Z/BSpW9YADx2';

export interface ClientInfo {
  userAgent?: string;
  ipAddress?: string;
}
function sessionData(token: string, client: ClientInfo): repo.NewSession {
  return {
    tokenHash: tokenHash(token),
    expiresAt: new Date(Date.now() + REFRESH_LIFETIME_MS),
    userAgent: client.userAgent?.slice(0, 300),
    ipAddress: client.ipAddress?.slice(0, 45),
  };
}

function checkAccount(user: { status: AccountStatus; lockReason: string | null }) {
  if (user.status === 'LOCKED') {
    throw authErrors.create('ERR-AUTH-08', { params: { reason: user.lockReason ?? '' } });
  }
}

function authSession(user: UserForResponse, sid: string): Schema<'AuthSession'> {
  return {
    accessToken: accessToken({ sub: user.id, sid, role: user.role }),
    expiresIn: ACCESS_LIFETIME_SECONDS,
    user: toCurrentUser(user),
  };
}

/** bcrypt cost 10 (design §4.1, NFR-06.1). Slow: call before opening a transaction. */
export function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, 10);
}

export interface StartedSession {
  /** After the transaction commits: cache the session and build the response body. */
  finish(): Promise<{ cookie: string; body: Schema<'AuthSession'> }>;
}

/**
 * Creates the session row of an account that another module creates inside `tx` (registerArtisan).
 * Call `finish()` only after commit, so Redis never points at a session that was rolled back.
 */
export async function startSession(
  tx: Prisma.TransactionClient,
  userId: string,
  client: ClientInfo,
): Promise<StartedSession> {
  const generation = cacheGeneration();
  const cookie = newRefreshToken();
  const session = await repo.createSession(userId, sessionData(cookie, client), tx);
  return {
    async finish() {
      const user = await repo.findUser(userId);
      if (!user) throw authErrors.create('ERR-AUTH-01');
      await cacheSession(session, generation);
      return { cookie, body: authSession(user, session.id) };
    },
  };
}

export async function registerBuyer(input: RegisterBuyerInput, client: ClientInfo) {
  const generation = cacheGeneration();
  const hash = await hashPassword(input.password);
  const cookie = newRefreshToken();
  try {
    const { user, session } = await repo.createBuyer(input, hash, sessionData(cookie, client));
    const body = authSession(user, session.id);
    await cacheSession(session, generation);
    return { cookie, body };
  } catch (error) {
    if (repo.isDuplicateEmail(error)) throw authErrors.create('ERR-AUTH-04');
    throw error;
  }
}

export async function login(input: LoginInput, client: ClientInfo) {
  const keys = loginKeys(input.email, client.ipAddress ?? 'unknown');
  await checkLoginLock(keys);
  const generation = cacheGeneration();
  const credentials = await repo.findCredentials(input.email);
  const valid = await bcrypt.compare(input.password, credentials?.passwordHash ?? DUMMY_HASH);
  if (!valid || !credentials) {
    await recordLoginFailure(keys);
    throw authErrors.create('ERR-AUTH-06');
  }
  await clearEmailFailures(keys);
  const cookie = newRefreshToken();
  const { user, session } = await prisma.$transaction(async (tx) => {
    const user = await repo.lockLoginUser(tx, credentials.id);
    if (!user || user.passwordHash !== credentials.passwordHash)
      throw authErrors.create('ERR-AUTH-06');
    checkAccount(user);
    return { user, session: await repo.createSession(user.id, sessionData(cookie, client), tx) };
  });
  const body = authSession(user, session.id);
  await cacheSession(session, generation);
  return { cookie, body };
}

export async function refreshSession(oldCookie: string) {
  const generation = cacheGeneration();
  const cookie = newRefreshToken();
  const now = new Date();
  const expiresAt = new Date(now.getTime() + REFRESH_LIFETIME_MS);
  const oldHash = tokenHash(oldCookie);
  const result = await prisma.$transaction(async (tx) => {
    const rotation = await repo.rotateSession(tx, oldHash, tokenHash(cookie), now, expiresAt);
    if (rotation.session) {
      checkAccount(rotation.session.user);
      // Written before COMMIT: a concurrent refresh blocked on this row lock finds it once unblocked.
      await rememberRotation(oldCookie, oldHash, cookie);
    }
    return rotation;
  });
  if (result.error === 'ERR-AUTH-01') {
    const replay = await replayRotation(oldCookie, oldHash, now, generation);
    if (replay) return replay;
  }
  // Expired rows must be committed as deleted before returning their 401.
  if (result.error) throw authErrors.create(result.error);
  const { session } = result;
  const body = authSession(session.user, session.id);
  await cacheSession(session, generation);
  return { cookie, body };
}

/** Same-cookie refresh within the grace window: hand back the winner's cookie (auth.grace.ts). */
async function replayRotation(oldCookie: string, oldHash: string, now: Date, generation: number) {
  const cookie = await recallRotation(oldCookie, oldHash);
  if (!cookie) return null;
  // Logout, lock and password change delete or lock the session, so they still end here.
  const session = await repo.findLiveSession(tokenHash(cookie), now);
  if (!session) return null;
  checkAccount(session.user);
  await cacheSession(session, generation);
  return { cookie, body: authSession(session.user, session.id) };
}

export async function logout(cookie: string) {
  const session = await repo.deleteSession(tokenHash(cookie));
  if (!session) throw authErrors.create('ERR-AUTH-01');
  await evictSessions([session.id]);
}

export async function getMe(id: string) {
  const user = await repo.findUser(id);
  if (!user) throw authErrors.create('ERR-AUTH-01');
  return toCurrentUser(user);
}

/** FR-AUTH-07. Phone omitted = unchanged; an Artisan must keep a phone number. */
export async function updateMe(id: string, input: UpdateMeInput) {
  const user = await prisma.$transaction(async (tx) => {
    const current = await repo.lockUserForUpdate(tx, id);
    if (!current) throw authErrors.create('ERR-AUTH-01');
    if (current.role === 'ARTISAN' && !(input.phone ?? current.phone)) {
      throw authErrors.create('ERR-AUTH-11', {
        details: { fields: [{ field: 'phone', code: 'required', message: 'Required' }] },
      });
    }
    return repo.updateProfile(tx, id, input);
  });
  return toCurrentUser(user);
}

/**
 * FR-AUTH-08: check the current password, store the new one, clear mustChangePassword and revoke
 * every other session (the caller's session stays). bcrypt runs outside the transaction.
 */
export async function changePassword(
  caller: { id: string; sessionId: string },
  input: ChangePasswordInput,
): Promise<void> {
  const stored = await repo.findPasswordHash(caller.id);
  if (!stored) throw authErrors.create('ERR-AUTH-01');
  if (!(await bcrypt.compare(input.currentPassword, stored.passwordHash))) {
    throw authErrors.create('ERR-AUTH-09');
  }
  if (input.newPassword === input.currentPassword) throw authErrors.create('ERR-AUTH-13');
  const hash = await hashPassword(input.newPassword);
  const revoked = await prisma.$transaction(async (tx) => {
    const user = await repo.lockUserForUpdate(tx, caller.id);
    if (!user) throw authErrors.create('ERR-AUTH-01');
    // Changed by a concurrent request since the bcrypt check: the given password is stale.
    if (user.passwordHash !== stored.passwordHash) throw authErrors.create('ERR-AUTH-09');
    await repo.setPassword(tx, user.id, hash);
    if (user.mustChangePassword && user.role === 'ARTISAN') {
      await adm.audit(tx, {
        actorId: user.id,
        action: 'ARTISAN_INITIAL_PASSWORD_CHANGE',
        targetType: 'USER',
        targetId: user.id,
        targetLabel: user.email,
      });
    }
    return repo.deleteSessionsInTx(tx, user.id, caller.sessionId);
  });
  // After commit; also drops the cached user snapshot so mustChangePassword is re-read.
  await evictSessions(revoked, caller.id);
}
