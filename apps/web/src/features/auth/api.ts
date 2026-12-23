import {
  apiFetch,
  type AuthSession,
  type CurrentUser,
  type Schemas,
} from '../../shared/api/client';

export function login(input: Schemas['LoginInput']) {
  return apiFetch<AuthSession>('/auth/login', { method: 'POST', body: input });
}

export function registerBuyer(input: Schemas['RegisterBuyerInput']) {
  return apiFetch<AuthSession>('/auth/register/buyer', { method: 'POST', body: input });
}

export function logout() {
  return apiFetch<void>('/auth/logout', { method: 'POST' });
}

export function updateMe(input: Schemas['UpdateMeInput']) {
  return apiFetch<CurrentUser>('/auth/me', { method: 'PATCH', body: input });
}

export function changePassword(input: Schemas['ChangePasswordInput']) {
  return apiFetch<void>('/auth/change-password', { method: 'POST', body: input });
}
