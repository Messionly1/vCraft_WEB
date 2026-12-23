import type { Request, Response } from 'express';
import { env } from '../../config/env';
import { toFieldErrors } from '../../shared/http/validate';
import { authErrors } from './auth.errors';
import { changePasswordInput, loginInput, registerBuyerInput, updateMeInput } from './auth.schemas';
import * as service from './auth.service';
import { REFRESH_LIFETIME_MS } from './auth.tokens';

const cookieOptions = {
  httpOnly: true,
  // COOKIE_SECURE=true behind HTTPS; false for plain-HTTP demos over LAN (design §2).
  secure: env.COOKIE_SECURE,
  sameSite: 'strict',
  path: '/api/v1/auth',
} as const;

function refreshCookie(req: Request): string {
  const cookie = req.cookies?.vc_rt;
  if (typeof cookie !== 'string' || !cookie) throw authErrors.create('ERR-AUTH-01');
  return cookie;
}

export function sendSession(
  res: Response,
  status: number,
  result: { cookie: string; body: unknown },
) {
  res.cookie('vc_rt', result.cookie, { ...cookieOptions, maxAge: REFRESH_LIFETIME_MS });
  res.status(status).json(result.body);
}

export const clientInfo = (req: Request) => ({
  userAgent: req.get('user-agent'),
  ipAddress: req.ip,
});

export async function registerBuyer(req: Request, res: Response) {
  const input = registerBuyerInput.safeParse(req.body);
  if (!input.success) {
    const fields = toFieldErrors(input.error);
    const code = fields.some(({ field }) => field === 'password') ? 'ERR-AUTH-05' : 'ERR-AUTH-11';
    throw authErrors.create(code, { details: { fields } });
  }
  sendSession(res, 201, await service.registerBuyer(input.data, clientInfo(req)));
}

export async function login(req: Request, res: Response) {
  const input = loginInput.safeParse(req.body);
  if (!input.success) throw authErrors.create('ERR-AUTH-06');
  sendSession(res, 200, await service.login(input.data, clientInfo(req)));
}

export async function refreshSession(req: Request, res: Response) {
  sendSession(res, 200, await service.refreshSession(refreshCookie(req)));
}

export async function logout(req: Request, res: Response) {
  await service.logout(refreshCookie(req));
  res.clearCookie('vc_rt', cookieOptions).sendStatus(204);
}

export async function getMe(req: Request, res: Response) {
  res.json(await service.getMe(req.user!.id));
}

export async function updateMe(req: Request, res: Response) {
  const input = updateMeInput.safeParse(req.body);
  if (!input.success) {
    throw authErrors.create('ERR-AUTH-11', { details: { fields: toFieldErrors(input.error) } });
  }
  res.json(await service.updateMe(req.user!.id, input.data));
}

export async function changePassword(req: Request, res: Response) {
  const input = changePasswordInput.safeParse(req.body);
  if (!input.success) {
    const fields = toFieldErrors(input.error);
    // A missing or over-long current password can never match.
    const code = fields.some(({ field }) => field === 'newPassword')
      ? 'ERR-AUTH-05'
      : 'ERR-AUTH-09';
    throw authErrors.create(code, { details: { fields } });
  }
  await service.changePassword(req.user!, input.data);
  res.sendStatus(204);
}
