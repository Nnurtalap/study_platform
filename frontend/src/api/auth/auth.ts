import { authApi } from '../authorized';
import { api, apiFetch } from '../config';

// Регистрация и сброс пароля идут через шестизначный код из письма
// (core/schemas/email_auth.py): ссылок с токеном у бэкенда больше нет.
export const AUTH_ENDPOINTS = {
  login: '/api/v1/auth/login',
  logout: '/api/v1/auth/logout',
  register: '/api/v1/auth/register',
  verifyEmail: '/api/v1/auth/verify-email',
  forgotPassword: '/api/v1/auth/forgot-password',
  resetPassword: '/api/v1/auth/reset-password',
  changePassword: '/api/v1/auth/change-password',
  requestEmailChange: '/api/v1/auth/change-email/request',
  confirmEmailChange: '/api/v1/auth/change-email/confirm',
} as const;

// Ограничения из core/schemas/email_auth.py и code_security.validate_password
export const CODE_LENGTH = 6;
export const CODE_PATTERN = '[0-9]{6}';
export const MIN_PASSWORD_LENGTH = 15;
export const MAX_PASSWORD_LENGTH = 128;

// 202: бэкенд отвечает одинаково, существует аккаунт или нет
export type Accepted = { message: string };

export type LoginResponse = {
  access_token: string;
  token_type: string;
};

export function login(email: string, password: string): Promise<LoginResponse> {
  const form = new URLSearchParams({ username: email, password });

  return apiFetch<LoginResponse>(AUTH_ENDPOINTS.login, {
    method: 'POST',
    body: form,
  });
}

export function logout(token: string): Promise<void> {
  return api.post<void>(AUTH_ENDPOINTS.logout, undefined, {
    headers: { Authorization: `Bearer ${token}` },
  });
}

// Шаг 1 регистрации: только почта. Аккаунт создаётся на шаге 2 вместе с паролем.
export function requestRegisterCode(email: string): Promise<Accepted> {
  return api.post<Accepted>(AUTH_ENDPOINTS.register, { email });
}

// Шаг 2 регистрации: код из письма + пароль. 204, тела в ответе нет.
export function confirmRegistration(
  email: string,
  code: string,
  password: string,
): Promise<void> {
  return api.post<void>(AUTH_ENDPOINTS.verifyEmail, { email, code, password });
}

export function requestResetCode(email: string): Promise<Accepted> {
  return api.post<Accepted>(AUTH_ENDPOINTS.forgotPassword, { email });
}

export function resetPassword(
  email: string,
  code: string,
  password: string,
): Promise<void> {
  return api.post<void>(AUTH_ENDPOINTS.resetPassword, { email, code, password });
}

// Смена пароля и почты требуют входа и текущего пароля.
// После успеха бэкенд отзывает все токены — локальный тоже перестаёт работать.
export function changePassword(currentPassword: string, password: string): Promise<void> {
  return authApi.post<void>(AUTH_ENDPOINTS.changePassword, {
    current_password: currentPassword,
    password,
  });
}

export function requestEmailChange(email: string, currentPassword: string): Promise<Accepted> {
  return authApi.post<Accepted>(AUTH_ENDPOINTS.requestEmailChange, {
    email,
    current_password: currentPassword,
  });
}

export function confirmEmailChange(
  email: string,
  code: string,
  currentPassword: string,
): Promise<void> {
  return authApi.post<void>(AUTH_ENDPOINTS.confirmEmailChange, {
    email,
    code,
    current_password: currentPassword,
  });
}
