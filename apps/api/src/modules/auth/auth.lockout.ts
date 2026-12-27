import { createHash } from 'node:crypto';
import { redis } from '../../shared/redis/client';
import { authErrors } from './auth.errors';

const windowSeconds = 900;

export function loginKeys(email: string, ip: string) {
  const digest = createHash('sha256').update(email).digest('hex');
  return {
    emailCounter: `rl:login:email:${digest}`,
    emailLock: `lock:login:email:${digest}`,
    ipCounter: `rl:login:ip:${ip}`,
    ipLock: `lock:login:ip:${ip}`,
  };
}

type LoginKeys = ReturnType<typeof loginKeys>;

export async function checkLoginLock(keys: LoginKeys) {
  let remainingMs: number;
  try {
    const ttls = await Promise.all([redis.pttl(keys.emailLock), redis.pttl(keys.ipLock)]);
    remainingMs = Math.max(...ttls);
  } catch {
    return;
  }
  // Redis reports a negative TTL for a missing key. A live key can have 0 ms left.
  if (remainingMs >= 0) {
    const seconds = Math.max(1, Math.ceil(remainingMs / 1000));
    throw authErrors.create('ERR-AUTH-07', {
      params: { n: Math.ceil(seconds / 60) },
      details: { retryAfterSeconds: seconds },
    });
  }
}

// Promote the counter within the same transaction so overlapping failures cannot extend a lock.
const countFailure = `
  if redis.call('EXISTS', KEYS[2]) == 0 then
    local failures = redis.call('INCR', KEYS[1])
    redis.call('EXPIRE', KEYS[1], ARGV[1], 'NX')
    if failures >= tonumber(ARGV[2]) then
      redis.call('SET', KEYS[2], '1', 'EX', ARGV[1])
      redis.call('DEL', KEYS[1])
    end
  end
  return 0
`;

export async function recordLoginFailure(keys: LoginKeys) {
  try {
    await redis
      .multi()
      .eval(countFailure, 2, keys.emailCounter, keys.emailLock, windowSeconds, 5)
      .eval(countFailure, 2, keys.ipCounter, keys.ipLock, windowSeconds, 20)
      .exec();
  } catch {
    // A Redis outage must preserve the normal credential error.
  }
}

export async function clearEmailFailures(keys: LoginKeys) {
  try {
    await redis.del(keys.emailCounter);
  } catch {
    // Correct credentials still allow login when Redis is unavailable.
  }
}
