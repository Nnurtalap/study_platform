import type { User, UserRole } from './auth/types';
import { authApi } from './authorized';

export function getMe(): Promise<User> {
  return authApi.get<User>('/api/v1/users/me');
}

// Эндпоинты ниже — get_users_router из fastapi-users: доступны только суперпользователю,
// остальным бэкенд отвечает 403. Списка пользователей у API нет — только по номеру.
export function getUser(id: number): Promise<User> {
  return authApi.get<User>(`/api/v1/users/${id}`);
}

// UserUpdate отклоняет явный null, поэтому передаём только изменённые поля
export type UserPatch = Partial<Pick<User, 'role' | 'is_active' | 'is_verified'>> & {
  role?: UserRole;
};

export function updateUser(id: number, patch: UserPatch): Promise<User> {
  return authApi.patch<User>(`/api/v1/users/${id}`, patch);
}

export function deleteUser(id: number): Promise<void> {
  return authApi.delete<void>(`/api/v1/users/${id}`);
}
