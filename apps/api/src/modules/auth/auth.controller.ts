import type { Request, Response } from 'express';
import { toFieldErrors } from '../../shared/http/validate';
import { authErrors } from './auth.errors';
import { registerBuyerInput, loginInput } from './auth.schemas';
import * as service from './auth.service';
import { REFRESH_LIFETIME_MS } from './auth.tokens';

const cookieOptions = {
  httpOnly: true,
  secure: true,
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

export const clientInfo = (req: Request) => ({ userAgent: req.get('user-agent'), ipAddress: req.ip });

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
