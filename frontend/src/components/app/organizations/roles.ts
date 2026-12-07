import type { OrganizationRole } from '@/api/organizations';
import type { Mark } from '../ui';

export const ROLE_LABELS: Record<OrganizationRole, string> = {
  owner: 'Владелец',
  admin: 'Администратор',
  teacher: 'Преподаватель',
  student: 'Студент',
};

export const ROLE_MARKS: Record<OrganizationRole, Mark> = {
  owner: 'ink',
  admin: 'cobalt',
  teacher: 'ochre',
  student: 'soft',
};

// Кто может управлять составом и группами (см. проверки в organization_service)
export function canManage(role: OrganizationRole): boolean {
  return role === 'owner' || role === 'admin';
}

// Список участников доступен только владельцу и администратору
export function canListMembers(role: OrganizationRole): boolean {
  return canManage(role);
}

// Группы может создавать и преподаватель — но только с самим собой в роли учителя
export function canManageGroups(role: OrganizationRole): boolean {
  return canManage(role) || role === 'teacher';
}
