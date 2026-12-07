// Глобальная роль аккаунта (core/models/user.py). Роль внутри организации —
// отдельная сущность, см. api/organizations.ts
export type UserRole = 'student' | 'teacher' | 'admin';

export interface User {
  id: number;
  email: string;
  role: UserRole;
  is_active: boolean;
  is_superuser: boolean;
  is_verified: boolean;
}
