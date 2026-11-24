import { z } from 'zod';

export const email = z.string().trim().toLowerCase().pipe(z.email().max(254));
export const passwordPolicy = z.string().min(8).max(72).regex(/\p{L}/u).regex(/[0-9]/);

export const registerBuyerInput = z.object({
  email,
  password: passwordPolicy,
  displayName: z.string().min(2).max(60),
  phone: z
    .string()
    .regex(/^0[0-9]{9}$/)
    .optional(),
});

export const loginInput = z.object({ email, password: z.string().min(1).max(72) });

// FR-AUTH-07: displayName is trimmed before the length check; phone omitted = unchanged.
export const updateMeInput = z.object({
  displayName: z.string().trim().min(2).max(60),
  phone: z
    .string()
    .trim()
    .regex(/^0[0-9]{9}$/)
    .optional(),
});

// FR-AUTH-08
export const changePasswordInput = z.object({
  currentPassword: z.string().min(1).max(72),
  newPassword: passwordPolicy,
});

export type RegisterBuyerInput = z.infer<typeof registerBuyerInput>;
export type LoginInput = z.infer<typeof loginInput>;
export type UpdateMeInput = z.infer<typeof updateMeInput>;
export type ChangePasswordInput = z.infer<typeof changePasswordInput>;
