import { apiFetch, type AuthSession, type Schemas } from '../../shared/api/client';

export function login(input: Schemas['LoginInput']) {
  return apiFetch<AuthSession>('/auth/login', { method: 'POST', body: input });
}

export function registerBuyer(input: Schemas['RegisterBuyerInput']) {
  return apiFetch<AuthSession>('/auth/register/buyer', { method: 'POST', body: input });
}

export function logout() {
  return apiFetch<void>('/auth/logout', { method: 'POST' });
}
