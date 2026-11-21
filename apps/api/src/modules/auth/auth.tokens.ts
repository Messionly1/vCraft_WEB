import { createHash, randomBytes } from 'node:crypto';
import jwt from 'jsonwebtoken';
import { env } from '../../config/env';
import { ACCESS_LIFETIME_SECONDS } from '../../shared/auth/session-cache';
import type { AccessClaims } from '../../shared/auth/types';

export const REFRESH_LIFETIME_MS = 7 * 24 * 60 * 60 * 1000;
export const newRefreshToken = () => randomBytes(32).toString('base64url');
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex');

export function accessToken(claims: AccessClaims): string {
  return jwt.sign(claims, env.JWT_ACCESS_SECRET, {
    algorithm: 'HS256',
    noTimestamp: true,
    expiresIn: ACCESS_LIFETIME_SECONDS,
  });
}
