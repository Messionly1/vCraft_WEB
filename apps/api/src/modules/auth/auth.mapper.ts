import type { Prisma } from '@prisma/client';
import type { Schema } from '../../contract';

export const currentUserSelect = {
  id: true,
  email: true,
  displayName: true,
  phone: true,
  role: true,
  status: true,
  mustChangePassword: true,
  artisanProfile: { select: { status: true } },
  showroom: { select: { id: true, slug: true } },
} satisfies Prisma.UserSelect;

export type UserForResponse = Prisma.UserGetPayload<{ select: typeof currentUserSelect }>;

export function toCurrentUser(user: UserForResponse): Schema<'CurrentUser'> {
  const { id, email, displayName, role, status, mustChangePassword } = user;
  const dto: Schema<'CurrentUser'> = { id, email, displayName, role, status, mustChangePassword };
  if (user.phone !== null) dto.phone = user.phone;
  if (role === 'ARTISAN' && user.artisanProfile) {
    dto.artisanProfileStatus = user.artisanProfile.status;
    if (user.artisanProfile.status === 'APPROVED' && user.showroom) {
      dto.showroomId = user.showroom.id;
      if (user.showroom.slug !== null) dto.showroomSlug = user.showroom.slug;
    }
  }
  return dto;
}
