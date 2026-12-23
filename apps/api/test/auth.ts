import { randomBytes } from 'node:crypto';
import type { Role } from '@prisma/client';
import jwt from 'jsonwebtoken';
import type { Test } from 'supertest';
import { env } from '../src/config/env';
import type { AccessClaims } from '../src/shared/auth/types';
import { prisma } from '../src/shared/db/prisma';
import { createArtisan, createUser, type UserOverrides } from './factories';

export async function loginAs(
  role: Role | 'ARTISAN_UNAPPROVED',
  overrides: Omit<UserOverrides, 'role'> = {},
) {
  const user =
    role === 'ARTISAN' || role === 'ARTISAN_UNAPPROVED'
      ? await createArtisan({
          ...overrides,
          profileStatus: role === 'ARTISAN' ? 'APPROVED' : 'PENDING',
        })
      : await createUser({ ...overrides, role });
  const session = await prisma.session.create({
    data: {
      userId: user.id,
      tokenHash: randomBytes(32).toString('hex'),
      expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000),
    },
  });
  const claims: AccessClaims = { sub: user.id, sid: session.id, role: user.role };
  const token = jwt.sign(claims, env.JWT_ACCESS_SECRET, { algorithm: 'HS256', expiresIn: '15m' });
  return {
    user,
    sessionId: session.id,
    token,
    auth: (req: Test) => req.set('Authorization', `Bearer ${token}`),
  };
}
