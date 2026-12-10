// Chuỗi middleware xác thực / phân quyền (design §4.1, §4.2; SRS §4.0 "Kiểm tra chung" bước 1–4).
//
import type { Request, RequestHandler } from 'express';
import jwt from 'jsonwebtoken';
import { z } from 'zod';
import type { Role } from '@prisma/client';
import { env } from '../../config/env';
import { prisma } from '../db/prisma';
import { AppError, endSentence } from '../http/errors';
import type { AccessClaims, AuthUser } from './types';
import {
  cacheGeneration,
  cachedSessionOwner,
  cacheSession,
  cachedSnapshot,
  cacheSnapshot,
  isLocallyRevoked,
} from './session-cache';

// Thông điệp chép từ SRS §10.1 (giữ ở đây để shared không phụ thuộc module auth)
const MSG = {
  'ERR-AUTH-01': 'Vui lòng đăng nhập để tiếp tục.',
  'ERR-AUTH-02': 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại.',
  'ERR-AUTH-03': 'Bạn không có quyền thực hiện thao tác này.',
  'ERR-AUTH-08': 'Tài khoản đã bị khóa. Lý do: {reason}. Vui lòng liên hệ Ban quản lý làng nghề.',
  'ERR-AUTH-10': 'Bạn cần đổi mật khẩu trước khi tiếp tục.',
} as const;

const claimsSchema = z.object({
  sub: z.uuid(),
  sid: z.uuid(),
  role: z.enum(['BUYER', 'ARTISAN', 'ADMIN']),
}) satisfies z.ZodType<AccessClaims>;

const err = (code: keyof typeof MSG, reason?: string) =>
  new AppError(
    code,
    MSG[code].replace(/\{reason\}(\.?)/, (_, dot: string) => endSentence(reason ?? '', dot)),
  );

/** Operation được gọi khi còn cờ "phải đổi mật khẩu" (design §4.1 bước 4) */
const ALLOWED_WHEN_MUST_CHANGE = new Set(['changePassword', 'logout', 'getMe']);

function bearer(req: Request): string | undefined {
  const h = req.headers.authorization;
  return h?.startsWith('Bearer ') ? h.slice(7) : undefined;
}

async function resolveUser(token: string): Promise<AuthUser> {
  let claims: AccessClaims;
  try {
    const parsed = claimsSchema.safeParse(
      jwt.verify(token, env.JWT_ACCESS_SECRET, { algorithms: ['HS256'] }),
    );
    if (!parsed.success) throw new Error('bad claims');
    claims = parsed.data;
  } catch {
    // Chữ ký sai, hết hạn hoặc claim sai dạng → 401 để web thử refresh (không để Prisma ném 500)
    throw err('ERR-AUTH-01');
  }
  const generation = cacheGeneration();
  if (isLocallyRevoked(claims.sid)) throw err('ERR-AUTH-01');
  const owner = await cachedSessionOwner(claims.sid);
  if (owner === null) {
    const session = await prisma.session.findUnique({
      where: { id: claims.sid },
      select: { id: true, userId: true, expiresAt: true },
    });
    if (!session || session.userId !== claims.sub) throw err('ERR-AUTH-01');
    if (session.expiresAt.getTime() <= Date.now()) throw err('ERR-AUTH-02');
    await cacheSession(session, generation);
  } else if (owner !== claims.sub) {
    throw err('ERR-AUTH-01');
  }
  let u = await cachedSnapshot(claims.sub);
  if (u === null) {
    const user = await prisma.user.findUnique({
      where: { id: claims.sub },
      select: {
        role: true,
        status: true,
        lockReason: true,
        mustChangePassword: true,
        artisanProfile: { select: { status: true } },
        showroom: { select: { id: true } },
      },
    });
    if (!user) throw err('ERR-AUTH-01');
    u = {
      role: user.role,
      status: user.status,
      lockReason: user.lockReason,
      mustChangePassword: user.mustChangePassword,
      profileStatus: user.artisanProfile?.status ?? null,
      showroomId: user.showroom?.id ?? null,
    };
    await cacheSnapshot(claims.sub, u, generation);
  }
  if (isLocallyRevoked(claims.sid)) throw err('ERR-AUTH-01');
  if (u.status === 'LOCKED') throw err('ERR-AUTH-08', u.lockReason ?? '');
  return {
    id: claims.sub,
    sessionId: claims.sid,
    role: u.role,
    status: u.status,
    mustChangePassword: u.mustChangePassword,
    profileStatus: u.profileStatus ?? undefined,
    showroomId: u.showroomId ?? undefined,
  };
}

/**
 * Bắt buộc đăng nhập. `operationId` dùng để cho phép changePassword / logout / getMe khi còn cờ đổi mật khẩu.
 */
export function authenticate(operationId?: string): RequestHandler {
  return async (req, _res, next) => {
    const token = bearer(req);
    if (!token) return next(err('ERR-AUTH-01'));
    const user = await resolveUser(token);
    if (user.mustChangePassword && !ALLOWED_WHEN_MUST_CHANGE.has(operationId ?? '')) {
      return next(err('ERR-AUTH-10'));
    }
    req.user = user;
    next();
  };
}

/** Đăng nhập không bắt buộc (trang công khai phụ thuộc lớp người xem). Token hỏng → coi như Guest. */
export const optionalAuth: RequestHandler = async (req, _res, next) => {
  const token = bearer(req);
  if (token) {
    try {
      const user = await resolveUser(token);
      if (!user.mustChangePassword) req.user = user;
    } catch {
      /* Guest */
    }
  }
  next();
};

/** Vai trò theo `x-roles` của operation. Admin gọi operation của Buyer / Artisan → ERR-AUTH-03 (FR-AUTH-10). */
export function requireRole(...roles: Role[]): RequestHandler {
  return (req, _res, next) => {
    if (!req.user || !roles.includes(req.user.role)) return next(err('ERR-AUTH-03'));
    next();
  };
}

/**
 * Artisan phải Đã duyệt. Route mang nhãn ARTISAN_UNAPPROVED (vd. getMyArtisanProfile) không gắn middleware này.
 */
export const requireApprovedArtisan: RequestHandler = (req, _res, next) => {
  if (req.user?.role === 'ARTISAN' && req.user.profileStatus !== 'APPROVED') {
    return next(err('ERR-AUTH-03'));
  }
  next();
};
