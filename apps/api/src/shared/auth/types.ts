// Người gọi đã xác thực, gắn vào req.user bởi authenticate / optionalAuth (design §4.1).
import type { AccountStatus, ArtisanProfileStatus, Role } from '@prisma/client';

export interface AuthUser {
  id: string;
  sessionId: string;
  role: Role;
  status: AccountStatus;
  mustChangePassword: boolean;
  /** Chỉ có với Artisan */
  profileStatus?: ArtisanProfileStatus;
  /** Chỉ có với Artisan đã có showroom */
  showroomId?: string;
}

/** Claim của access token (JWT HS256, 15 phút) */
export interface AccessClaims {
  sub: string;
  sid: string;
  role: Role;
}

declare module 'express-serve-static-core' {
  interface Request {
    user?: AuthUser;
  }
}
