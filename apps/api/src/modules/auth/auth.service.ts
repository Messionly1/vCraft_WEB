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
import { authErrors } from './auth.errors';
import { checkLoginLock, clearEmailFailures, loginKeys, recordLoginFailure } from './auth.lockout';
import { toCurrentUser, type UserForResponse } from './auth.mapper';
import * as repo from './auth.repository';
import type { LoginInput, RegisterBuyerInput } from './auth.schemas';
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
  const result = await prisma.$transaction(async (tx) => {
    const rotation = await repo.rotateSession(
      tx,
      tokenHash(oldCookie),
      tokenHash(cookie),
      now,
      expiresAt,
    );
    if (rotation.session) checkAccount(rotation.session.user);
    return rotation;
  });
  // Expired rows must be committed as deleted before returning their 401.
  if (result.error) throw authErrors.create(result.error);
  const { session } = result;
  const body = authSession(session.user, session.id);
  await cacheSession(session, generation);
  return { cookie, body };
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
