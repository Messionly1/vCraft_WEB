// Grace window for refresh-token rotation (design §4.1, FR-AUTH-03).
// Two refreshes with the same cookie (two tabs restored together, a reload while a refresh is in
// flight) used to race: one rotated, the other got ERR-AUTH-01 and that tab fell back to Guest.
// The winner now leaves the new cookie in Redis for a few seconds, sealed with a key derived from
// the OLD cookie, so only a holder of that cookie can read it. The loser gets the same new cookie
// instead of a second rotation, so every tab ends up with one value.
import { createCipheriv, createDecipheriv, createHash, randomBytes } from 'node:crypto';
import { redis } from '../../shared/redis/client';

export const ROTATION_GRACE_SECONDS = 30;

const rotationKey = (oldHash: string) => `auth:rotated:${oldHash}`;
// Domain-separated from tokenHash(), so the DB hash (also the Redis key) is not the cipher key.
const sealKey = (oldCookie: string) =>
  createHash('sha256').update('vcraft:refresh-rotation:').update(oldCookie).digest();

export async function rememberRotation(oldCookie: string, oldHash: string, newCookie: string) {
  try {
    const iv = randomBytes(12);
    const cipher = createCipheriv('aes-256-gcm', sealKey(oldCookie), iv);
    const sealed = Buffer.concat([cipher.update(newCookie, 'utf8'), cipher.final()]);
    const value = Buffer.concat([iv, cipher.getAuthTag(), sealed]).toString('base64url');
    await redis.set(rotationKey(oldHash), value, 'EX', ROTATION_GRACE_SECONDS);
  } catch {
    // Redis down: concurrent refreshes fall back to one winner and ERR-AUTH-01, as before.
  }
}

export async function recallRotation(oldCookie: string, oldHash: string): Promise<string | null> {
  try {
    const value = await redis.get(rotationKey(oldHash));
    if (!value) return null;
    const raw = Buffer.from(value, 'base64url');
    const decipher = createDecipheriv('aes-256-gcm', sealKey(oldCookie), raw.subarray(0, 12));
    decipher.setAuthTag(raw.subarray(12, 28));
    return Buffer.concat([decipher.update(raw.subarray(28)), decipher.final()]).toString('utf8');
  } catch {
    return null;
  }
}
